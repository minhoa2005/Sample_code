import { Injectable, NotFoundException, ConflictException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Dispute, DisputeDocument } from './schemas/dispute.schema';
import { Location, LocationDocument } from '../locations/schemas/location.schema';
import { CreateDisputeDto, RequestAccessDto, RespondAccessDto, ResolveDisputeDto } from './dto/create-dispute.dto';
import { DisputeType, DisputeStatus, RATE_LIMITS, LocationStatus, NotificationType } from '@campus/shared';
import { NotificationService } from '../notifications/notification.service';
import { AdminService } from '../admin/admin.service';

@Injectable()
export class DisputeService {
  constructor(
    @InjectModel(Dispute.name) private disputeModel: Model<DisputeDocument>,
    @InjectModel(Location.name) private locationModel: Model<LocationDocument>,
    private notificationService: NotificationService,
    private adminService: AdminService,
  ) {}

  // ─────────────────────────────────────────────
  // Create Dispute (UC25)
  // ─────────────────────────────────────────────
  async create(dto: CreateDisputeDto, userId: string) {
    const location = await this.locationModel.findById(dto.location_id);
    if (!location) throw new NotFoundException('Location not found');

    const dispute = new this.disputeModel({
      location_id: dto.location_id,
      dispute_type: dto.dispute_type,
      parties: [{ user_id: userId, role: 'claimant', submitted_at: new Date() }],
      evidence: dto.evidence?.map(url => ({
        user_id: userId, type: 'photo', url, submitted_at: new Date(),
      })) || [],
      status: DisputeStatus.OPEN,
    });
    await dispute.save();
    return dispute;
  }

  // ─────────────────────────────────────────────
  // Request Access (UC25a)
  // ─────────────────────────────────────────────
  async requestAccess(dto: RequestAccessDto, userId: string) {
    const location = await this.locationModel.findById(dto.location_id);
    if (!location) throw new NotFoundException('Location not found');
    if (!location.owner_id) throw new BadRequestException('Location has no owner');
    if (location.owner_id.toString() === userId) throw new BadRequestException('You are already the owner');

    // BR-62: Only 1 PENDING request per location
    const existing = await this.disputeModel.findOne({
      location_id: dto.location_id,
      dispute_type: DisputeType.REQUEST_ACCESS,
      status: { $in: [DisputeStatus.OPEN, DisputeStatus.PENDING_EVIDENCE] },
    });
    if (existing) throw new ConflictException('There is already a pending access request for this location');

    const deadline = new Date(Date.now() + RATE_LIMITS.REQUEST_ACCESS_DAYS * 24 * 60 * 60 * 1000);

    const dispute = new this.disputeModel({
      location_id: dto.location_id,
      dispute_type: DisputeType.REQUEST_ACCESS,
      parties: [
        { user_id: userId, role: 'requester', submitted_at: new Date() },
        { user_id: location.owner_id.toString(), role: 'owner', submitted_at: new Date() },
      ],
      evidence: dto.evidence.map(url => ({
        user_id: userId, type: 'photo', url, submitted_at: new Date(),
      })),
      status: DisputeStatus.OPEN,
      request_access_deadline: deadline,
    });
    await dispute.save();

    // M3: Notify current owner
    try {
      await this.notificationService.create(
        location.owner_id.toString(),
        NotificationType.ACCESS_REQUEST_RECEIVED,
        'Yêu cầu quyền truy cập',
        `Có người yêu cầu quyền sở hữu địa điểm "${location.name}". Vui lòng phản hồi trong ${RATE_LIMITS.REQUEST_ACCESS_DAYS} ngày.`,
        'dispute',
        dispute._id.toString(),
      );
    } catch {}

    return dispute;
  }

