import { Injectable, NotFoundException, ForbiddenException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Claim, ClaimDocument } from './schemas/claim.schema';
import { Location, LocationDocument } from '../locations/schemas/location.schema';
import { CreateClaimDto } from './dto/create-claim.dto';
import { ClaimStatus, LocationStatus, NotificationType } from '@campus/shared';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class ClaimService {
  constructor(
    @InjectModel(Claim.name) private claimModel: Model<ClaimDocument>,
    @InjectModel(Location.name) private locationModel: Model<LocationDocument>,
    private notificationService: NotificationService,
  ) {}

  async create(dto: CreateClaimDto, vendorId: string) {
    const location = await this.locationModel.findById(dto.location_id);
    if (!location) throw new NotFoundException('Location not found');

    // BR-28: 1 owner per location
    if (location.owner_id) throw new ConflictException('Location already has an owner');

    // Location must be PUBLISHED
    if (location.status !== LocationStatus.PUBLISHED) {
      throw new BadRequestException('Location must be published to claim');
    }

    // Check existing pending claim
    const existingClaim = await this.claimModel.findOne({
      vendor_id: vendorId, location_id: dto.location_id, status: ClaimStatus.PENDING,
    });
    if (existingClaim) throw new ConflictException('You already have a pending claim for this location');

    const claim = new this.claimModel({
      vendor_id: vendorId,
      location_id: dto.location_id,
      representative_name: dto.representative_name,
      phone: dto.phone,
      otp_verified: true, // simplified for demo
      on_site_proof: dto.on_site_proof,
      business_license: dto.business_license,
      status: ClaimStatus.PENDING,
    });
    await claim.save();
    return claim;
  }

  async findById(id: string) {
    const claim = await this.claimModel.findById(id);
    if (!claim) throw new NotFoundException('Claim not found');
    return claim;
  }

  async findPending(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [claims, total] = await Promise.all([
      this.claimModel.find({ status: ClaimStatus.PENDING }).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
      this.claimModel.countDocuments({ status: ClaimStatus.PENDING }),
    ]);
    return { data: claims, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
  }

  async approve(id: string, adminId: string) {
    const claim = await this.claimModel.findById(id);
    if (!claim) throw new NotFoundException('Claim not found');
    if (claim.status !== ClaimStatus.PENDING) throw new BadRequestException('Claim is not pending');

    // Set owner on location
    const location = await this.locationModel.findByIdAndUpdate(claim.location_id, { owner_id: claim.vendor_id });

    claim.status = ClaimStatus.APPROVED;
    claim.admin_notes = `Approved by admin ${adminId}`;
    await claim.save();

    // M3: Notify vendor
    try {
      await this.notificationService.create(
        claim.vendor_id.toString(),
        NotificationType.CLAIM_APPROVED,
        'Claim được duyệt',
        `Bạn đã sở hữu địa điểm "${location?.name || 'N/A'}"`,
        'claim',
        claim._id.toString(),
      );
    } catch {}

    return claim;
  }

  async reject(id: string, adminId: string, reason: string) {
    const claim = await this.claimModel.findById(id);
    if (!claim) throw new NotFoundException('Claim not found');
    if (claim.status !== ClaimStatus.PENDING) throw new BadRequestException('Claim is not pending');

    claim.status = ClaimStatus.REJECTED;
    claim.admin_notes = reason;
    await claim.save();

    // M3: Notify vendor
    try {
      await this.notificationService.create(
        claim.vendor_id.toString(),
        NotificationType.CLAIM_REJECTED,
        'Claim bị từ chối',
        `Lý do: ${reason}. Bạn có thể gửi lại claim mới.`,
        'claim',
        claim._id.toString(),
      );
    } catch {}

    return claim;
  }
}
