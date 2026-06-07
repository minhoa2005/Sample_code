import { Controller, Post, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BookmarkService } from './bookmark.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('bookmarks')
@Controller('bookmarks')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BookmarkController {
  constructor(private readonly bookmarkService: BookmarkService) {}

  @Post(':locationId')
  @ApiOperation({ summary: 'Toggle bookmark' })
  async toggle(@Param('locationId') locationId: string, @CurrentUser('_id') userId: string) {
    return this.bookmarkService.toggle(userId, locationId);
  }

  @Get()
  @ApiOperation({ summary: 'Get user bookmarks' })
  async findByUser(
    @CurrentUser('_id') userId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.bookmarkService.findByUser(userId, page, limit);
  }
}
