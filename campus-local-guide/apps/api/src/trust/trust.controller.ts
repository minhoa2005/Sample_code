import { Controller, Post, Get, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TrustService } from './trust.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@campus/shared';

@ApiTags('trust')
@Controller('trust')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TrustController {
  constructor(private readonly trustService: TrustService) {}

  @Get('events/:userId')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: get trust events for user' })
  async getEvents(
    @Param('userId') userId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.trustService.getEvents(userId, page, limit);
  }

  @Post('adjust')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: manually adjust trust score' })
  async adjust(
    @Body() body: { user_id: string; points: number; reason: string },
    @CurrentUser('_id') adminId: string,
  ) {
    return this.trustService.adjust(body.user_id, body.points, adminId, body.reason);
  }
}
