// Campus Local Guide — Constants

// ─────────────────────────────────────────────
// Trust Score
// ─────────────────────────────────────────────
export const TRUST_THRESHOLD_TRUSTED = 30;
export const TRUST_POINTS = {
  LOCATION_APPROVED: 15,
  REPORT_CONFIRMED: 5,
  REVIEW_SURVIVED: 2,
  CONTENT_REJECTED: -10,
  FALSE_REPORT: -10,
} as const;

// ─────────────────────────────────────────────
// Rate Limits
// ─────────────────────────────────────────────
export const RATE_LIMITS = {
  SUBMIT_LOCATION_PER_DAY: 3,
  REVIEW_PER_USER_LOCATION: 1,
  REPLY_PER_REVIEW: 1,
  IMAGES_LOCATION_MIN: 1,
  IMAGES_LOCATION_MAX: 5,
  IMAGES_REVIEW_MAX: 3,
  PRODUCTS_PER_LOCATION_MAX: 50,
  OTP_EXPIRY_MINUTES: 5,
  OTP_MAX_ATTEMPTS: 5,
  LOGIN_MAX_ATTEMPTS: 5,
  LOGIN_LOCKOUT_MINUTES: 15,
  RESET_LINK_EXPIRY_MINUTES: 15,
  REJECT_CONSECUTIVE_FLAG: 3,
  REQUEST_ACCESS_DAYS: 3,
  MIN_ADMINS: 2,
  IMAGE_MAX_SIZE_MB: 5,
} as const;

// ─────────────────────────────────────────────
// Validation
// ─────────────────────────────────────────────
export const VALIDATION = {
  PASSWORD_MIN_LENGTH: 8,
  LOCATION_NAME_MIN: 3,
  LOCATION_NAME_MAX: 100,
  LOCATION_DESC_MIN: 10,
  REVIEW_CONTENT_MIN: 20,
  PHONE_REGEX: /^(0|\+84)[3|5|7|8|9][0-9]{8}$/,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

// ─────────────────────────────────────────────
// Geofence — Hoa Lac
// ─────────────────────────────────────────────
export const HOA_LAC_CENTER = {
  lat: 21.0381,
  lng: 105.5240,
};
export const HOA_LAC_RADIUS_KM = 10;

// ─────────────────────────────────────────────
// Duplicate Detection
// ─────────────────────────────────────────────
export const DEDUP = {
  NAME_SIMILARITY_THRESHOLD: 0.8,
  DISTANCE_THRESHOLD_M: 50,
} as const;

// ─────────────────────────────────────────────
// Map
// ─────────────────────────────────────────────
export const MAP = {
  DEFAULT_ZOOM: 14,
  CLUSTER_THRESHOLD: 10,
  VIEWPORT_PADDING: 0.1,
  ACCURACY_THRESHOLD_M: 50,
} as const;

// ─────────────────────────────────────────────
// Trending Score Weights
// ─────────────────────────────────────────────
export const TRENDING_WEIGHTS = {
  VIEW: 1,
  REVIEW: 5,
  RECENCY_DECAY_DAYS: 30,
} as const;
