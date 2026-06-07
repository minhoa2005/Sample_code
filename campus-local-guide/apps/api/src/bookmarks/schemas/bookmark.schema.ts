import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type BookmarkDocument = Bookmark & Document;

@Schema({ collection: 'bookmarks', timestamps: { createdAt: 'created_at' } })
export class Bookmark {
  @Prop({ required: true, index: true })
  user_id: string;

  @Prop({ required: true, index: true })
  location_id: string;
}

export const BookmarkSchema = SchemaFactory.createForClass(Bookmark);
BookmarkSchema.index({ user_id: 1, location_id: 1 }, { unique: true });
