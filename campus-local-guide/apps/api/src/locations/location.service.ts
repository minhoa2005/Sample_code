import {
  Injectable, NotFoundException, ForbiddenException,
  BadRequestException, ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Location, LocationDocument } from './schemas/location.schema';
import { Category, CategoryDocument, SubCategory, SubCategoryDocument, Tag, TagDocument } from './schemas/category.schema';
import { CreateLocationDto } from './dto/create-location.dto';
import { QueryLocationDto } from './dto/query-location.dto';
import {
  LocationStatus, LocationSource, UserRole, TrustLevel,
  RATE_LIMITS, DEDUP, HOA_LAC_CENTER, HOA_LAC_RADIUS_KM,
  haversineDistance, stringSimilarity, calculateTrendingScore, getPagination,
  TrustEventType, NotificationType,
} from '@campus/shared';
import { TrustService } from '../trust/trust.service';
import { NotificationService } from '../notifications/notification.service';
import { AdminService } from '../admin/admin.service';

@Injectable()
export class LocationService {
  private recentViews = new Set<string>();

  constructor(
    @InjectModel(Location.name) private locationModel: Model<LocationDocument>,
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
    @InjectModel(SubCategory.name) private subCategoryModel: Model<SubCategoryDocument>,
    @InjectModel(Tag.name) private tagModel: Model<TagDocument>,
    private trustService: TrustService,
    private notificationService: NotificationService,
    private adminService: AdminService,
  ) {}

  // ─────────────────────────────────────────────
  // Search & Query (UC05)
  // ─────────────────────────────────────────────
  async findAll(query: QueryLocationDto) {
    const { skip, limit, page } = getPagination(query.page, query.limit);
    const filter: Record<string, unknown> = {
      status: query.status || LocationStatus.PUBLISHED,
      is_duplicate: false,
    };

    // Text search
    if (query.keyword) {
      filter.$text = { $search: query.keyword };
    }

    // Category filter
    if (query.category_id) {
      filter.category_id = query.category_id;
    }

    // Tag filter
    if (query.tag) {
      filter.tags = query.tag;
    }

    // Geospatial query
    if (query.lat && query.lng) {
      const radiusMeters = query.radius || 5000; // default 5km
      filter.coordinates = {
        $near: {
          $geometry: { type: 'Point', coordinates: [query.lng, query.lat] },
          $maxDistance: radiusMeters,
        },
      };
    }

    const [locations, total] = await Promise.all([
      this.locationModel.find(filter).skip(skip).limit(limit).lean(),
      this.locationModel.countDocuments(filter),
    ]);

    return {
      data: locations,
      pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
    };
  }

  // ─────────────────────────────────────────────
  // Detail (UC06)
  // ─────────────────────────────────────────────
  async findById(id: string, userId?: string) {
    const location = await this.locationModel.findById(id);
    if (!location) throw new NotFoundException('Location not found');
    if (location.is_duplicate) throw new NotFoundException('Location not available');
    if (location.status === LocationStatus.DELETED) throw new NotFoundException('Location not available');
    if (location.status === LocationStatus.HIDDEN) throw new NotFoundException('Location not available');

    // BR-12: Increment view count (with dedup — only once per user per location)
    if (userId) {
      const viewKey = `view:${userId}:${id}`;
      if (!this.recentViews.has(viewKey)) {
        this.recentViews.add(viewKey);
        await this.locationModel.findByIdAndUpdate(id, { $inc: { view_count: 1 } });
        // Clear after 5 minutes
        setTimeout(() => this.recentViews.delete(viewKey), 5 * 60 * 1000);
      }
    } else {
      // Guest view — always count (no user to dedup against)
      await this.locationModel.findByIdAndUpdate(id, { $inc: { view_count: 1 } });
    }

    return location;
  }

