import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ProductDocument = Product & Document;

@Schema({ collection: 'products', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class Product {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop()
  image?: string;

  @Prop()
  description?: string;

  @Prop({ min: 0 })
  price?: number;

  @Prop({ required: true, index: true })
  location_id: string;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
