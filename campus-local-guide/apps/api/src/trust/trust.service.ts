import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TrustEvent, TrustEventDocument } from './schemas/trust-event.schema';
import { User, UserDocument } from '../auth/schemas/user.schema';
import { TrustEventType, TrustLevel, TRUST_POINTS, getTrustLevel } from '@campus/shared';

@Injectable()
export class TrustService {
  constructor(
    @InjectModel(TrustEvent.name) private trustEventModel: Model<TrustEventDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async addEvent(userId: string, eventType: TrustEventType, referenceId?: string) {
    const points = TRUST_POINTS[eventType] || 0;
    if (points === 0) throw new BadRequestException('Invalid event type');

    await this.trustEventModel.create({
      user_id: userId, event_type: eventType, points, reference_id: referenceId,
    });

    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    user.trust_score += points;
    user.trust_level = getTrustLevel(user.trust_score) as TrustLevel;
    await user.save();

    return { trust_score: user.trust_score, trust_level: user.trust_level };
  }

  async adjust(userId: string, points: number, adminId: string, reason: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    await this.trustEventModel.create({
      user_id: userId, event_type: TrustEventType.ADMIN_ADJUSTMENT, points,
      reference_id: `admin:${adminId}:${reason}`,
    });

    user.trust_score += points;
    user.trust_level = getTrustLevel(user.trust_score) as TrustLevel;
    await user.save();

    return { trust_score: user.trust_score, trust_level: user.trust_level };
  }

  async getEvents(userId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [events, total] = await Promise.all([
      this.trustEventModel.find({ user_id: userId }).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
      this.trustEventModel.countDocuments({ user_id: userId }),
    ]);
    return { data: events, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
  }
}
