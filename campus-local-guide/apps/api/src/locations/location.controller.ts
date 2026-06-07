import {
  Controller, Get, Post, Put, Patch, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LocationService } from './location.service';
import { CreateLocationDto } from './dto/create-location.dto';
import { QueryLocationDto } from './dto/query-location.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole, LocationStatus, TrustLevel } from '@campus/shared';

@ApiTags('locations')
@Controller('locations')
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Search and list locations' })
  async findAll(@Query() query: QueryLocationDto) {
    return this.locationService.findAll(query);
  }

  @Public()
  @Get('trending')
  @ApiOperation({ summary: 'Get trending locations' })
  async getTrending(@Query('category_id') categoryId?: string) {
    return this.locationService.getTrending(categoryId);
  }

  @Get('my-locations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my owned locations' })
  async findMyLocations(
    @CurrentUser('_id') userId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.locationService.findByOwner(userId, page, limit);
  }

  @Get('queue')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: get pending approval queue' })
  async findPendingApproval(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.locationService.findPendingApproval(page, limit);
  }

  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'Get all categories' })
  async getCategories() {
    return this.locationService.getCategories();
  }

  @Public()
  @Get('categories/:id/subcategories')
  @ApiOperation({ summary: 'Get subcategories' })
  async getSubCategories(@Param('id') categoryId: string) {
    return this.locationService.getSubCategories(categoryId);
  }

  @Public()
  @Get('tags')
  @ApiOperation({ summary: 'Get all tags' })
  async getTags() {
    return this.locationService.getTags();
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get location detail' })
  async findById(@Param('id') id: string, @CurrentUser('_id') userId?: string) {
    return this.locationService.findById(id, userId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER, UserRole.VENDOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit new location' })
  async create(
    @Body() dto: CreateLocationDto,
    @CurrentUser('_id') userId: string,
    @CurrentUser('role') role: UserRole,
    @CurrentUser('trust_level') trustLevel: TrustLevel,
  ) {
    return this.locationService.create(dto, userId, role, trustLevel);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update location' })
  async update(
    @Param('id') id: string,
    @Body() dto: Partial<CreateLocationDto>,
    @CurrentUser('_id') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.locationService.update(id, dto, userId, role);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: change location status' })
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: LocationStatus,
    @Body('reason') reason: string,
    @CurrentUser('_id') adminId: string,
  ) {
    return this.locationService.updateStatus(id, status, adminId, reason);
  }
}
