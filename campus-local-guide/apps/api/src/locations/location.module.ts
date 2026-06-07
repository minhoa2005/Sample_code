import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LocationService } from './location.service';
import { LocationController } from './location.controller';
import { Location, LocationSchema } from './schemas/location.schema';
import { Category, CategorySchema, SubCategory, SubCategorySchema, Tag, TagSchema } from './schemas/category.schema';
import { TrustModule } from '../trust/trust.module';
import { NotificationModule } from '../notifications/notification.module';
import { AdminModule } from '../admin/admin.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Location.name, schema: LocationSchema },
      { name: Category.name, schema: CategorySchema },
      { name: SubCategory.name, schema: SubCategorySchema },
      { name: Tag.name, schema: TagSchema },
    ]),
    forwardRef(() => TrustModule),
    forwardRef(() => NotificationModule),
    forwardRef(() => AdminModule),
  ],
  controllers: [LocationController],
  providers: [LocationService],
  exports: [LocationService],
})
export class LocationModule {}
