import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DisputeService } from './dispute.service';
import { DisputeController } from './dispute.controller';
import { Dispute, DisputeSchema } from './schemas/dispute.schema';
import { Location, LocationSchema } from '../locations/schemas/location.schema';
import { NotificationModule } from '../notifications/notification.module';
import { AdminModule } from '../admin/admin.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Dispute.name, schema: DisputeSchema },
      { name: Location.name, schema: LocationSchema },
    ]),
    forwardRef(() => NotificationModule),
    forwardRef(() => AdminModule),
  ],
  controllers: [DisputeController],
  providers: [DisputeService],
  exports: [DisputeService],
})
export class DisputeModule {}
