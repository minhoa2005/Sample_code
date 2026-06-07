import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { ClaimStatus } from '@campus/shared';

export type ClaimDocument = Claim & Document;

@Schema({ collection: 'claims', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class Claim {
  @Prop({ required: true, index: true })
  vendor_id: string;

  @Prop({ required: true, index: true })
  location_id: string;

  @Prop({ required: true })
  representative_name: string;

  @Prop({ required: true })
  phone: string;

  @Prop({ default: false })
  otp_verified: boolean;

  @Prop({ type: [String], required: true })
  on_site_proof: string[];

  @Prop()
  business_license?: string;

  @Prop({ enum: ClaimStatus, default: ClaimStatus.PENDING, index: true })
  status: ClaimStatus;

  @Prop()
  admin_notes?: string;
}

export const ClaimSchema = SchemaFactory.createForClass(Claim);
