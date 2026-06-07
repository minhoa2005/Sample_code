import { IsString, IsNotEmpty, IsArray, IsOptional, ArrayMinSize } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateClaimDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  location_id: string;

  @ApiProperty({ example: 'Nguyen Van A' })
  @IsString()
  @IsNotEmpty()
  representative_name: string;

  @ApiProperty({ example: '0912345678' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: ['https://storage.supabase.co/proof1.jpg'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  on_site_proof: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  business_license?: string;
}
