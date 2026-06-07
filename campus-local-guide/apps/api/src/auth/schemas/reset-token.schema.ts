import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ResetTokenDocument = ResetToken & Document;

@Schema({ collection: 'reset_tokens', timestamps: { createdAt: 'created_at' } })
export class ResetToken {
  @Prop({ required: true, index: true })
  user_id: string;

  @Prop({ required: true, unique: true })
  token: string;

  @Prop({ default: false })
  used: boolean;

  @Prop({ required: true })
  expires_at: Date;
}

export const ResetTokenSchema = SchemaFactory.createForClass(ResetToken);
ResetTokenSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });
