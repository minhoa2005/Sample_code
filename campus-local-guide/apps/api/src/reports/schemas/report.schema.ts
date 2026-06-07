import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { ReportType, ReportStatus } from '@campus/shared';

export type ReportDocument = Report & Document;

@Schema({ collection: 'reports', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class Report {
  @Prop({ required: true, index: true })
  reporter_id: string;

  @Prop({ required: true, enum: ['location', 'review'] })
  target_type: string;

  @Prop({ required: true, index: true })
  target_id: string;

  @Prop({ required: true, enum: ReportType })
  report_type: ReportType;

  @Prop()
  description?: string;

  @Prop({ enum: ReportStatus, default: ReportStatus.PENDING, index: true })
  status: ReportStatus;

  @Prop()
  resolution?: string;
}

export const ReportSchema = SchemaFactory.createForClass(Report);
