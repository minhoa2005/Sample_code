import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { DisputeType, DisputeStatus } from '@campus/shared';

export type DisputeDocument = Dispute & Document;

@Schema({ collection: 'disputes', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class Dispute {
  @Prop({ required: true, index: true })
  location_id: string;

  @Prop({ required: true, enum: DisputeType })
  dispute_type: DisputeType;

  @Prop({
    type: [{
      user_id: { type: String, required: true },
      role: { type: String, enum: ['claimant', 'owner', 'requester'], required: true },
      submitted_at: { type: Date, default: Date.now },
    }],
    default: [],
  })
  parties: Array<{ user_id: string; role: string; submitted_at: Date }>;

  @Prop({
    type: [{
      user_id: { type: String, required: true },
      type: { type: String, enum: ['photo', 'document', 'signage', 'other'], required: true },
      url: { type: String, required: true },
      description: { type: String },
      submitted_at: { type: Date, default: Date.now },
    }],
    default: [],
  })
  evidence: Array<{ user_id: string; type: string; url: string; description?: string; submitted_at: Date }>;

  @Prop({ required: true, enum: DisputeStatus, default: DisputeStatus.OPEN, index: true })
  status: DisputeStatus;

  @Prop({ enum: ['KEEP', 'TRANSFER', 'REVOKE', 'MERGE', 'APPEAL_APPROVED', 'APPEAL_REJECTED'] })
  resolution_type?: string;

  @Prop()
  resolution_notes?: string;

  @Prop()
  request_access_deadline?: Date;

  @Prop()
  merge_target_id?: string;

  @Prop()
  admin_id?: string;
}

export const DisputeSchema = SchemaFactory.createForClass(Dispute);
DisputeSchema.index({ dispute_type: 1, status: 1 });
