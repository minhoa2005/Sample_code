import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TrustService } from './trust.service';
import { TrustController } from './trust.controller';
import { TrustEvent, TrustEventSchema } from './schemas/trust-event.schema';
import { User, UserSchema } from '../auth/schemas/user.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TrustEvent.name, schema: TrustEventSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [TrustController],
  providers: [TrustService],
  exports: [TrustService],
})
export class TrustModule {}
