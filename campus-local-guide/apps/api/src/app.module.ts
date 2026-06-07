import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { BullModule } from '@nestjs/bull';

import { AuthModule } from './auth/auth.module';
import { LocationModule } from './locations/location.module';
import { ReviewModule } from './reviews/review.module';
import { BookmarkModule } from './bookmarks/bookmark.module';
import { ClaimModule } from './claims/claim.module';
import { ProductModule } from './products/product.module';
import { ReportModule } from './reports/report.module';
import { DisputeModule } from './disputes/dispute.module';
import { NotificationModule } from './notifications/notification.module';
import { TrustModule } from './trust/trust.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    // Config
    ConfigModule.forRoot({ isGlobal: true }),

    // MongoDB
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI', 'mongodb://admin:password123@localhost:27017/campus_guide?authSource=admin'),
      }),
    }),

    // Redis + Bull
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        redis: {
          host: config.get('REDIS_HOST', 'localhost'),
          port: config.get('REDIS_PORT', 6379),
        },
      }),
    }),

    // Rate limiting
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]),

    // Scheduled tasks
    ScheduleModule.forRoot(),

    // Feature modules
    AuthModule,
    LocationModule,
    ReviewModule,
    BookmarkModule,
    ClaimModule,
    ProductModule,
    ReportModule,
    DisputeModule,
    NotificationModule,
    TrustModule,
    AdminModule,
  ],
})
export class AppModule {}
