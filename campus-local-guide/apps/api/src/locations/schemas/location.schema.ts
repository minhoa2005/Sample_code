import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { LocationStatus, LocationSource } from '@campus/shared';

export type LocationDocument = Location & Document;

@Schema({ collection: 'locations', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class Location {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true })
  description: string;

  @Prop({
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
  })
  coordinates: { type: string; coordinates: [number, number] };

  @Prop({ required: true })
  address: string;

  @Prop()
  hours_of_operation?: string;

  @Prop()
  accuracy?: number;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ required: true, enum: LocationSource })
  source: LocationSource;

  @Prop({ index: true })
  owner_id?: string;

  @Prop({ required: true, enum: LocationStatus, default: LocationStatus.SUBMITTED, index: true })
  status: LocationStatus;

  @Prop({ default: 0 })
  view_count: number;

  @Prop({ default: 0 })
  avg_rating: number;

  @Prop({ default: 0 })
  review_count: number;

  @Prop({ default: false })
  potential_duplicate: boolean;

  @Prop({ default: false, index: true })
  is_duplicate: boolean;

  @Prop()
  duplicate_of?: string;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop()
  category_id?: string;

  @Prop()
  subcategory_id?: string;

  @Prop({ required: true })
  created_by: string;

  @Prop()
  approved_at?: Date;

  @Prop()
  approved_by?: string;
}

export const LocationSchema = SchemaFactory.createForClass(Location);
LocationSchema.index({ coordinates: '2dsphere' });
LocationSchema.index({ name: 'text', description: 'text' });
LocationSchema.index({ status: 1, is_duplicate: 1 });
