import { Controller, Post, Get, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReportService } from './report.service';
import { CreateReportDto } from './dto/create-report.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@campus/shared';

@ApiTags('reports')
@Controller('reports')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  @Post()
  @Roles(UserRole.CUSTOMER, UserRole.VENDOR)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Report location or review' })
  async create(@Body() dto: CreateReportDto, @CurrentUser('_id') userId: string) {
    return this.reportService.create(dto, userId);
  }

  @Get('queue')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: get pending reports' })
  async findPending(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.reportService.findPending(page, limit);
  }

  @Patch(':id/resolve')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: resolve report' })
  async resolve(@Param('id') id: string, @Body('resolution') resolution: string, @CurrentUser('_id') adminId: string) {
    return this.reportService.resolve(id, resolution, adminId);
  }

  @Patch(':id/dismiss')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Admin: dismiss report' })
  async dismiss(@Param('id') id: string, @CurrentUser('_id') adminId: string) {
    return this.reportService.dismiss(id, adminId);
  }
}
