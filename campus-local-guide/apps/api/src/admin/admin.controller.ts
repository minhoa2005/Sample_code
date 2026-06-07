import { Controller, Get, Post, Put, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole, UserStatus } from '@campus/shared';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard stats' })
  async getDashboard() {
    return this.adminService.getDashboard();
  }

  @Get('users')
  @ApiOperation({ summary: 'List users' })
  async getUsers(
    @Query('search') search?: string,
    @Query('role') role?: UserRole,
    @Query('status') status?: UserStatus,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.getUsers(search, role, status, page, limit);
  }

  @Patch('users/:id/warn')
  @ApiOperation({ summary: 'Warn user' })
  async warnUser(@Param('id') id: string, @Body('reason') reason: string, @CurrentUser('_id') adminId: string) {
    return this.adminService.warnUser(id, adminId, reason);
  }

  @Patch('users/:id/ban')
  @ApiOperation({ summary: 'Ban user' })
  async banUser(@Param('id') id: string, @Body('reason') reason: string, @CurrentUser('_id') adminId: string) {
    return this.adminService.banUser(id, adminId, reason);
  }

  @Patch('users/:id/unban')
  @ApiOperation({ summary: 'Unban user' })
  async unbanUser(@Param('id') id: string, @CurrentUser('_id') adminId: string) {
    return this.adminService.unbanUser(id, adminId);
  }

  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Change user role' })
  async changeRole(@Param('id') id: string, @Body('role') role: UserRole, @CurrentUser('_id') adminId: string) {
    return this.adminService.changeRole(id, role, adminId);
  }

  @Patch('users/:id/trust')
  @ApiOperation({ summary: 'Adjust trust score' })
  async adjustTrust(
    @Param('id') id: string,
    @Body('points') points: number,
    @Body('reason') reason: string,
    @CurrentUser('_id') adminId: string,
  ) {
    return this.adminService.adjustTrust(id, points, adminId, reason);
  }

  @Post('categories')
  @ApiOperation({ summary: 'Create category' })
  async createCategory(@Body() body: any) {
    return this.adminService.createCategory(body);
  }

  @Put('categories/:id')
  @ApiOperation({ summary: 'Update category' })
  async updateCategory(@Param('id') id: string, @Body() body: any) {
    return this.adminService.updateCategory(id, body);
  }

  @Delete('categories/:id')
  @ApiOperation({ summary: 'Delete category' })
  async deleteCategory(@Param('id') id: string) {
    return this.adminService.deleteCategory(id);
  }

  @Post('tags')
  @ApiOperation({ summary: 'Create tag' })
  async createTag(@Body() body: any) {
    return this.adminService.createTag(body);
  }

  @Put('tags/:id')
  @ApiOperation({ summary: 'Update tag' })
  async updateTag(@Param('id') id: string, @Body() body: any) {
    return this.adminService.updateTag(id, body);
  }

  @Delete('tags/:id')
  @ApiOperation({ summary: 'Delete tag' })
  async deleteTag(@Param('id') id: string) {
    return this.adminService.deleteTag(id);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Get audit logs' })
  async getAuditLogs(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.adminService.getAuditLogs(page, limit);
  }
}
