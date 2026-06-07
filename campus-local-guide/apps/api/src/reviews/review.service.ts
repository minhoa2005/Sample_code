import {
  Injectable, NotFoundException, ForbiddenException, BadRequestException, ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Review, ReviewDocument, Reply, ReplyDocument } from './schemas/review.schema';
import { Location, LocationDocument } from '../locations/schemas/location.schema';
import { CreateReviewDto, CreateReplyDto } from './dto/create-review.dto';
import { ReviewStatus, UserRole, RATE_LIMITS, VALIDATION, TrustEventType, NotificationType } from '@campus/shared';
import { TrustService } from '../trust/trust.service';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class ReviewService {
  constructor(
    @InjectModel(Review.name) private reviewModel: Model<ReviewDocument>,
    @InjectModel(Reply.name) private replyModel: Model<ReplyDocument>,
    @InjectModel(Location.name) private locationModel: Model<LocationDocument>,
    private trustService: TrustService,
    private notificationService: NotificationService,
  ) {}

  // ─────────────────────────────────────────────
  // Get Reviews for Location (UC06)
  // ─────────────────────────────────────────────
  async findByLocation(locationId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [reviews, total] = await Promise.all([
      this.reviewModel.find({ location_id: locationId, status: ReviewStatus.PUBLISHED })
        .sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
      this.reviewModel.countDocuments({ location_id: locationId, status: ReviewStatus.PUBLISHED }),
    ]);

    // Attach replies
    const reviewIds = reviews.map(r => r._id.toString());
    const replies = await this.replyModel.find({ review_id: { $in: reviewIds } }).lean();
    const replyMap = new Map(replies.map(r => [r.review_id, r]));

    const reviewsWithReplies = reviews.map(r => ({
      ...r,
      reply: replyMap.get(r._id.toString()) || null,
    }));

    return {
      data: reviewsWithReplies,
      pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
    };
  }

  // ─────────────────────────────────────────────
  // Create Review (UC10)
  // ─────────────────────────────────────────────
  async create(locationId: string, dto: CreateReviewDto, userId: string) {
    const location = await this.locationModel.findById(locationId);
    if (!location) throw new NotFoundException('Location not found');

    // BR-18: Vendor cannot review own location
    if (location.owner_id?.toString() === userId) {
      throw new ForbiddenException('Cannot review your own location');
    }

    // BR-17: 1 review per user per location
    const existing = await this.reviewModel.findOne({ user_id: userId, location_id: locationId });
    if (existing) throw new ConflictException('You already have a review for this location. Edit it instead.');

    // BR-33: Content min 20 chars
    if (dto.content.length < VALIDATION.REVIEW_CONTENT_MIN) {
      throw new BadRequestException(`Review must be at least ${VALIDATION.REVIEW_CONTENT_MIN} characters`);
    }

    // BR-34: Max 3 images per review
    if (dto.images && dto.images.length > RATE_LIMITS.IMAGES_REVIEW_MAX) {
      throw new BadRequestException(`Maximum ${RATE_LIMITS.IMAGES_REVIEW_MAX} images per review`);
    }

    const review = new this.reviewModel({
      rating: dto.rating,
      content: dto.content,
      images: dto.images || [],
      user_id: userId,
      location_id: locationId,
      status: ReviewStatus.PUBLISHED,
    });
    await review.save();

    // Recalculate average rating
    await this.recalculateRating(locationId);

    // BR-19: Trust score +2 for review survived
    try {
      await this.trustService.addEvent(userId, TrustEventType.REVIEW_SURVIVED, review._id.toString());
    } catch {}

    // UC10 MF step 5: Notify vendor if location is claimed
    if (location.owner_id) {
      try {
        await this.notificationService.create(
          location.owner_id.toString(),
          NotificationType.NEW_REVIEW,
          'Đánh giá mới',
          `Địa điểm "${location.name}" có đánh giá mới (${dto.rating}⭐)`,
          'location',
          locationId,
        );
      } catch {}
    }

    return review;
  }

  // ─────────────────────────────────────────────
  // Update Review (UC10)
  // ─────────────────────────────────────────────
  async update(reviewId: string, dto: CreateReviewDto, userId: string) {
    const review = await this.reviewModel.findById(reviewId);
    if (!review) throw new NotFoundException('Review not found');
    if (review.user_id.toString() !== userId) throw new ForbiddenException('Can only edit your own review');

    if (dto.content.length < VALIDATION.REVIEW_CONTENT_MIN) {
      throw new BadRequestException(`Review must be at least ${VALIDATION.REVIEW_CONTENT_MIN} characters`);
    }

    review.rating = dto.rating;
    review.content = dto.content;
    if (dto.images) review.images = dto.images;
    await review.save();

    await this.recalculateRating(review.location_id.toString());
    return review;
  }

  // ─────────────────────────────────────────────
  // Delete Review (UC10)
  // ─────────────────────────────────────────────
  async delete(reviewId: string, userId: string) {
    const review = await this.reviewModel.findById(reviewId);
    if (!review) throw new NotFoundException('Review not found');
    if (review.user_id.toString() !== userId) throw new ForbiddenException('Can only delete your own review');

    review.status = ReviewStatus.DELETED;
    await review.save();

    await this.recalculateRating(review.location_id.toString());
    return { message: 'Review deleted' };
  }

  // ─────────────────────────────────────────────
  // Admin Remove Review (UC22, BR-48)
  // ─────────────────────────────────────────────
  async adminRemove(reviewId: string, adminId: string, reason: string) {
    const review = await this.reviewModel.findById(reviewId);
    if (!review) throw new NotFoundException('Review not found');

    review.status = ReviewStatus.REMOVED_BY_ADMIN;
    await review.save();

    await this.recalculateRating(review.location_id.toString());
    return { message: 'Review removed by admin' };
  }

  // ─────────────────────────────────────────────
  // Reply (UC17)
  // ─────────────────────────────────────────────
  async createReply(reviewId: string, dto: CreateReplyDto, vendorId: string) {
    const review = await this.reviewModel.findById(reviewId);
    if (!review) throw new NotFoundException('Review not found');

    const location = await this.locationModel.findById(review.location_id);
    if (!location) throw new NotFoundException('Location not found');

    // BR-39: Only reply on own location
    if (location.owner_id?.toString() !== vendorId) {
      throw new ForbiddenException('Can only reply to reviews on your own locations');
    }

    // BR-38: 1 reply per review
    const existing = await this.replyModel.findOne({ review_id: reviewId });
    if (existing) throw new ConflictException('Reply already exists. Edit it instead.');

    const reply = new this.replyModel({
      content: dto.content,
      vendor_id: vendorId,
      review_id: reviewId,
    });
    await reply.save();
    return reply;
  }

  async updateReply(replyId: string, dto: CreateReplyDto, vendorId: string) {
    const reply = await this.replyModel.findById(replyId);
    if (!reply) throw new NotFoundException('Reply not found');
    if (reply.vendor_id.toString() !== vendorId) throw new ForbiddenException('Can only edit your own reply');

    reply.content = dto.content;
    await reply.save();
    return reply;
  }

  // ─────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────
  private async recalculateRating(locationId: string) {
    const result = await this.reviewModel.aggregate([
      { $match: { location_id: locationId, status: ReviewStatus.PUBLISHED } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    const avg = result[0]?.avg || 0;
    const count = result[0]?.count || 0;

    await this.locationModel.findByIdAndUpdate(locationId, {
      avg_rating: Math.round(avg * 10) / 10,
      review_count: count,
    });
  }
}
