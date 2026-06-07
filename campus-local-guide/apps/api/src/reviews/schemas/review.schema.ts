import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { ReviewStatus } from '@campus/shared';

export type ReviewDocument = Review & Document;

@Schema({ collection: 'reviews', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class Review {
  @Prop({ required: true, min: 1, max: 5 })
  rating: number;

  @Prop({ required: true })
  content: string;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ required: true, index: true })
  user_id: string;

  @Prop({ required: true, index: true })
  location_id: string;

  @Prop({ enum: ReviewStatus, default: ReviewStatus.PUBLISHED })
  status: ReviewStatus;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);
ReviewSchema.index({ user_id: 1, location_id: 1 }, { unique: true });

export type ReplyDocument = Reply & Document;

@Schema({ collection: 'replies', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class Reply {
  @Prop({ required: true })
  content: string;

  @Prop({ required: true })
  vendor_id: string;

  @Prop({ required: true, unique: true })
  review_id: string;
}

export const ReplySchema = SchemaFactory.createForClass(Reply);
