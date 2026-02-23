import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Attendance, AttendanceDocument, AttendanceStatus } from './schemas/attendance.schema';
import { ClassSession, ClassSessionDocument } from './schemas/class-session.schema';
import { StudentLocation, StudentLocationDocument } from './schemas/student-location.schema';
import { Course, CourseDocument } from '../courses/schemas/course.schema';
import {
  CreateAttendanceDto,
  UpdateAttendanceDto,
  BulkAttendanceDto,
  GetAttendanceReportDto,
  CreateClassSessionDto,
  ListClassSessionsDto,
  MarkSessionAttendanceDto,
  StudentLocationDto,
} from './dto/attendance.dto';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectModel(Attendance.name) private attendanceModel: Model<AttendanceDocument>,
    @InjectModel(ClassSession.name) private classSessionModel: Model<ClassSessionDocument>,
    @InjectModel(StudentLocation.name) private studentLocationModel: Model<StudentLocationDocument>,
    @InjectModel(Course.name) private courseModel: Model<CourseDocument>,
  ) {}

  async createClassSession(createDto: CreateClassSessionDto, createdBy: string): Promise<ClassSession> {
    const course = await this.courseModel.findById(createDto.courseId).exec();
    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const start = new Date(createDto.scheduledStart);
    const end = new Date(createDto.scheduledEnd);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new BadRequestException('Invalid session date/time');
    }

    if (end <= start) {
      throw new BadRequestException('scheduledEnd must be after scheduledStart');
    }

    try {
      const session = new this.classSessionModel({
        ...createDto,
        scheduledStart: start,
        scheduledEnd: end,
        courseId: createDto.courseId as any,
        createdBy: createdBy as any,
      });

      return await session.save();
    } catch (error) {
      if (error.code === 11000) {
        throw new BadRequestException('Session already exists for this course and start time');
      }
      throw error;
    }
  }

  async listSessionsForAdmin(filters: ListClassSessionsDto): Promise<ClassSession[]> {
    return this.findSessions(filters);
  }

  async listSessionsForTeacher(teacherId: string, filters: ListClassSessionsDto): Promise<ClassSession[]> {
    const teacherCourses = await this.courseModel
      .find({ teacherId: teacherId as any })
      .select('_id')
      .lean();

    const courseIds = teacherCourses.map((course) => course._id);

    return this.findSessions(filters, {
      courseId: { $in: courseIds },
    });
  }

  async listSessionsForStudent(studentId: string, filters: ListClassSessionsDto): Promise<ClassSession[]> {
    const studentCourses = await this.courseModel
      .find({ studentIds: studentId as any })
      .select('_id')
      .lean();

    const courseIds = studentCourses.map((course) => course._id);

    return this.findSessions(filters, {
      courseId: { $in: courseIds },
    });
  }

  async openSession(sessionId: string, teacherId: string): Promise<ClassSession> {
    const session = await this.classSessionModel.findById(sessionId).exec();
    if (!session) {
      throw new NotFoundException('Class session not found');
    }

    const course = await this.courseModel.findById(session.courseId).select('teacherId').lean();
    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if ((course.teacherId as any).toString() !== teacherId) {
      throw new ForbiddenException('You can only open attendance for your own class sessions');
    }

    if (session.isAttendanceOpen) {
      return session;
    }

    session.isAttendanceOpen = true;
    session.attendanceOpenedAt = new Date();
    session.attendanceClosedAt = null;
    session.openedBy = teacherId as any;
    session.closedBy = null;

    return session.save();
  }

  async closeSession(sessionId: string, teacherId: string): Promise<ClassSession> {
    const session = await this.classSessionModel.findById(sessionId).exec();
    if (!session) {
      throw new NotFoundException('Class session not found');
    }

    const course = await this.courseModel.findById(session.courseId).select('teacherId').lean();
    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if ((course.teacherId as any).toString() !== teacherId) {
      throw new ForbiddenException('You can only close attendance for your own class sessions');
    }

    if (!session.isAttendanceOpen) {
      return session;
    }

    session.isAttendanceOpen = false;
    session.attendanceClosedAt = new Date();
    session.closedBy = teacherId as any;

    return session.save();
  }

  async markAttendanceForOpenSession(
    sessionId: string,
    studentId: string,
    markDto: MarkSessionAttendanceDto,
  ): Promise<Attendance> {
    const session = await this.classSessionModel.findById(sessionId).exec();
    if (!session) {
      throw new NotFoundException('Class session not found');
    }

    if (!session.isAttendanceOpen) {
      throw new BadRequestException('Attendance for this class session is closed');
    }

    const course = await this.courseModel
      .findById(session.courseId)
      .select('studentIds')
      .lean();

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const isEnrolled = (course.studentIds || []).some(
      (courseStudentId: any) => courseStudentId.toString() === studentId,
    );
    if (!isEnrolled) {
      throw new ForbiddenException('Student is not enrolled in this course');
    }

    try {
      const attendance = new this.attendanceModel({
        classSessionId: sessionId as any,
        courseId: session.courseId,
        studentId: studentId as any,
        classDate: session.scheduledStart,
        status: markDto.status || AttendanceStatus.PRESENT,
        remarks: markDto.remarks,
        recordedBy: studentId as any,
      });
      return await attendance.save();
    } catch (error) {
      if (error.code === 11000) {
        throw new BadRequestException('Attendance already marked for this class session');
      }
      throw error;
    }
  }

  private async findSessions(
    filters: ListClassSessionsDto,
    extraQuery: Record<string, any> = {},
  ): Promise<ClassSession[]> {
    const query: any = { ...extraQuery };

    if (filters.courseId) {
      query.courseId = filters.courseId as any;
    }

    if (typeof filters.isAttendanceOpen === 'boolean') {
      query.isAttendanceOpen = filters.isAttendanceOpen;
    }

    if (filters.from || filters.to) {
      query.scheduledStart = {};
      if (filters.from) {
        query.scheduledStart.$gte = new Date(filters.from);
      }
      if (filters.to) {
        query.scheduledStart.$lte = new Date(filters.to);
      }
    }

    return this.classSessionModel
      .find(query)
      .populate('courseId', 'courseCode courseName teacherId')
      .populate('createdBy', 'fullName email role')
      .populate('openedBy', 'fullName email role')
      .populate('closedBy', 'fullName email role')
      .sort({ scheduledStart: 1 })
      .exec();
  }

  async recordAttendance(createAttendanceDto: CreateAttendanceDto, recordedBy: string): Promise<Attendance> {
    const attendanceData = {
      ...createAttendanceDto,
      courseId: createAttendanceDto.courseId as any,
      studentId: createAttendanceDto.studentId as any,
      classDate: new Date(createAttendanceDto.classDate),
      recordedBy: recordedBy as any,
    };

    try {
      const attendance = new this.attendanceModel(attendanceData);
      return await attendance.save();
    } catch (error) {
      if (error.code === 11000) {
        throw new BadRequestException('Attendance record already exists for this student on this date');
      }
      throw error;
    }
  }

  async recordBulkAttendance(bulkDto: BulkAttendanceDto, recordedBy: string): Promise<Attendance[]> {
    const attendanceRecords = bulkDto.attendanceRecords.map((record) => ({
      courseId: bulkDto.courseId as any,
      classDate: new Date(bulkDto.classDate),
      recordedBy: recordedBy as any,
      studentId: record.studentId as any,
      status: record.status,
      remarks: record.remarks,
    }));

    try {
      return await (this.attendanceModel.insertMany(attendanceRecords) as any);
    } catch (error) {
      if (error.code === 11000) {
        throw new BadRequestException('Some attendance records already exist for this date');
      }
      throw error;
    }
  }

  async findByCourse(courseId: string): Promise<Attendance[]> {
    return this.attendanceModel
      .find({ courseId: courseId as any })
      .populate('studentId', 'fullName email studentId')
      .populate('courseId', 'courseName courseCode')
      .populate('recordedBy', 'fullName email')
      .sort({ classDate: -1 })
      .exec();
  }

  async findByStudent(studentId: string): Promise<Attendance[]> {
    return this.attendanceModel
      .find({ studentId: studentId as any })
      .populate('courseId', 'courseName courseCode')
      .sort({ classDate: -1 })
      .exec();
  }

  async findByStudentAndCourse(studentId: string, courseId: string): Promise<Attendance[]> {
    return this.attendanceModel
      .find({ 
        studentId: studentId as any,
        courseId: courseId as any
      })
      .sort({ classDate: -1 })
      .exec();
  }

  async findById(id: string): Promise<Attendance> {
    const attendance = await this.attendanceModel
      .findById(id)
      .populate('studentId', 'fullName email studentId')
      .populate('courseId', 'courseName courseCode')
      .populate('recordedBy', 'fullName email')
      .exec();

    if (!attendance) {
      throw new NotFoundException('Attendance record not found');
    }

    return attendance;
  }

  async update(id: string, updateAttendanceDto: UpdateAttendanceDto): Promise<Attendance> {
    const attendance = await this.attendanceModel.findByIdAndUpdate(
      id,
      { $set: updateAttendanceDto },
      { new: true },
    ).populate('studentId', 'fullName email studentId');

    if (!attendance) {
      throw new NotFoundException('Attendance record not found');
    }

    return attendance;
  }

  async delete(id: string): Promise<{ success: boolean }> {
    const result = await this.attendanceModel.findByIdAndDelete(id);

    if (!result) {
      throw new NotFoundException('Attendance record not found');
    }

    return { success: true };
  }

  async getAttendanceReport(reportDto: GetAttendanceReportDto): Promise<any> {
    const query: any = { courseId: reportDto.courseId as any };

    if (reportDto.studentId) {
      query.studentId = reportDto.studentId as any;
    }

    if (reportDto.startDate || reportDto.endDate) {
      query.classDate = {};
      if (reportDto.startDate) {
        query.classDate.$gte = new Date(reportDto.startDate);
      }
      if (reportDto.endDate) {
        query.classDate.$lte = new Date(reportDto.endDate);
      }
    }

    const records = await this.attendanceModel
      .find(query)
      .populate('studentId', 'fullName email studentId')
      .sort({ classDate: -1 })
      .exec();

    // Calculate statistics
    const statusCounts = {
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    };

    records.forEach((record) => {
      statusCounts[record.status]++;
    });

    return {
      totalRecords: records.length,
      statusCounts,
      records,
    };
  }

  async getStudentAttendanceStats(studentId: string, courseId: string): Promise<any> {
    const records = await this.attendanceModel.find({ 
      studentId: studentId as any,
      courseId: courseId as any
    }).exec();

    const statusCounts = {
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    };

    records.forEach((record) => {
      statusCounts[record.status]++;
    });

    const total = records.length;
    const presentPercentage = total > 0 ? ((statusCounts.present / total) * 100).toFixed(2) : 0;

    return {
      studentId,
      courseId,
      totalClasses: total,
      statusCounts,
      presentPercentage,
    };
  }

  async recordStudentLocation(studentId: string, locationDto: StudentLocationDto): Promise<StudentLocation> {
    const session = await this.classSessionModel.findById(locationDto.sessionId).exec();
    if (!session) {
      throw new NotFoundException('Class session not found');
    }

    try {
      const location = new this.studentLocationModel({
        studentId: studentId as any,
        sessionId: locationDto.sessionId as any,
        latitude: locationDto.latitude,
        longitude: locationDto.longitude,
        accuracy: locationDto.accuracy || 0,
        timestamp: locationDto.timestamp ? new Date(locationDto.timestamp) : new Date(),
      });
      return await location.save();
    } catch (error) {
      throw new BadRequestException('Failed to record student location');
    }
  }

  async getStudentLocations(studentId: string, sessionId: string): Promise<StudentLocation[]> {
    return this.studentLocationModel
      .find({
        studentId: studentId as any,
        sessionId: sessionId as any,
      })
      .sort({ timestamp: -1 })
      .exec();
  }

  async getSessionStudentLocations(sessionId: string): Promise<StudentLocation[]> {
    return this.studentLocationModel
      .find({ sessionId: sessionId as any })
      .populate('studentId', 'fullName email')
      .sort({ timestamp: -1 })
      .exec();
  }

  async getLatestStudentLocation(studentId: string, sessionId: string): Promise<StudentLocation | null> {
    return this.studentLocationModel
      .findOne({
        studentId: studentId as any,
        sessionId: sessionId as any,
      })
      .sort({ timestamp: -1 })
      .exec();
  }
}
