import { IsString, Matches, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { VALIDATION } from '@campus/shared';

export class SendOtpDto {
  @ApiProperty({ example: '0912345678' })
  @IsString()
  @Matches(VALIDATION.PHONE_REGEX, { message: 'Invalid Vietnamese phone number' })
  phone: string;
}

export class VerifyOtpDto {
  @ApiProperty({ example: '0912345678' })
  @IsString()
  @Matches(VALIDATION.PHONE_REGEX, { message: 'Invalid Vietnamese phone number' })
  phone: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(6, 6)
  code: string;
}
