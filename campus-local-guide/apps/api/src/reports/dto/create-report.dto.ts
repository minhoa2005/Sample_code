import { IsString, IsNotEmpty, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReportType } from '@campus/shared';

export class CreateReportDto {
  @ApiProperty({ enum: ['location', 'review'] })
  @IsString()
  @IsNotEmpty()
  target_type: 'location' | 'review';

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  target_id: string;

  @ApiProperty({ enum: ReportType })
  @IsEnum(ReportType)
  report_type: ReportType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}
