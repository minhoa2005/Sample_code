import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ReviewService } from './review.service';
import { ReviewController } from './review.controller';
import { Review, ReviewSchema, Reply, ReplySchema } from './schemas/review.schema';
import { Location, LocationSchema } from '../locations/schemas/location.schema';
import { TrustModule } from '../trust/trust.module';
import { NotificationModule } from '../notifications/notification.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Review.name, schema: ReviewSchema },
      { name: Reply.name, schema: ReplySchema },
      { name: Location.name, schema: LocationSchema },
    ]),
    forwardRef(() => TrustModule),
    forwardRef(() => NotificationModule),
  ],
  controllers: [ReviewController],
  providers: [ReviewService],
  exports: [ReviewService],
})
export class ReviewModule {}
