import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type CategoryDocument = Category & Document;

@Schema({ collection: 'categories', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class Category {
  @Prop({ required: true, unique: true, trim: true })
  name: string;

  @Prop()
  description?: string;

  @Prop({ default: true })
  visible: boolean;
}

export const CategorySchema = SchemaFactory.createForClass(Category);

export type SubCategoryDocument = SubCategory & Document;

@Schema({ collection: 'subcategories', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class SubCategory {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop()
  description?: string;

  @Prop({ required: true, index: true })
  category_id: string;

  @Prop({ default: true })
  visible: boolean;
}

export const SubCategorySchema = SchemaFactory.createForClass(SubCategory);

export type TagDocument = Tag & Document;

@Schema({ collection: 'tags', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class Tag {
  @Prop({ required: true, unique: true, trim: true })
  name: string;

  @Prop({ default: true })
  visible: boolean;
}

export const TagSchema = SchemaFactory.createForClass(Tag);
