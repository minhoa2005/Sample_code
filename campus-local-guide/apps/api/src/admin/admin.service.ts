import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';
import { User, UserDocument } from '../auth/schemas/user.schema';
import { Location, LocationDocument } from '../locations/schemas/location.schema';
import { Review, ReviewDocument } from '../reviews/schemas/review.schema';
import { Category, CategoryDocument, SubCategory, SubCategoryDocument, Tag, TagDocument } from '../locations/schemas/category.schema';
import {
  UserRole, UserStatus, TrustLevel, LocationStatus,
  RATE_LIMITS, getTrustLevel,
} from '@campus/shared';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(AuditLog.name) private auditLogModel: Model<AuditLogDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Location.name) private locationModel: Model<LocationDocument>,
    @InjectModel(Review.name) private reviewModel: Model<ReviewDocument>,
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
    @InjectModel(SubCategory.name) private subCategoryModel: Model<SubCategoryDocument>,
    @InjectModel(Tag.name) private tagModel: Model<TagDocument>,
  ) {}

  // ─────────────────────────────────────────────
  // Audit Log
  // ─────────────────────────────────────────────
  async log(adminId: string, action: string, targetType: string, targetId: string, reason?: string, details?: Record<string, unknown>) {
    return this.auditLogModel.create({ admin_id: adminId, action, target_type: targetType, target_id: targetId, reason, details });
  }

  async getAuditLogs(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [logs, total] = await Promise.all([
      this.auditLogModel.find().sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
      this.auditLogModel.countDocuments(),
    ]);
    return { data: logs, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
  }

  // ─────────────────────────────────────────────
  // Dashboard (UC26)
  // ─────────────────────────────────────────────
  async getDashboard() {
    const [totalUsers, usersByRole, locationsByStatus, totalReviews] = await Promise.all([
      this.userModel.countDocuments(),
      this.userModel.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      this.locationModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      this.reviewModel.countDocuments(),
    ]);
    return {
      total_users: totalUsers,
      users_by_role: Object.fromEntries(usersByRole.map(r => [r._id, r.count])),
      locations_by_status: Object.fromEntries(locationsByStatus.map(s => [s._id, s.count])),
      total_reviews: totalReviews,
    };
  }

  // ─────────────────────────────────────────────
  // User Management (UC23)
  // ─────────────────────────────────────────────
  async getUsers(search?: string, role?: UserRole, status?: UserStatus, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const filter: Record<string, unknown> = {};
    if (search) filter.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
    if (role) filter.role = role;
    if (status) filter.status = status;

    const [users, total] = await Promise.all([
      this.userModel.find(filter).select('-password').sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
      this.userModel.countDocuments(filter),
    ]);
    return { data: users, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
  }

  async warnUser(userId: string, adminId: string, reason: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    user.status = UserStatus.WARNED;
    await user.save();
    await this.log(adminId, 'WARN_USER', 'user', userId, reason);
    return user;
  }

  async banUser(userId: string, adminId: string, reason: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    if (user.role === UserRole.ADMIN) throw new ForbiddenException('Cannot ban admin');
    if (user._id.toString() === adminId) throw new ForbiddenException('Cannot ban yourself');
    user.status = UserStatus.BANNED;
    await user.save();
    await this.log(adminId, 'BAN_USER', 'user', userId, reason);
    return user;
  }

  async unbanUser(userId: string, adminId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    user.status = UserStatus.ACTIVE;
    await user.save();
    await this.log(adminId, 'UNBAN_USER', 'user', userId);
    return user;
  }

  async changeRole(userId: string, role: UserRole, adminId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    // BR-50: Min 2 admins
    if (user.role === UserRole.ADMIN && role !== UserRole.ADMIN) {
      const adminCount = await this.userModel.countDocuments({ role: UserRole.ADMIN });
      if (adminCount <= RATE_LIMITS.MIN_ADMINS) throw new ForbiddenException('Need at least 2 admins');
    }
    user.role = role;
    await user.save();
    await this.log(adminId, 'CHANGE_ROLE', 'user', userId, `Changed to ${role}`);
    return user;
  }

  async adjustTrust(userId: string, points: number, adminId: string, reason: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    user.trust_score += points;
    user.trust_level = getTrustLevel(user.trust_score) as TrustLevel;
    await user.save();
    await this.log(adminId, 'ADJUST_TRUST', 'user', userId, reason, { points });
    return user;
  }

  // ─────────────────────────────────────────────
  // Category / Tag Management (UC24)
  // ─────────────────────────────────────────────
  async createCategory(data: Partial<Category>) {
    return this.categoryModel.create(data);
  }

  async updateCategory(id: string, data: Partial<Category>) {
    return this.categoryModel.findByIdAndUpdate(id, data, { new: true });
  }

  async deleteCategory(id: string) {
    return this.categoryModel.findByIdAndDelete(id);
  }

  async createTag(data: Partial<Tag>) {
    return this.tagModel.create(data);
  }

  async updateTag(id: string, data: Partial<Tag>) {
    return this.tagModel.findByIdAndUpdate(id, data, { new: true });
  }

  async deleteTag(id: string) {
    // EF24.1: Check if tag is in use
    const count = await this.locationModel.countDocuments({ tags: id });
    if (count > 0) throw new BadRequestException(`Tag is used by ${count} locations. Hide instead.`);
    return this.tagModel.findByIdAndDelete(id);
  }
}
