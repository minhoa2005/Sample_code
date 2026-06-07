import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Report, ReportDocument } from './schemas/report.schema';
import { CreateReportDto } from './dto/create-report.dto';
import { ReportStatus, ReportType, TrustEventType, NotificationType } from '@campus/shared';
import { TrustService } from '../trust/trust.service';
import { NotificationService } from '../notifications/notification.service';
import { AdminService } from '../admin/admin.service';

@Injectable()
export class ReportService {
  constructor(
    @InjectModel(Report.name) private reportModel: Model<ReportDocument>,
    private trustService: TrustService,
    private notificationService: NotificationService,
    private adminService: AdminService,
  ) {}

  async create(dto: CreateReportDto, userId: string) {
    // BR-24: 1 report per user per target per type
    const existing = await this.reportModel.findOne({
      reporter_id: userId, target_id: dto.target_id, target_type: dto.target_type, report_type: dto.report_type, status: ReportStatus.PENDING,
    });
    if (existing) throw new ConflictException('You already reported this for the same reason');

    const report = new this.reportModel({
      reporter_id: userId,
      target_type: dto.target_type,
      target_id: dto.target_id,
      report_type: dto.report_type,
      description: dto.description,
      status: ReportStatus.PENDING,
    });
    await report.save();
    return report;
  }

  async findPending(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [reports, total] = await Promise.all([
      this.reportModel.find({ status: ReportStatus.PENDING }).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
      this.reportModel.countDocuments({ status: ReportStatus.PENDING }),
    ]);
    return { data: reports, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
  }

  async resolve(id: string, resolution: string, adminId: string, isValid: boolean = true) {
    const report = await this.reportModel.findById(id);
    if (!report) throw new NotFoundException('Report not found');
    if (report.status !== ReportStatus.PENDING) throw new BadRequestException('Report already processed');

    report.status = ReportStatus.RESOLVED;
    report.resolution = resolution;
    await report.save();

    // M2: Trust score update
    try {
      if (isValid) {
        // BR: Report confirmed correct → +5
        await this.trustService.addEvent(report.reporter_id.toString(), TrustEventType.REPORT_CONFIRMED, report._id.toString());
      } else {
        // BR-27: False report → -10
        await this.trustService.addEvent(report.reporter_id.toString(), TrustEventType.FALSE_REPORT, report._id.toString());
      }
    } catch {}

    // M3: Notify reporter
    try {
      await this.notificationService.create(
        report.reporter_id.toString(),
        NotificationType.REPORT_RESOLVED,
        'Báo cáo đã xử lý',
        `Báo cáo của bạn đã được xử lý: ${resolution}`,
        'report',
        report._id.toString(),
      );
    } catch {}

    // BR-43: Audit log
    try {
      await this.adminService.log(adminId, 'RESOLVE_REPORT', 'report', report._id.toString(), resolution);
    } catch {}

    return report;
  }

  async dismiss(id: string, adminId: string) {
    const report = await this.reportModel.findById(id);
    if (!report) throw new NotFoundException('Report not found');

    report.status = ReportStatus.DISMISSED;
    await report.save();

    // M2: False report → -10 trust
    try {
      await this.trustService.addEvent(report.reporter_id.toString(), TrustEventType.FALSE_REPORT, report._id.toString());
    } catch {}

    // M3: Notify reporter
    try {
      await this.notificationService.create(
        report.reporter_id.toString(),
        NotificationType.REPORT_RESOLVED,
        'Báo cáo đã xử lý',
        'Báo cáo của bạn đã bị bác bỏ.',
        'report',
        report._id.toString(),
      );
    } catch {}

    // BR-43: Audit log
    try {
      await this.adminService.log(adminId, 'DISMISS_REPORT', 'report', report._id.toString());
    } catch {}

    return report;
  }
}
