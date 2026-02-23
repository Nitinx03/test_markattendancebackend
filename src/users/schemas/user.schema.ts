import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'; 
import { HydratedDocument } from 'mongoose'; 
 
export type UserDocument = HydratedDocument<User>; 
export type UserRole = 'admin' | 'teacher' | 'student';
 
@Schema({ timestamps: true }) 
export class User { 
    @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true }) 
    email: string; 
 
    @Prop({ required: true })
    fullName: string;

    @Prop({ required: true, select: false }) 
    passwordHash: string; 

    @Prop({ required: true, enum: ['admin', 'teacher', 'student'], default: 'student' }) 
    role: UserRole; 
     
    @Prop({ type: String, default: null })
    studentId?: string; // For students
    
    @Prop({ type: String, default: null })
    department?: string; 

    // Student specific
    @Prop({ type: String, default: null })
    year?: string;

    @Prop({ type: String, default: null })
    phone?: string;

    @Prop({ type: String, default: null })
    facultyName?: string; // Faculty name for students

    // Teacher specific
    @Prop({ type: String, default: null })
    teacherId?: string;

    @Prop({ type: String, default: null })
    position?: string;

    @Prop({ type: String, select: false, default: null }) 
    refreshTokenHash?: string | null;

    @Prop({ type: Boolean, default: true })
    isActive: boolean;
} 
 
export const UserSchema = SchemaFactory.createForClass(User); 