  // ─────────────────────────────────────────────
  // Create (UC07 / UC14)
  // ─────────────────────────────────────────────
  async create(dto: CreateLocationDto, userId: string, role: UserRole, trustLevel: TrustLevel) {
    // BR-26: RESTRICTED cannot submit
    if (trustLevel === TrustLevel.RESTRICTED) {
      throw new ForbiddenException('Your account is restricted. Cannot submit locations');
    }

    // BR-40: Geofence check
    const distance = haversineDistance(dto.latitude, dto.longitude, HOA_LAC_CENTER.lat, HOA_LAC_CENTER.lng);
    if (distance > HOA_LAC_RADIUS_KM * 1000) {
      throw new BadRequestException('Location must be within Hoa Lac area');
    }

    // BR-22: Rate limit 3/day
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = await this.locationModel.countDocuments({
      created_by: userId,
      created_at: { $gte: today },
    });
    if (todayCount >= RATE_LIMITS.SUBMIT_LOCATION_PER_DAY) {
      throw new ForbiddenException(`Maximum ${RATE_LIMITS.SUBMIT_LOCATION_PER_DAY} locations per day`);
    }

    // BR-13: Duplicate detection (M1)
    const potentialDuplicate = await this.checkDuplicate(dto.name, dto.latitude, dto.longitude);

    const source = role === UserRole.VENDOR ? LocationSource.VENDOR : LocationSource.CUSTOMER;

    // BR-25: TRUSTED fast-track
    const status = trustLevel === TrustLevel.TRUSTED ? LocationStatus.PUBLISHED : LocationStatus.SUBMITTED;

    const location = new this.locationModel({
      name: dto.name,
      description: dto.description,
      coordinates: { type: 'Point', coordinates: [dto.longitude, dto.latitude] },
      address: dto.address,
      images: dto.images,
      source,
      status,
      tags: dto.tags,
      category_id: dto.category_id,
      subcategory_id: dto.subcategory_id,
      potential_duplicate: potentialDuplicate.isDuplicate,
      created_by: userId,
      ...(status === LocationStatus.PUBLISHED ? { approved_at: new Date(), approved_by: 'auto' } : {}),
    });

    await location.save();
    return { location, potentialDuplicate };
  }

  // ─────────────────────────────────────────────
  // Update (UC15)
  // ─────────────────────────────────────────────
  async update(id: string, dto: Partial<CreateLocationDto>, userId: string, role: UserRole) {
    const location = await this.locationModel.findById(id);
    if (!location) throw new NotFoundException('Location not found');

    // Vendor can only edit own locations
    if (role === UserRole.VENDOR && location.owner_id?.toString() !== userId) {
      throw new ForbiddenException('You can only edit your own locations');
    }

    // BR-30: Name/address change → re-approval
    const isMajorChange = (dto.name && dto.name !== location.name) || (dto.address && dto.address !== location.address);
    if (isMajorChange && role === UserRole.VENDOR) {
      location.status = LocationStatus.PENDING_RE_APPROVAL;
    }

    if (dto.name) location.name = dto.name;
    if (dto.description) location.description = dto.description;
    if (dto.address) location.address = dto.address;
    if (dto.images) location.images = dto.images;
    if (dto.tags) location.tags = dto.tags;
    if (dto.category_id) location.category_id = dto.category_id;
    if (dto.subcategory_id) location.subcategory_id = dto.subcategory_id;

    if (dto.latitude && dto.longitude) {
      location.coordinates = { type: 'Point', coordinates: [dto.longitude, dto.latitude] };
    }

    await location.save();
    return location;
  }

  // ─────────────────────────────────────────────
  // Admin Status Change (UC19, UC21)
  // ─────────────────────────────────────────────
  async updateStatus(id: string, status: LocationStatus, adminId: string, reason?: string) {
    const location = await this.locationModel.findById(id);
    if (!location) throw new NotFoundException('Location not found');

    location.status = status;
    if (status === LocationStatus.PUBLISHED) {
      location.approved_at = new Date();
      location.approved_by = adminId;

      // BR-29: Vendor-submitted location → auto-assign owner
      if (location.source === LocationSource.VENDOR && !location.owner_id) {
        location.owner_id = location.created_by;
      }

      // BR-44: Trust +15 for approved location
      try {
        await this.trustService.addEvent(location.created_by, TrustEventType.LOCATION_APPROVED, id);
      } catch {}

      // M3: Notify submitter
      try {
        await this.notificationService.create(
          location.created_by,
          NotificationType.LOCATION_APPROVED,
          'Địa điểm được duyệt',
          `Địa điểm "${location.name}" đã được duyệt và hiển thị công khai.`,
          'location',
          id,
        );
      } catch {}
    }

    if (status === LocationStatus.REJECTED) {
      // BR-44: Trust -10 for rejected location
      try {
        await this.trustService.addEvent(location.created_by, TrustEventType.CONTENT_REJECTED, id);
      } catch {}

      // M3: Notify submitter
      try {
        await this.notificationService.create(
          location.created_by,
          NotificationType.LOCATION_REJECTED,
          'Địa điểm bị từ chối',
          `Địa điểm "${location.name}" bị từ chối. Lý do: ${reason || 'Không đạt yêu cầu'}. Bạn có thể sửa và gửi lại.`,
          'location',
          id,
        );
      } catch {}
    }

    // BR-43: Audit log
    try {
      await this.adminService.log(adminId, `${status}_LOCATION`, 'location', id, reason);
    } catch {}

    await location.save();
    return location;
  }

