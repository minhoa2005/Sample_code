// Campus Local Guide — Enums

// ─────────────────────────────────────────────
// User
// ─────────────────────────────────────────────
export enum UserRole {
  CUSTOMER = 'CUSTOMER',
  VENDOR = 'VENDOR',
  ADMIN = 'ADMIN',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  WARNED = 'WARNED',
  BANNED = 'BANNED',
}

export enum TrustLevel {
  RESTRICTED = 'RESTRICTED',
  NEW = 'NEW',
  TRUSTED = 'TRUSTED',
}

// ─────────────────────────────────────────────
// Location
// ─────────────────────────────────────────────
export enum LocationStatus {
  SUBMITTED = 'SUBMITTED',
  PUBLISHED = 'PUBLISHED',
  REJECTED = 'REJECTED',
  HIDDEN = 'HIDDEN',
  PENDING_RE_APPROVAL = 'PENDING_RE_APPROVAL',
  DELETED = 'DELETED',
}

export enum LocationSource {
  CUSTOMER = 'CUSTOMER',
  VENDOR = 'VENDOR',
}

// ─────────────────────────────────────────────
// Review
// ─────────────────────────────────────────────
export enum ReviewStatus {
  PUBLISHED = 'PUBLISHED',
  DELETED = 'DELETED',
  REMOVED_BY_ADMIN = 'REMOVED_BY_ADMIN',
}

// ─────────────────────────────────────────────
// Claim
// ─────────────────────────────────────────────
export enum ClaimStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RELEASED = 'RELEASED',
  REVOKED = 'REVOKED',
}

// ─────────────────────────────────────────────
// Report
// ─────────────────────────────────────────────
export enum ReportType {
  WRONG_INFO = 'WRONG_INFO',
  SPAM = 'SPAM',
  CLOSED = 'CLOSED',
  WRONG_OWNER = 'WRONG_OWNER',
  OTHER = 'OTHER',
}

export enum ReportStatus {
  PENDING = 'PENDING',
  RESOLVED = 'RESOLVED',
  DISMISSED = 'DISMISSED',
}

// ─────────────────────────────────────────────
// Dispute
// ─────────────────────────────────────────────
export enum DisputeType {
  OWNER_WRONG = 'OWNER_WRONG',
  DUPLICATE_LOCATION = 'DUPLICATE_LOCATION',
  SAME_ADDRESS = 'SAME_ADDRESS',
  REQUEST_ACCESS = 'REQUEST_ACCESS',
  MERGE_REQUEST = 'MERGE_REQUEST',
  APPEAL_DUPLICATE = 'APPEAL_DUPLICATE',
}

export enum DisputeStatus {
  OPEN = 'OPEN',
  PENDING_EVIDENCE = 'PENDING_EVIDENCE',
  RESOLVED_KEEP = 'RESOLVED_KEEP',
  RESOLVED_TRANSFER = 'RESOLVED_TRANSFER',
  RESOLVED_REVOKE = 'RESOLVED_REVOKE',
  RESOLVED_MERGE = 'RESOLVED_MERGE',
  OWNER_APPROVED = 'OWNER_APPROVED',
  OWNER_REJECTED = 'OWNER_REJECTED',
  AUTO_TRANSFER = 'AUTO_TRANSFER',
  APPEAL_APPROVED = 'APPEAL_APPROVED',
  APPEAL_REJECTED = 'APPEAL_REJECTED',
  DISMISSED = 'DISMISSED',
}

// ─────────────────────────────────────────────
// Notification
// ─────────────────────────────────────────────
export enum NotificationType {
  LOCATION_APPROVED = 'LOCATION_APPROVED',
  LOCATION_REJECTED = 'LOCATION_REJECTED',
  CLAIM_APPROVED = 'CLAIM_APPROVED',
  CLAIM_REJECTED = 'CLAIM_REJECTED',
  NEW_REVIEW = 'NEW_REVIEW',
  REPORT_RESOLVED = 'REPORT_RESOLVED',
  DISPUTE_RESOLVED = 'DISPUTE_RESOLVED',
  USER_WARNED = 'USER_WARNED',
  USER_BANNED = 'USER_BANNED',
  ACCESS_REQUEST_RECEIVED = 'ACCESS_REQUEST_RECEIVED',
  ACCESS_REQUEST_APPROVED = 'ACCESS_REQUEST_APPROVED',
  ACCESS_REQUEST_REJECTED = 'ACCESS_REQUEST_REJECTED',
  ACCESS_REQUEST_AUTO_TRANSFERRED = 'ACCESS_REQUEST_AUTO_TRANSFERRED',
  LOCATION_MARKED_DUPLICATE = 'LOCATION_MARKED_DUPLICATE',
  DUPLICATE_APPEAL_RESULT = 'DUPLICATE_APPEAL_RESULT',
  MERGE_COMPLETED = 'MERGE_COMPLETED',
  EVIDENCE_REQUESTED = 'EVIDENCE_REQUESTED',
}

// ─────────────────────────────────────────────
// Trust Events
// ─────────────────────────────────────────────
export enum TrustEventType {
  LOCATION_APPROVED = 'LOCATION_APPROVED',
  REPORT_CONFIRMED = 'REPORT_CONFIRMED',
  REVIEW_SURVIVED = 'REVIEW_SURVIVED',
  CONTENT_REJECTED = 'CONTENT_REJECTED',
  FALSE_REPORT = 'FALSE_REPORT',
  ADMIN_ADJUSTMENT = 'ADMIN_ADJUSTMENT',
}
