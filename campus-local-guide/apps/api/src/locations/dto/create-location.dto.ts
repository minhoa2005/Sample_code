import { IsString, IsNotEmpty, IsNumber, IsArray, IsOptional, Min, Max, ArrayMinSize, ArrayMaxSize } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VALIDATION } from '@campus/shared';

export class CreateLocationDto {
  @ApiProperty({ example: 'Phở Thìn Bờ Hồ' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Quán phở nổi tiếng với hơn 30 năm lịch sử' })
  @IsString()
  @Min(VALIDATION.LOCATION_DESC_MIN)
  description: string;

  @ApiProperty({ example: 21.0381 })
  @IsNumber()
  @Min(-90) @Max(90)
  latitude: number;

  @ApiProperty({ example: 105.5240 })
  @IsNumber()
  @Min(-180) @Max(180)
  longitude: number;

  @ApiProperty({ example: '123 Đường ABC, Hòa Lạc' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ example: ['https://storage.supabase.co/img1.jpg'] })
  @IsArray()
  @ArrayMinSize(VALIDATION.IMAGES_LOCATION_MIN)
  @ArrayMaxSize(VALIDATION.IMAGES_LOCATION_MAX)
  @IsString({ each: true })
  images: string[];

  @ApiProperty({ example: ['tag1', 'tag2'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  tags: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category_id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subcategory_id?: string;
}
