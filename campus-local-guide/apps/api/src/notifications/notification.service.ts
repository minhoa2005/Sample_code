import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification, NotificationDocument } from './schemas/notification.schema';
import { NotificationType } from '@campus/shared';

@Injectable()
export class NotificationService {
  constructor(@InjectModel(Notification.name) private notificationModel: Model<NotificationDocument>) {}

  async create(userId: string, type: NotificationType, title: string, content: string, referenceType?: string, referenceId?: string) {
    return this.notificationModel.create({
      user_id: userId, type, title, content,
      reference_type: referenceType, reference_id: referenceId,
    });
  }

  async findByUser(userId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [notifications, total] = await Promise.all([
      this.notificationModel.find({ user_id: userId }).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
      this.notificationModel.countDocuments({ user_id: userId }),
    ]);
    return { data: notifications, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
  }

  async markRead(id: string, userId: string) {
    const notification = await this.notificationModel.findById(id);
    if (!notification) throw new NotFoundException('Notification not found');
    if (notification.user_id.toString() !== userId) throw new NotFoundException('Notification not found');
    notification.read = true;
    await notification.save();
    return notification;
  }

  async markAllRead(userId: string) {
    await this.notificationModel.updateMany({ user_id: userId, read: false }, { read: true });
    return { message: 'All notifications marked as read' };
  }
}
