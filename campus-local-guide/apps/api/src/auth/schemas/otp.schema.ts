import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type OtpDocument = OtpCode & Document;

@Schema({ collection: 'otp_codes', timestamps: { createdAt: 'created_at' } })
export class OtpCode {
  @Prop({ required: true })
  phone: string;

  @Prop({ required: true })
  code: string;

  @Prop({ default: 0 })
  attempts: number;

  @Prop({ required: true })
  expires_at: Date;
}

export const OtpSchema = SchemaFactory.createForClass(OtpCode);
OtpSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });
