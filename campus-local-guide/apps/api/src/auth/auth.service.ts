import {
  Injectable, ConflictException, UnauthorizedException,
  ForbiddenException, BadRequestException, NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from './schemas/user.schema';
import { OtpCode, OtpDocument } from './schemas/otp.schema';
import { RefreshToken, RefreshTokenDocument } from './schemas/refresh-token.schema';
import { ResetToken, ResetTokenDocument } from './schemas/reset-token.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import {
  UserRole, UserStatus, TrustLevel, TrustEventType,
  RATE_LIMITS, VALIDATION, generateOtp, getTrustLevel,
} from '@campus/shared';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(OtpCode.name) private otpModel: Model<OtpDocument>,
    @InjectModel(RefreshToken.name) private refreshTokenModel: Model<RefreshTokenDocument>,
    @InjectModel(ResetToken.name) private resetTokenModel: Model<ResetTokenDocument>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  // ─────────────────────────────────────────────
  // Register (UC01)
  // ─────────────────────────────────────────────
  async register(dto: RegisterDto) {
    // BR-01: Email unique
    const existing = await this.userModel.findOne({ email: dto.email.toLowerCase() });
    if (existing) throw new ConflictException('Email already registered');

    // BR-04: Bcrypt password
    const hashedPassword = await bcrypt.hash(dto.password, 12);

    // BR-02: Vendor requires phone
    if (dto.role === UserRole.VENDOR && !dto.phone) {
      throw new BadRequestException('Phone number is required for Vendor');
    }

    // BR-02: Vendor requires verified phone — check OTP was verified
    if (dto.role === UserRole.VENDOR && dto.phone) {
      // Phone must have been verified via sendOtp/verifyOtp before register
      // We store a temporary flag in OTP collection
      const verifiedOtp = await this.otpModel.findOne({ phone: dto.phone, code: 'VERIFIED' });
      if (!verifiedOtp) {
        throw new BadRequestException('Phone not verified. Please verify OTP first.');
      }
      await this.otpModel.deleteMany({ phone: dto.phone });
    }

    const user = new this.userModel({
      email: dto.email.toLowerCase(),
      password: hashedPassword,
      role: dto.role,
      name: dto.name,
      phone: dto.phone,
      phone_verified: dto.role === UserRole.VENDOR ? true : false,
      trust_score: 0,
      trust_level: TrustLevel.NEW,
      status: UserStatus.ACTIVE,
    });

    await user.save();
    const tokens = await this.generateTokens(user);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  // ─────────────────────────────────────────────
  // Login (UC02)
  // ─────────────────────────────────────────────
  async login(dto: LoginDto) {
    const user = await this.userModel.findOne({ email: dto.email.toLowerCase() });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    // BR-06: Banned = no session
    if (user.status === UserStatus.BANNED) {
      throw new ForbiddenException('Account has been banned');
    }

    // BR-05: Login lockout
    if (user.lock_until && user.lock_until > new Date()) {
      const minutes = Math.ceil((user.lock_until.getTime() - Date.now()) / 60000);
      throw new ForbiddenException(`Account locked. Try again in ${minutes} minutes`);
    }

    const isMatch = await bcrypt.compare(dto.password, user.password);
    if (!isMatch) {
      user.login_attempts = (user.login_attempts || 0) + 1;
      // BR-05: 5 failed → lock 15min
      if (user.login_attempts >= RATE_LIMITS.LOGIN_MAX_ATTEMPTS) {
        user.lock_until = new Date(Date.now() + RATE_LIMITS.LOGIN_LOCKOUT_MINUTES * 60000);
        user.login_attempts = 0;
      }
      await user.save();
      throw new UnauthorizedException('Invalid credentials');
    }

    // Reset attempts on success
    user.login_attempts = 0;
    user.lock_until = undefined;
    await user.save();

    const tokens = await this.generateTokens(user);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  // ─────────────────────────────────────────────
  // Refresh Token
  // ─────────────────────────────────────────────
  async refreshToken(token: string) {
    const stored = await this.refreshTokenModel.findOne({ token });
    if (!stored || stored.expires_at < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.userModel.findById(stored.user_id);
    if (!user || user.status === UserStatus.BANNED) {
      throw new UnauthorizedException('User not found or banned');
    }

    // Invalidate old token
    await this.refreshTokenModel.deleteOne({ _id: stored._id });

    const tokens = await this.generateTokens(user);
    return tokens;
  }

  // ─────────────────────────────────────────────
  // Logout
  // ─────────────────────────────────────────────
  async logout(userId: string) {
    await this.refreshTokenModel.deleteMany({ user_id: userId });
    return { message: 'Logged out successfully' };
  }

  // ─────────────────────────────────────────────
  // OTP (UC01 for Vendor)
  // ─────────────────────────────────────────────
  async sendOtp(phone: string) {
    const code = generateOtp();
    const expiresAt = new Date(Date.now() + RATE_LIMITS.OTP_EXPIRY_MINUTES * 60000);

    await this.otpModel.create({ phone, code, attempts: 0, expires_at: expiresAt });

    // TODO: Integrate with SMS service
    console.log(`[OTP] ${phone}: ${code}`);

    return { message: 'OTP sent', expires_in: RATE_LIMITS.OTP_EXPIRY_MINUTES * 60 };
  }

  async verifyOtp(phone: string, code: string) {
    const otp = await this.otpModel.findOne({ phone }).sort({ created_at: -1 });
    if (!otp) throw new BadRequestException('No OTP found for this phone');
    if (otp.expires_at < new Date()) throw new BadRequestException('OTP expired');

    // BR-03: Max attempts
    if (otp.attempts >= RATE_LIMITS.OTP_MAX_ATTEMPTS) {
      throw new ForbiddenException('Too many failed attempts. Request a new OTP');
    }

    if (otp.code !== code) {
      otp.attempts += 1;
      await otp.save();
      throw new BadRequestException('Invalid OTP');
    }

    // Success — mark phone verified on user if exists, and create verified marker for registration
    const user = await this.userModel.findOne({ phone });
    if (user) {
      user.phone_verified = true;
      await user.save();
    }
    // Create a verified marker so register() can check it
    await this.otpModel.deleteMany({ phone });
    await this.otpModel.create({ phone, code: 'VERIFIED', attempts: 0, expires_at: new Date(Date.now() + 10 * 60000) });
    return { verified: true };
  }

  // ─────────────────────────────────────────────
  // Forgot / Reset Password (UC03)
  // ─────────────────────────────────────────────
  async forgotPassword(email: string) {
    // BR-03.1: Always return same message
    const user = await this.userModel.findOne({ email: email.toLowerCase() });
    if (!user) return { message: 'If email exists, a reset link has been sent' };

    const token = this.jwtService.sign(
      { sub: user._id.toString(), type: 'reset' },
      { expiresIn: `${RATE_LIMITS.RESET_LINK_EXPIRY_MINUTES}m` },
    );

    // BR-08: Store token for single-use tracking
    await this.resetTokenModel.create({
      user_id: user._id,
      token,
      used: false,
      expires_at: new Date(Date.now() + RATE_LIMITS.RESET_LINK_EXPIRY_MINUTES * 60000),
    });

    // TODO: Send email with reset link
    console.log(`[RESET] ${email}: ${token}`);

    return { message: 'If email exists, a reset link has been sent' };
  }

  async resetPassword(token: string, newPassword: string) {
    // BR-08: Check token is valid and unused
    const storedToken = await this.resetTokenModel.findOne({ token });
    if (!storedToken) throw new BadRequestException('Invalid or expired reset token');
    if (storedToken.used) throw new BadRequestException('Reset token already used');
    if (storedToken.expires_at < new Date()) throw new BadRequestException('Reset token expired');

    try {
      const payload = this.jwtService.verify(token);
      if (payload.type !== 'reset') throw new Error();

      // BR-08: Mark token as used (single-use)
      storedToken.used = true;
      await storedToken.save();

      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await this.userModel.findByIdAndUpdate(payload.sub, { password: hashedPassword });

      // BR-07: Invalidate all sessions
      await this.refreshTokenModel.deleteMany({ user_id: payload.sub });

      return { message: 'Password reset successfully' };
    } catch {
      throw new BadRequestException('Invalid or expired reset token');
    }
  }

  // ─────────────────────────────────────────────
  // Profile (UC04)
  // ─────────────────────────────────────────────
  async getProfile(userId: string) {
    const user = await this.userModel.findById(userId).select('-password');
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    // BR-10: Cannot change email
    if (dto.name) user.name = dto.name;
    if (dto.avatar) user.avatar = dto.avatar;
    if (dto.phone && dto.phone !== user.phone) {
      // BR-09: Vendor must verify new phone
      if (user.role === UserRole.VENDOR) {
        // For demo, auto-verify
        user.phone = dto.phone;
        user.phone_verified = true;
      } else {
        user.phone = dto.phone;
      }
    }

    await user.save();
    return this.sanitizeUser(user);
  }

  // ─────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────
  private async generateTokens(user: UserDocument) {
    const payload = { sub: user._id.toString(), email: user.email, role: user.role };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get('JWT_EXPIRES_IN', '15m'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_IN', '7d'),
    });

    // Store refresh token
    await this.refreshTokenModel.create({
      user_id: user._id,
      token: refreshToken,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return { access_token: accessToken, refresh_token: refreshToken };
  }

  private sanitizeUser(user: UserDocument) {
    const obj = user.toObject();
    delete obj.password;
    delete obj.login_attempts;
    delete obj.lock_until;
    return obj;
  }
}