  // ─────────────────────────────────────────────
  // Respond to Access Request (UC25a)
  // ─────────────────────────────────────────────
  async respondAccess(disputeId: string, action: 'approve' | 'reject', ownerId: string) {
    const dispute = await this.disputeModel.findById(disputeId);
    if (!dispute) throw new NotFoundException('Dispute not found');
    if (dispute.dispute_type !== DisputeType.REQUEST_ACCESS) throw new BadRequestException('Not an access request');
    if (dispute.status !== DisputeStatus.OPEN) throw new BadRequestException('Request already processed');

    const ownerParty = dispute.parties.find(p => p.role === 'owner');
    if (!ownerParty || ownerParty.user_id !== ownerId) throw new ForbiddenException('Not your dispute');

    const requesterParty = dispute.parties.find(p => p.role === 'requester');
    if (!requesterParty) throw new BadRequestException('No requester found');

    if (action === 'approve') {
      dispute.status = DisputeStatus.OWNER_APPROVED;
      dispute.resolution_type = 'TRANSFER';
      await this.locationModel.findByIdAndUpdate(dispute.location_id, { owner_id: requesterParty.user_id });

      // M3: Notify requester
      try {
        await this.notificationService.create(
          requesterParty.user_id,
          NotificationType.ACCESS_REQUEST_APPROVED,
          'Yêu cầu được đồng ý',
          'Bạn đã được cấp quyền sở hữu địa điểm.',
          'dispute',
          dispute._id.toString(),
        );
      } catch {}
    } else {
      dispute.status = DisputeStatus.OWNER_REJECTED;

      // M3: Notify requester
      try {
        await this.notificationService.create(
          requesterParty.user_id,
          NotificationType.ACCESS_REQUEST_REJECTED,
          'Yêu cầu bị từ chối',
          'Chủ sở hữu đã từ chối yêu cầu của bạn. Bạn có thể kháng nghị lên Admin.',
          'dispute',
          dispute._id.toString(),
        );
      } catch {}
    }

    // BR-43: Audit log
    try {
      await this.adminService.log(ownerId, `ACCESS_${action.toUpperCase()}`, 'dispute', dispute._id.toString());
    } catch {}

    await dispute.save();
    return dispute;
  }

  // ─────────────────────────────────────────────
  // Auto-transfer on timeout (UC25a)
  // ─────────────────────────────────────────────
  async checkAccessTimeouts() {
    const expired = await this.disputeModel.find({
      dispute_type: DisputeType.REQUEST_ACCESS,
      status: DisputeStatus.OPEN,
      request_access_deadline: { $lte: new Date() },
    });

    for (const dispute of expired) {
      const requester = dispute.parties.find(p => p.role === 'requester');
      const owner = dispute.parties.find(p => p.role === 'owner');
      if (requester) {
        dispute.status = DisputeStatus.AUTO_TRANSFER;
        dispute.resolution_type = 'TRANSFER';
        await this.locationModel.findByIdAndUpdate(dispute.location_id, { owner_id: requester.user_id });
        await dispute.save();

        // M3: Notify requester
        try {
          await this.notificationService.create(
            requester.user_id,
            NotificationType.ACCESS_REQUEST_AUTO_TRANSFERRED,
            'Tự chuyển quyền sở hữu',
            'Chủ sở hữu không phản hồi sau 3 ngày. Bạn đã sở hữu địa điểm.',
            'dispute',
            dispute._id.toString(),
          );
        } catch {}

        // M3: Notify owner
        if (owner) {
          try {
            await this.notificationService.create(
              owner.user_id,
              NotificationType.ACCESS_REQUEST_AUTO_TRANSFERRED,
              'Mất quyền sở hữu',
              'Bạn không phản hồi yêu cầu truy cập trong 3 ngày. Quyền sở hữu đã được chuyển.',
              'dispute',
              dispute._id.toString(),
            );
          } catch {}
        }
      }
    }
    return expired.length;
  }

  // ─────────────────────────────────────────────
  // Add Evidence
  // ─────────────────────────────────────────────
  async addEvidence(disputeId: string, userId: string, evidence: { type: string; url: string; description?: string }) {
    const dispute = await this.disputeModel.findById(disputeId);
    if (!dispute) throw new NotFoundException('Dispute not found');
    if (dispute.status !== DisputeStatus.OPEN && dispute.status !== DisputeStatus.PENDING_EVIDENCE) {
      throw new BadRequestException('Dispute is not accepting evidence');
    }

    dispute.evidence.push({
      user_id: userId, type: evidence.type as any, url: evidence.url,
      description: evidence.description, submitted_at: new Date(),
    });
    await dispute.save();
    return dispute;
  }

  // ─────────────────────────────────────────────
  // Admin Resolve (UC25, UC25b)
  // ─────────────────────────────────────────────
  async resolve(disputeId: string, dto: ResolveDisputeDto, adminId: string) {
    const dispute = await this.disputeModel.findById(disputeId);
    if (!dispute) throw new NotFoundException('Dispute not found');

    dispute.admin_id = adminId;
    dispute.resolution_notes = dto.notes;

    switch (dto.resolution_type) {
      case 'KEEP':
        dispute.status = DisputeStatus.RESOLVED_KEEP;
        break;
      case 'TRANSFER':
        dispute.status = DisputeStatus.RESOLVED_TRANSFER;
        if (dto.new_owner_id) {
          await this.locationModel.findByIdAndUpdate(dispute.location_id, { owner_id: dto.new_owner_id });
        }
        break;
      case 'REVOKE':
        dispute.status = DisputeStatus.RESOLVED_REVOKE;
        await this.locationModel.findByIdAndUpdate(dispute.location_id, { owner_id: null });
        break;
      case 'MERGE':
        dispute.status = DisputeStatus.RESOLVED_MERGE;
        // Merge logic handled separately
        break;
    }

    dispute.resolution_type = dto.resolution_type;
    await dispute.save();
    return dispute;
  }

