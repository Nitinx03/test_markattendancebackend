import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type StudentLocationDocument = HydratedDocument<StudentLocation>;

@Schema({ timestamps: true })
export class StudentLocation {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  studentId: MongooseSchema.Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'ClassSession', required: true, index: true })
  sessionId: MongooseSchema.Types.ObjectId;

  @Prop({ type: Number, required: true })
  latitude: number;

  @Prop({ type: Number, required: true })
  longitude: number;

  @Prop({ type: Number, default: 0 })
  accuracy: number;

  @Prop({ type: Date, required: true, index: true })
  timestamp: Date;
}

export const StudentLocationSchema = SchemaFactory.createForClass(StudentLocation);
StudentLocationSchema.index({ studentId: 1, sessionId: 1, timestamp: -1 });
