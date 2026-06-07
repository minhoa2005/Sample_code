import { Controller, Post, Get, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ClaimService } from './claim.service';
import { CreateClaimDto } from './dto/create-claim.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@campus/shared';

@ApiTags('claims')
@Controller('claims')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ClaimController {
  constructor(private readonly claimService: ClaimService) {}

  @Post()
  @Roles(UserRole.VENDOR)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Submit a claim (vendor)' })
  async create(@Body() dto: CreateClaimDto, @CurrentUser('_id') vendorId: string) {
    return this.claimService.create(dto, vendorId);
  }

  @Get('queue')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: get pending claims' })
  async findPending(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.claimService.findPending(page, limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get claim detail' })
  async findById(@Param('id') id: string) {
    return this.claimService.findById(id);
  }

  @Patch(':id/approve')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: approve claim' })
  async approve(@Param('id') id: string, @CurrentUser('_id') adminId: string) {
    return this.claimService.approve(id, adminId);
  }

  @Patch(':id/reject')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: reject claim' })
  async reject(@Param('id') id: string, @Body('reason') reason: string, @CurrentUser('_id') adminId: string) {
    return this.claimService.reject(id, adminId, reason);
  }
}
