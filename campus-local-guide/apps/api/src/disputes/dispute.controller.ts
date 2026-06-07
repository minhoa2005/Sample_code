import { Controller, Post, Get, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DisputeService } from './dispute.service';
import { CreateDisputeDto, RequestAccessDto, RespondAccessDto, ResolveDisputeDto } from './dto/create-dispute.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole, DisputeType, DisputeStatus } from '@campus/shared';

@ApiTags('disputes')
@Controller('disputes')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DisputeController {
  constructor(private readonly disputeService: DisputeService) {}

  @Post()
  @Roles(UserRole.CUSTOMER, UserRole.VENDOR)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Open a dispute' })
  async create(@Body() dto: CreateDisputeDto, @CurrentUser('_id') userId: string) {
    return this.disputeService.create(dto, userId);
  }

  @Post('request-access')
  @Roles(UserRole.VENDOR)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Request access to owned location' })
  async requestAccess(@Body() dto: RequestAccessDto, @CurrentUser('_id') userId: string) {
    return this.disputeService.requestAccess(dto, userId);
  }

  @Patch(':id/respond-access')
  @Roles(UserRole.VENDOR)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Owner: respond to access request' })
  async respondAccess(
    @Param('id') id: string,
    @Body() dto: RespondAccessDto,
    @CurrentUser('_id') ownerId: string,
  ) {
    return this.disputeService.respondAccess(id, dto.action, ownerId);
  }

  @Post(':id/evidence')
  @ApiOperation({ summary: 'Add evidence to dispute' })
  async addEvidence(
    @Param('id') id: string,
    @Body() body: { type: string; url: string; description?: string },
    @CurrentUser('_id') userId: string,
  ) {
    return this.disputeService.addEvidence(id, userId, body);
  }

  @Patch(':id/resolve')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: resolve dispute' })
  async resolve(@Param('id') id: string, @Body() dto: ResolveDisputeDto, @CurrentUser('_id') adminId: string) {
    return this.disputeService.resolve(id, dto, adminId);
  }

  @Post('merge')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: merge two locations' })
  async merge(@Body() body: { source_id: string; target_id: string }, @CurrentUser('_id') adminId: string) {
    return this.disputeService.mergeLocations(body.source_id, body.target_id, adminId);
  }

  @Post(':id/appeal')
  @Roles(UserRole.VENDOR)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Appeal duplicate marking' })
  async appeal(@Param('id') id: string, @Body('evidence') evidence: string[], @CurrentUser('_id') userId: string) {
    return this.disputeService.appealDuplicate(id, userId, evidence);
  }

  @Patch(':id/appeal/resolve')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: resolve appeal' })
  async resolveAppeal(
    @Param('id') id: string,
    @Body('approved') approved: boolean,
    @CurrentUser('_id') adminId: string,
  ) {
    return this.disputeService.resolveAppeal(id, approved, adminId);
  }

  @Patch('locations/:locationId/mark-duplicate')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: mark location as duplicate' })
  async markDuplicate(
    @Param('locationId') locationId: string,
    @Body('duplicate_of') duplicateOfId: string,
    @CurrentUser('_id') adminId: string,
  ) {
    return this.disputeService.markDuplicate(locationId, duplicateOfId, adminId);
  }

  @Patch('locations/:locationId/unmark-duplicate')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: unmark duplicate' })
  async unmarkDuplicate(@Param('locationId') locationId: string, @CurrentUser('_id') adminId: string) {
    return this.disputeService.unmarkDuplicate(locationId, adminId);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: list disputes' })
  async findAll(
    @Query('type') type?: DisputeType,
    @Query('status') status?: DisputeStatus,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.disputeService.findAll(type, status, page, limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get dispute detail' })
  async findById(@Param('id') id: string) {
    return this.disputeService.findById(id);
  }
}
