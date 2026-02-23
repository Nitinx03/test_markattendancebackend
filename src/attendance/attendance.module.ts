import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Attendance, AttendanceSchema } from './schemas/attendance.schema';
import { ClassSession, ClassSessionSchema } from './schemas/class-session.schema';
import { StudentLocation, StudentLocationSchema } from './schemas/student-location.schema';
import { Course, CourseSchema } from '../courses/schemas/course.schema';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Attendance.name, schema: AttendanceSchema },
      { name: ClassSession.name, schema: ClassSessionSchema },
      { name: StudentLocation.name, schema: StudentLocationSchema },
      { name: Course.name, schema: CourseSchema },
    ]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
