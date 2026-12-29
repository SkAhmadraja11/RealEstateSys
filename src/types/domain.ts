export type UserRole = 'CUSTOMER' | 'OWNER' | 'AGENT' | 'ADMIN';
export type KycStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';
export type ListingType = 'SALE' | 'RENT';
export type PropertyType = 'APARTMENT' | 'VILLA' | 'PLOT' | 'COMMERCIAL' | 'PG';
export type FurnishingType = 'UNFURNISHED' | 'SEMI' | 'FURNISHED';
export type PropertyStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'ACTIVE'
  | 'PAUSED'
  | 'SOLD'
  | 'RENTED'
  | 'REJECTED';
export type EnquiryStatus = 'NEW' | 'ASSIGNED' | 'CONTACTED' | 'CLOSED' | 'LOST';
export type VisitMode = 'IN_PERSON' | 'VIDEO';
export type VisitStatus =
  | 'REQUESTED'
  | 'CONFIRMED'
  | 'RESCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';
export type NotificationChannel = 'EMAIL' | 'SMS' | 'INAPP';

export type PriceInsightLabel =
  | 'GREAT_DEAL'
  | 'BELOW_MARKET'
  | 'FAIR_PRICE'
  | 'ABOVE_MARKET'
  | 'OVERPRICED';

export type AgentTier = 'ELITE' | 'TRUSTED' | 'STANDARD' | 'WATCH';

export type CheckinRejectReason =
  | 'OTP_LOCKED'
  | 'OTP_EXPIRED'
  | 'OTP_INVALID'
  | 'CLOCK_SKEW'
  | 'GPS_TOO_IMPRECISE'
  | 'OUTSIDE_WINDOW'
  | 'TOO_FAR'
  | 'INSUFFICIENT_PHOTOS';

export interface AgentScoreSnapshot {
  agentId: string;
  tier: AgentTier;
  finalScore: number;
  featuredEligible: boolean;
  responseMedianMin: number;
  noShowRate: number;
  conversionRate: number;
  avgRating: number;
  counts: {
    enquiries: number;
    visitsEvaluated: number;
    closes: number;
    ratings: number;
  };
  computedAt: string;
}

export interface PriceInsight {
  available: boolean;
  reason?: 'INSUFFICIENT_COMPS' | 'UNSUPPORTED_TYPE' | 'UNKNOWN_LOCALITY';
  n?: number;
  subjectPsf?: number;
  medianPsf?: number;
  deltaPct?: number;
  label?: PriceInsightLabel;
  sampleSize?: number;
  scope?: 'LOCALITY' | 'CITY';
  band?: {
    p25: number;
    p50: number;
    p75: number;
  };
  windowDays?: number;
  locality?: string;
  bhk?: number;
  computedAt?: string;
}

export interface CostLine {
  key: string;
  label: string;
  amount: number; // INR
  amountPaise: number;
}

export interface CostEstimate {
  currency: 'INR';
  listingType: ListingType;
  lines: CostLine[];
  total: number;
  totalPaise: number;
  emi: {
    monthly: number;
    principal: number;
    downPaymentPct: number;
    tenureYears: number;
    ratePct: number;
  } | null;
  assumptions: string[];
  disclaimer: string;
}

export interface NLSearchChip {
  key: string;
  label: string;
  value: string;
}

export interface NLSearchParseResponse {
  filters: {
    city?: string;
    locality?: string;
    listingType?: ListingType;
    propertyType?: PropertyType;
    bhk?: number[];
    maxPrice?: number;
    maxPricePaise?: number;
    amenities?: string[];
    q?: string;
  };
  chips: NLSearchChip[];
  confidence: number;
  unresolved: string[];
  needsConfirmation: boolean;
}

export interface PublicUser {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  kycStatus: KycStatus;
  agencyName: string | null;
  reraId: string | null;
  bio: string | null;
  verifiedAt: string | null;
  createdAt: string;
  scoreSnapshot?: AgentScoreSnapshot;
}

export interface PropertyImage {
  id: string;
  propertyId: string;
  url: string;
  alt: string;
  sortOrder: number;
  isCover: boolean;
  width: number;
  height: number;
}

export interface Property {
  id: string;
  ownerId: string;
  agentId: string;
  title: string;
  slug: string;
  description: string;
  listingType: ListingType;
  propertyType: PropertyType;
  bhk: number;
  bathrooms: number;
  balconies: number;
  superAreaSqft: number;
  carpetAreaSqft: number;
  floor: number;
  totalFloors: number;
  ageYears: number;
  furnishing: FurnishingType;
  price: number;
  deposit: number;
  maintenancePm: number;
  negotiable: boolean;
  availabilityDate: string;
  status: PropertyStatus;
  addressLine: string;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  lat: number;
  lng: number;
  amenities: string[];
  reraApproved: boolean;
  verifiedVisitAt: string | null;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
  images: PropertyImage[];
  agent?: PublicUser;
  owner?: PublicUser;
  contactUnlocked?: boolean;
  isVerifiedVisitActive?: boolean;
}

export interface Enquiry {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertySlug: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  agentId: string;
  agentName: string;
  message: string;
  budget: number | null;
  status: EnquiryStatus;
  createdAt: string;
  firstResponseAt?: string | null;
}

export interface Visit {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertySlug: string;
  propertyLocality: string;
  propertyLat?: number;
  propertyLng?: number;
  customerId: string;
  customerName: string;
  agentId: string;
  agentName: string;
  slotStart: string;
  slotEnd: string;
  mode: VisitMode;
  status: VisitStatus;
  notes: string;
  cancelReason: string | null;
  createdAt: string;
  checkinCompletedAt?: string | null;
  checkinDistanceM?: number | null;
  checkinAccuracyM?: number | null;
  otpExpiresAt?: string | null;
}

export interface NotificationItem {
  id: string;
  userId: string;
  channel: NotificationChannel;
  template: string;
  title: string;
  body: string;
  payload: Record<string, string | number | boolean | null>;
  readAt: string | null;
  sentAt: string;
  status: 'SENT' | 'QUEUED' | 'FAILED';
}

export interface SavedSearch {
  id: string;
  userId: string;
  label: string;
  queryParams: Record<string, string>;
  createdAt: string;
}

export interface DomainEvent {
  eventId: string;
  eventType:
    | 'property.created'
    | 'property.updated'
    | 'property.unpublished'
    | 'user.registered'
    | 'enquiry.created'
    | 'enquiry.assigned'
    | 'visit.requested'
    | 'visit.confirmed'
    | 'visit.rescheduled'
    | 'visit.completed'
    | 'visit.cancelled'
    | 'notification.requested';
  occurredAt: string;
  version: string;
  payload: Record<string, string | number | boolean | null>;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface LocalitySummary {
  locality: string;
  city: string;
  count: number;
  avgPriceSale: number;
  avgPriceRent: number;
  lat: number;
  lng: number;
  tagline: string;
  coverImage: string;
  hideStats?: boolean;
}

export interface AgentSlot {
  slotStart: string;
  slotEnd: string;
  label: string;
  dateLabel: string;
  available: boolean;
}

export interface ServiceHealth {
  name: string;
  port: number;
  status: 'healthy' | 'degraded';
  latencyMs: number;
  storage: string;
}
