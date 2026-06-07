// Campus Local Guide — Utility Functions

/**
 * Haversine distance between two coordinates in meters
 */
export function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371000; // Earth radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Simple string similarity (Sørensen–Dice coefficient)
 */
export function stringSimilarity(a: string, b: string): number {
  const s1 = normalizeString(a);
  const s2 = normalizeString(b);
  if (s1 === s2) return 1;
  if (s1.length < 2 || s2.length < 2) return 0;

  const bigrams1 = getBigrams(s1);
  const bigrams2 = getBigrams(s2);
  const intersection = bigrams1.filter(b => bigrams2.includes(b));
  return (2 * intersection.length) / (bigrams1.length + bigrams2.length);
}

function normalizeString(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

function getBigrams(s: string): string[] {
  const bigrams: string[] = [];
  for (let i = 0; i < s.length - 1; i++) {
    bigrams.push(s.substring(i, i + 2));
  }
  return bigrams;
}

/**
 * Normalize phone number to Vietnamese format
 */
export function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('84')) return '0' + cleaned.slice(2);
  if (cleaned.startsWith('0')) return cleaned;
  return '0' + cleaned;
}

/**
 * Calculate trust level from score
 */
export function getTrustLevel(score: number): 'RESTRICTED' | 'NEW' | 'TRUSTED' {
  if (score < 0) return 'RESTRICTED';
  if (score < 30) return 'NEW';
  return 'TRUSTED';
}

/**
 * Calculate trending score
 */
export function calculateTrendingScore(
  viewCount: number,
  reviewCount: number,
  createdAt: Date
): number {
  const recencyDays = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
  const recencyFactor = Math.max(0, 1 - recencyDays / 30);
  return viewCount + reviewCount * 5 + recencyFactor * 100;
}

/**
 * Check if coordinates are within Hoa Lac radius
 */
export function isWithinHoaLac(lat: number, lng: number, radiusKm: number = 10): boolean {
  const distance = haversineDistance(lat, lng, 21.0381, 105.5240);
  return distance <= radiusKm * 1000;
}

/**
 * Generate OTP code
 */
export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Paginate helper
 */
export function getPagination(page: number = 1, limit: number = 20) {
  const p = Math.max(1, page);
  const l = Math.min(100, Math.max(1, limit));
  return { skip: (p - 1) * l, limit: l, page: p };
}