  // ─────────────────────────────────────────────
  // Trending (UC12)
  // ─────────────────────────────────────────────
  async getTrending(categoryId?: string, limit: number = 20) {
    const filter: Record<string, unknown> = {
      status: LocationStatus.PUBLISHED,
      is_duplicate: false,
    };
    if (categoryId) filter.category_id = categoryId;

    const locations = await this.locationModel.find(filter).lean();

    const scored = locations.map((loc) => ({
      ...loc,
      trending_score: calculateTrendingScore(loc.view_count, loc.review_count, loc.created_at),
    }));

    scored.sort((a, b) => b.trending_score - a.trending_score);
    return scored.slice(0, limit);
  }

  // ─────────────────────────────────────────────
  // Approval Queue (UC19)
  // ─────────────────────────────────────────────
  async findPendingApproval(page: number = 1, limit: number = 20) {
    const { skip, limit: l, page: p } = getPagination(page, limit);
    const filter = { status: { $in: [LocationStatus.SUBMITTED, LocationStatus.PENDING_RE_APPROVAL] } };
    const [locations, total] = await Promise.all([
      this.locationModel.find(filter).sort({ created_at: -1 }).skip(skip).limit(l).lean(),
      this.locationModel.countDocuments(filter),
    ]);
    return { data: locations, pagination: { page: p, limit: l, total, total_pages: Math.ceil(total / l) } };
  }

  // ─────────────────────────────────────────────
  // My Locations (Vendor)
  // ─────────────────────────────────────────────
  async findByOwner(ownerId: string, page: number = 1, limit: number = 20) {
    const { skip, limit: l, page: p } = getPagination(page, limit);
    const filter = { owner_id: ownerId, status: { $ne: LocationStatus.DELETED } };
    const [locations, total] = await Promise.all([
      this.locationModel.find(filter).sort({ created_at: -1 }).skip(skip).limit(l).lean(),
      this.locationModel.countDocuments(filter),
    ]);
    return { data: locations, pagination: { page: p, limit: l, total, total_pages: Math.ceil(total / l) } };
  }

  // ─────────────────────────────────────────────
  // Categories & Tags
  // ─────────────────────────────────────────────
  async getCategories() {
    return this.categoryModel.find({ visible: true }).lean();
  }

  async getSubCategories(categoryId: string) {
    return this.subCategoryModel.find({ category_id: categoryId, visible: true }).lean();
  }

  async getTags() {
    return this.tagModel.find({ visible: true }).lean();
  }

  // ─────────────────────────────────────────────
  // Duplicate Detection (M1)
  // ─────────────────────────────────────────────
  private async checkDuplicate(name: string, lat: number, lng: number) {
    const nearbyLocations = await this.locationModel.find({
      coordinates: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: DEDUP.DISTANCE_THRESHOLD_M,
        },
      },
      status: { $ne: LocationStatus.DELETED },
    }).lean();

    for (const loc of nearbyLocations) {
      const similarity = stringSimilarity(name, loc.name);
      if (similarity > DEDUP.NAME_SIMILARITY_THRESHOLD) {
        return {
          isDuplicate: true,
          similarLocation: { id: loc._id, name: loc.name, similarity },
        };
      }
    }

    return { isDuplicate: false, similarLocation: null };
  }
}
