import { IsNumber, IsString, IsArray, IsOptional, Min, Max, ArrayMaxSize } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VALIDATION } from '@campus/shared';

export class CreateReviewDto {
  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  @IsNumber()
  @Min(1) @Max(5)
  rating: number;

  @ApiProperty({ example: 'Đồ ăn ngon, phục vụ tốt, giá cả hợp lý!' })
  @IsString()
  content: string;

  @ApiPropertyOptional({ example: ['https://storage.supabase.co/review1.jpg'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(VALIDATION.IMAGES_REVIEW_MAX)
  @IsString({ each: true })
  images?: string[];
}

export class CreateReplyDto {
  @ApiProperty({ example: 'Cảm ơn bạn đã đánh giá!' })
  @IsString()
  content: string;
}
