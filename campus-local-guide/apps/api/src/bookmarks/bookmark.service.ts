import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Bookmark, BookmarkDocument } from './schemas/bookmark.schema';

@Injectable()
export class BookmarkService {
  constructor(@InjectModel(Bookmark.name) private bookmarkModel: Model<BookmarkDocument>) {}

  async toggle(userId: string, locationId: string) {
    const existing = await this.bookmarkModel.findOne({ user_id: userId, location_id: locationId });
    if (existing) {
      await this.bookmarkModel.deleteOne({ _id: existing._id });
      return { bookmarked: false };
    }
    await this.bookmarkModel.create({ user_id: userId, location_id: locationId });
    return { bookmarked: true };
  }

  async findByUser(userId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [bookmarks, total] = await Promise.all([
      this.bookmarkModel.find({ user_id: userId }).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
      this.bookmarkModel.countDocuments({ user_id: userId }),
    ]);
    return {
      data: bookmarks,
      pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
    };
  }
}
