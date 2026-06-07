// Campus Local Guide — Domain Types
import {
  UserRole, UserStatus, TrustLevel,
  LocationStatus, LocationSource,
  ReviewStatus,
  ClaimStatus,
  ReportType, ReportStatus,
  DisputeType, DisputeStatus,
  NotificationType,
} from './enums';

// ─────────────────────────────────────────────
// User
// ─────────────────────────────────────────────
export interface IUser {
  _id: string;
  email: string;
  password: string; // hashed
  role: UserRole;
  name: string;
  avatar?: string;
  phone?: string;
  phone_verified: boolean;
  trust_score: number;
  trust_level: TrustLevel;
  status: UserStatus;
  login_attempts: number;
  lock_until?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface IUserPublic {
  _id: string;
  email: string;
  role: UserRole;
  name: string;
  avatar?: string;
  phone?: string;
  phone_verified: boolean;
  trust_score: number;
  trust_level: TrustLevel;
  status: UserStatus;
}

// ─────────────────────────────────────────────
// Location
// ─────────────────────────────────────────────
export interface ILocation {
  _id: string;
  name: string;
  description: string;
  coordinates: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  address: string;
  images: string[];
  source: LocationSource;
  owner_id?: string;
  status: LocationStatus;
  view_count: number;
  avg_rating: number;
  review_count: number;
  potential_duplicate: boolean;
  is_duplicate: boolean;
  duplicate_of?: string;
  tags: string[];
  category_id?: string;
  subcategory_id?: string;
  created_by: string;
  created_at: Date;
  updated_at: Date;
  approved_at?: Date;
  approved_by?: string;
}

// ─────────────────────────────────────────────
// Category / SubCategory / Tag
// ─────────────────────────────────────────────
export interface ICategory {
  _id: string;
  name: string;
  description?: string;
  visible: boolean;
  created_at: Date;
}

export interface ISubCategory {
  _id: string;
  name: string;
  description?: string;
  category_id: string;
  visible: boolean;
  created_at: Date;
}

export interface ITag {
  _id: string;
  name: string;
  visible: boolean;
  created_at: Date;
}

// ─────────────────────────────────────────────
// Review / Reply
// ─────────────────────────────────────────────
export interface IReview {
  _id: string;
  rating: number; // 1-5
  content: string;
  images: string[];
  user_id: string;
  location_id: string;
  status: ReviewStatus;
  created_at: Date;
  updated_at: Date;
}

export interface IReply {
  _id: string;
  content: string;
  vendor_id: string;
  review_id: string;
  created_at: Date;
  updated_at: Date;
}

// ─────────────────────────────────────────────
// Product
// ─────────────────────────────────────────────
export interface IProduct {
  _id: string;
  name: string;
  image?: string;
  description?: string;
  price?: number;
  location_id: string;
  created_at: Date;
  updated_at: Date;
}

// ─────────────────────────────────────────────
// Claim
// ─────────────────────────────────────────────
export interface IClaim {
  _id: string;
  vendor_id: string;
  location_id: string;
  representative_name: string;
  phone: string;
  otp_verified: boolean;
  on_site_proof: string[];
  business_license?: string;
  status: ClaimStatus;
  admin_notes?: string;
  created_at: Date;
  updated_at: Date;
}

// ─────────────────────────────────────────────
// Report
// ─────────────────────────────────────────────
export interface IReport {
  _id: string;
  reporter_id: string;
  target_type: 'location' | 'review';
  target_id: string;
  report_type: ReportType;
  description?: string;
  status: ReportStatus;
  resolution?: string;
  created_at: Date;
  updated_at: Date;
}

// ─────────────────────────────────────────────
// Dispute
// ─────────────────────────────────────────────
export interface IDispute {
  _id: string;
  location_id: string;
  dispute_type: DisputeType;
  parties: IDisputeParty[];
  evidence: IDisputeEvidence[];
  status: DisputeStatus;
  resolution_type?: 'KEEP' | 'TRANSFER' | 'REVOKE' | 'MERGE' | 'APPEAL_APPROVED' | 'APPEAL_REJECTED';
  resolution_notes?: string;
  request_access_deadline?: Date;
  merge_target_id?: string;
  admin_id?: string;
  created_at: Date;
  updated_at: Date;
}

export interface IDisputeParty {
  user_id: string;
  role: 'claimant' | 'owner' | 'requester';
  submitted_at: Date;
}

export interface IDisputeEvidence {
  user_id: string;
  type: 'photo' | 'document' | 'signage' | 'other';
  url: string;
  description?: string;
  submitted_at: Date;
}

// ─────────────────────────────────────────────
// Bookmark
// ─────────────────────────────────────────────
export interface IBookmark {
  _id: string;
  user_id: string;
  location_id: string;
  created_at: Date;
}

// ─────────────────────────────────────────────
// Notification
// ─────────────────────────────────────────────
export interface INotification {
  _id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  content: string;
  read: boolean;
  reference_type?: string;
  reference_id?: string;
  created_at: Date;
}

// ─────────────────────────────────────────────
// Audit Log
// ─────────────────────────────────────────────
export interface IAuditLog {
  _id: string;
  admin_id: string;
  action: string;
  target_type: string;
  target_id: string;
  reason?: string;
  details?: Record<string, unknown>;
  created_at: Date;
}

// ─────────────────────────────────────────────
// Trust Event
// ─────────────────────────────────────────────
export interface ITrustEvent {
  _id: string;
  user_id: string;
  event_type: string;
  points: number;
  reference_id?: string;
  created_at: Date;
}

// ─────────────────────────────────────────────
// Merge Record
// ─────────────────────────────────────────────
export interface IMerge {
  _id: string;
  source_location_id: string;
  target_location_id: string;
  merged_review_count: number;
  admin_id: string;
  created_at: Date;
}

// ─────────────────────────────────────────────
// OTP Code
// ─────────────────────────────────────────────
export interface IOtpCode {
  _id: string;
  phone: string;
  code: string;
  attempts: number;
  expires_at: Date;
  created_at: Date;
}

// ─────────────────────────────────────────────
// Refresh Token
// ─────────────────────────────────────────────
export interface IRefreshToken {
  _id: string;
  user_id: string;
  token: string;
  expires_at: Date;
  created_at: Date;
}

// ─────────────────────────────────────────────
// API Response
// ─────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

// ─────────────────────────────────────────────
// DTOs (Request/Response)
// ─────────────────────────────────────────────
export interface RegisterDto {
  email: string;
  password: string;
  role: UserRole;
  name: string;
  phone?: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface CreateLocationDto {
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  address: string;
  images: string[];
  tags: string[];
  category_id?: string;
  subcategory_id?: string;
}

export interface CreateReviewDto {
  rating: number;
  content: string;
  images?: string[];
}

export interface CreateClaimDto {
  location_id: string;
  representative_name: string;
  phone: string;
  on_site_proof: string[];
  business_license?: string;
}

export interface CreateReportDto {
  target_type: 'location' | 'review';
  target_id: string;
  report_type: ReportType;
  description?: string;
}

export interface CreateDisputeDto {
  location_id: string;
  dispute_type: DisputeType;
  reason: string;
  evidence?: string[];
}

export interface RequestAccessDto {
  location_id: string;
  reason: string;
  evidence: string[];
}

export interface CreateProductDto {
  name: string;
  image?: string;
  description?: string;
  price?: number;
}
