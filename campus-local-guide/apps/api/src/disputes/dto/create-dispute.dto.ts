import { IsString, IsNotEmpty, IsEnum, IsOptional, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DisputeType } from '@campus/shared';

export class CreateDisputeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  location_id: string;

  @ApiProperty({ enum: DisputeType })
  @IsEnum(DisputeType)
  dispute_type: DisputeType;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  evidence?: string[];
}

export class RequestAccessDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  location_id: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiProperty()
  @IsArray()
  @IsString({ each: true })
  evidence: string[];
}

export class RespondAccessDto {
  @ApiProperty({ enum: ['approve', 'reject'] })
  @IsString()
  @IsNotEmpty()
  action: 'approve' | 'reject';
}

export class ResolveDisputeDto {
  @ApiProperty({ enum: ['KEEP', 'TRANSFER', 'REVOKE', 'MERGE'] })
  @IsString()
  @IsNotEmpty()
  resolution_type: 'KEEP' | 'TRANSFER' | 'REVOKE' | 'MERGE';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  new_owner_id?: string;
}
