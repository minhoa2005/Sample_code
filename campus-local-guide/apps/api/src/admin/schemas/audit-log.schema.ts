import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type AuditLogDocument = AuditLog & Document;

@Schema({ collection: 'audit_logs', timestamps: { createdAt: 'created_at' } })
export class AuditLog {
  @Prop({ required: true, index: true })
  admin_id: string;

  @Prop({ required: true })
  action: string;

  @Prop({ required: true })
  target_type: string;

  @Prop({ required: true })
  target_id: string;

  @Prop()
  reason?: string;

  @Prop({ type: Object })
  details?: Record<string, unknown>;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
