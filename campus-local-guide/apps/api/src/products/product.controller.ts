import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ProductService } from './product.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@campus/shared';

@ApiTags('products')
@Controller('locations/:locationId/products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get products for a location' })
  async findByLocation(@Param('locationId') locationId: string) {
    return this.productService.findByLocation(locationId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add product (vendor)' })
  async create(
    @Param('locationId') locationId: string,
    @Body() body: any,
    @CurrentUser('_id') vendorId: string,
  ) {
    return this.productService.create(locationId, body, vendorId);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update product' })
  async update(@Param('id') id: string, @Body() body: any, @CurrentUser('_id') vendorId: string) {
    return this.productService.update(id, body, vendorId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete product' })
  async delete(@Param('id') id: string, @CurrentUser('_id') vendorId: string) {
    return this.productService.delete(id, vendorId);
  }
}
