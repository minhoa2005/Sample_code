import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from './schemas/product.schema';
import { Location, LocationDocument } from '../locations/schemas/location.schema';
import { RATE_LIMITS } from '@campus/shared';

@Injectable()
export class ProductService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @InjectModel(Location.name) private locationModel: Model<LocationDocument>,
  ) {}

  async findByLocation(locationId: string) {
    return this.productModel.find({ location_id: locationId }).lean();
  }

  async create(locationId: string, data: Partial<Product>, vendorId: string) {
    const location = await this.locationModel.findById(locationId);
    if (!location) throw new NotFoundException('Location not found');
    if (location.owner_id?.toString() !== vendorId) throw new ForbiddenException('Not your location');

    // BR-37: Max 50 products
    const count = await this.productModel.countDocuments({ location_id: locationId });
    if (count >= RATE_LIMITS.PRODUCTS_PER_LOCATION_MAX) {
      throw new BadRequestException(`Maximum ${RATE_LIMITS.PRODUCTS_PER_LOCATION_MAX} products per location`);
    }

    const product = new this.productModel({ ...data, location_id: locationId });
    await product.save();
    return product;
  }

  async update(id: string, data: Partial<Product>, vendorId: string) {
    const product = await this.productModel.findById(id);
    if (!product) throw new NotFoundException('Product not found');

    const location = await this.locationModel.findById(product.location_id);
    if (!location || location.owner_id?.toString() !== vendorId) throw new ForbiddenException('Not your location');

    Object.assign(product, data);
    await product.save();
    return product;
  }

  async delete(id: string, vendorId: string) {
    const product = await this.productModel.findById(id);
    if (!product) throw new NotFoundException('Product not found');

    const location = await this.locationModel.findById(product.location_id);
    if (!location || location.owner_id?.toString() !== vendorId) throw new ForbiddenException('Not your location');

    await this.productModel.deleteOne({ _id: id });
    return { message: 'Product deleted' };
  }
}
