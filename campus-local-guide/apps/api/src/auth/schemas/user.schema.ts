import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { UserRole, UserStatus, TrustLevel } from '@campus/shared';

export type UserDocument = User & Document;

@Schema({ collection: 'users', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  password: string;

  @Prop({ required: true, enum: UserRole, default: UserRole.CUSTOMER })
  role: UserRole;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop()
  avatar?: string;

  @Prop()
  phone?: string;

  @Prop({ default: false })
  phone_verified: boolean;

  @Prop({ default: 0 })
  trust_score: number;

  @Prop({ enum: TrustLevel, default: TrustLevel.NEW })
  trust_level: TrustLevel;

  @Prop({ enum: UserStatus, default: UserStatus.ACTIVE })
  status: UserStatus;

  @Prop({ default: 0 })
  login_attempts: number;

  @Prop()
  lock_until?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
