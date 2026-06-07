import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReviewService } from './review.service';
import { CreateReviewDto, CreateReplyDto } from './dto/create-review.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@campus/shared';

@ApiTags('reviews')
@Controller()
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Public()
  @Get('locations/:locationId/reviews')
  @ApiOperation({ summary: 'Get reviews for a location' })
  async findByLocation(
    @Param('locationId') locationId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.reviewService.findByLocation(locationId, page, limit);
  }

  @Post('locations/:locationId/reviews')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER, UserRole.VENDOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Write a review' })
  async create(
    @Param('locationId') locationId: string,
    @Body() dto: CreateReviewDto,
    @CurrentUser('_id') userId: string,
  ) {
    return this.reviewService.create(locationId, dto, userId);
  }

  @Put('reviews/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edit your review' })
  async update(
    @Param('id') id: string,
    @Body() dto: CreateReviewDto,
    @CurrentUser('_id') userId: string,
  ) {
    return this.reviewService.update(id, dto, userId);
  }

  @Delete('reviews/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete your review' })
  async delete(@Param('id') id: string, @CurrentUser('_id') userId: string) {
    return this.reviewService.delete(id, userId);
  }

  @Patch('reviews/:id/admin-remove')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: remove review (UC22, BR-48)' })
  async adminRemove(
    @Param('id') id: string,
    @Body('reason') reason: string,
    @CurrentUser('_id') adminId: string,
  ) {
    return this.reviewService.adminRemove(id, adminId, reason);
  }

  @Post('reviews/:id/reply')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reply to a review (vendor only)' })
  async createReply(
    @Param('id') reviewId: string,
    @Body() dto: CreateReplyDto,
    @CurrentUser('_id') vendorId: string,
  ) {
    return this.reviewService.createReply(reviewId, dto, vendorId);
  }

  @Put('replies/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edit reply' })
  async updateReply(
    @Param('id') replyId: string,
    @Body() dto: CreateReplyDto,
    @CurrentUser('_id') vendorId: string,
  ) {
    return this.reviewService.updateReply(replyId, dto, vendorId);
  }
}
