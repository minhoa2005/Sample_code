import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { NotificationType } from '@campus/shared';

export type NotificationDocument = Notification & Document;

@Schema({ collection: 'notifications', timestamps: { createdAt: 'created_at' } })
export class Notification {
  @Prop({ required: true, index: true })
  user_id: string;

  @Prop({ required: true, enum: NotificationType })
  type: NotificationType;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  content: string;

  @Prop({ default: false })
  read: boolean;

  @Prop()
  reference_type?: string;

  @Prop()
  reference_id?: string;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
NotificationSchema.index({ user_id: 1, read: 1 });
