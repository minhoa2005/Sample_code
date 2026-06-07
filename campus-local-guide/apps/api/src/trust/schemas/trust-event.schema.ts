import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { TrustEventType } from '@campus/shared';

export type TrustEventDocument = TrustEvent & Document;

@Schema({ collection: 'trust_events', timestamps: { createdAt: 'created_at' } })
export class TrustEvent {
  @Prop({ required: true, index: true })
  user_id: string;

  @Prop({ required: true, enum: TrustEventType })
  event_type: TrustEventType;

  @Prop({ required: true })
  points: number;

  @Prop()
  reference_id?: string;
}

export const TrustEventSchema = SchemaFactory.createForClass(TrustEvent);