  // ─────────────────────────────────────────────
  // Merge Locations (UC25b)
  // ─────────────────────────────────────────────
  async mergeLocations(sourceId: string, targetId: string, adminId: string) {
    const source = await this.locationModel.findById(sourceId);
    const target = await this.locationModel.findById(targetId);
    if (!source || !target) throw new NotFoundException('Location not found');

    // BR-58: Transfer reviews from source to target
    try {
      const ReviewModel = this.locationModel.db.model('Review');
      if (ReviewModel) {
        await ReviewModel.updateMany(
          { location_id: sourceId },
          { location_id: targetId },
        );
      }
    } catch {}

    // BR-58: Sum view_count
    const totalViews = (source.view_count || 0) + (target.view_count || 0);
    await this.locationModel.findByIdAndUpdate(targetId, { view_count: totalViews });

    // Mark source as deleted
    await this.locationModel.findByIdAndUpdate(sourceId, { status: LocationStatus.DELETED });

    // Create merge record
    const dispute = new this.disputeModel({
      location_id: targetId,
      dispute_type: DisputeType.MERGE_REQUEST,
      status: DisputeStatus.RESOLVED_MERGE,
      resolution_type: 'MERGE',
      merge_target_id: sourceId,
      admin_id: adminId,
    });
    await dispute.save();

    return { merged: true, target: targetId, source: sourceId };
  }

  // ─────────────────────────────────────────────
  // Appeal Duplicate (UC25c)
  // ─────────────────────────────────────────────
  async appealDuplicate(locationId: string, userId: string, evidence: string[]) {
    const location = await this.locationModel.findById(locationId);
    if (!location) throw new NotFoundException('Location not found');
    if (!location.is_duplicate) throw new BadRequestException('Location is not marked as duplicate');

    const existing = await this.disputeModel.findOne({
      location_id: locationId,
      dispute_type: DisputeType.APPEAL_DUPLICATE,
      status: { $in: [DisputeStatus.OPEN, DisputeStatus.PENDING_EVIDENCE] },
    });
    if (existing) throw new ConflictException('Appeal already pending');

    const dispute = new this.disputeModel({
      location_id: locationId,
      dispute_type: DisputeType.APPEAL_DUPLICATE,
      parties: [{ user_id: userId, role: 'claimant', submitted_at: new Date() }],
      evidence: evidence.map(url => ({
        user_id: userId, type: 'signage', url, submitted_at: new Date(),
      })),
      status: DisputeStatus.OPEN,
    });
    await dispute.save();
    return dispute;
  }

  async resolveAppeal(disputeId: string, approved: boolean, adminId: string) {
    const dispute = await this.disputeModel.findById(disputeId);
    if (!dispute) throw new NotFoundException('Dispute not found');

    dispute.admin_id = adminId;
    if (approved) {
      dispute.status = DisputeStatus.APPEAL_APPROVED;
      dispute.resolution_type = 'APPEAL_APPROVED';
      await this.locationModel.findByIdAndUpdate(dispute.location_id, { is_duplicate: false, duplicate_of: null });
    } else {
      dispute.status = DisputeStatus.APPEAL_REJECTED;
      dispute.resolution_type = 'APPEAL_REJECTED';
    }
    await dispute.save();
    return dispute;
  }

  // ─────────────────────────────────────────────
  // Mark as Duplicate (Admin)
  // ─────────────────────────────────────────────
  async markDuplicate(locationId: string, duplicateOfId: string, adminId: string) {
    await this.locationModel.findByIdAndUpdate(locationId, {
      is_duplicate: true, duplicate_of: duplicateOfId,
    });
    return { marked: true };
  }

  async unmarkDuplicate(locationId: string, adminId: string) {
    await this.locationModel.findByIdAndUpdate(locationId, {
      is_duplicate: false, duplicate_of: null,
    });
    return { unmarked: true };
  }

  // ─────────────────────────────────────────────
  // Query
  // ─────────────────────────────────────────────
  async findAll(type?: DisputeType, status?: DisputeStatus, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const filter: Record<string, unknown> = {};
    if (type) filter.dispute_type = type;
    if (status) filter.status = status;

    const [disputes, total] = await Promise.all([
      this.disputeModel.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
      this.disputeModel.countDocuments(filter),
    ]);
    return { data: disputes, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
  }

  async findById(id: string) {
    const dispute = await this.disputeModel.findById(id);
    if (!dispute) throw new NotFoundException('Dispute not found');
    return dispute;
  }
}
