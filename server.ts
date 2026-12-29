import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import type {
  AgentSlot,
  DomainEvent,
  EnquiryStatus,
  FurnishingType,
  ListingType,
  LocalitySummary,
  Property,
  PropertyStatus,
  PropertyType,
  PublicUser,
  ServiceHealth,
  UserRole,
  VisitMode,
  VisitStatus,
} from './src/types/domain.ts';
import {
  hashPassword,
  maskEmail,
  maskPhone,
  revokeToken,
  signAccessToken,
  verifyAccessToken,
  verifyPassword,
  type TokenPayload,
} from './server/auth.ts';
import { buildSeedStore, GALLERY_IMAGES, VIJAYAWADA_LOCALITIES, type StoredUser } from './server/seed.ts';
import {
  computeCostEstimate,
  computePriceInsight,
  haversineMeters,
  parseNaturalLanguageSearch,
} from './server/differentiators.ts';
import { getSupabaseConfigStatus } from './server/supabase.ts';

dotenv.config();

const app = express();
app.use(express.json({ limit: '2mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple sliding-window in-memory rate limit (generous for preview)
const rateMap = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxPerMin: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || 'local';
    const key = `${ip}:${maxPerMin}`;
    const now = Date.now();
    const bucket = rateMap.get(key);
    if (!bucket || bucket.resetAt < now) {
      rateMap.set(key, { count: 1, resetAt: now + 60000 });
      return next();
    }
    bucket.count += 1;
    if (bucket.count > maxPerMin) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
      return;
    }
    next();
  };
}

app.use('/api', rateLimit(300));

// In-memory seeded store (persists for server lifetime; Supabase SQL migration provided in /supabase/migrations)
const store = buildSeedStore();
let totalApiRequests = 0;

app.use('/api', (_req, _res, next) => {
  totalApiRequests += 1;
  next();
});

interface AuthRequest extends Request {
  auth?: TokenPayload;
  currentUser?: StoredUser;
}

const knownLocalitySet = new Set(VIJAYAWADA_LOCALITIES.map((l) => l.name.toLowerCase()));
const insightTelemetry = { total: 0, insufficient: 0 };

function logFeature(feature: string, entityId: string, n: number, startedAt: number) {
  console.log(
    JSON.stringify({
      feature,
      entityId,
      n,
      duration_ms: Number((performance.now() - startedAt).toFixed(2)),
    }),
  );
}

function toPublicUser(user: StoredUser, maskPii = false): PublicUser {
  const { passwordHash: _ignored, ...rest } = user;
  const scoreSnapshot = user.role === 'AGENT' ? store.agentScoreSnapshots.get(user.id) : undefined;
  if (!maskPii) return { ...rest, scoreSnapshot };
  return {
    ...rest,
    email: maskEmail(rest.email),
    phone: maskPhone(rest.phone),
    scoreSnapshot,
  };
}

function emitEvent(
  eventType: DomainEvent['eventType'],
  payload: Record<string, string | number | boolean | null>,
): DomainEvent {
  const evt: DomainEvent = {
    eventId: `evt-${crypto.randomUUID().slice(0, 8)}`,
    eventType,
    occurredAt: new Date().toISOString(),
    version: '1.0',
    payload,
  };
  store.events.unshift(evt);
  if (store.events.length > 100) store.events.pop();
  return evt;
}

function addAudit(actor: StoredUser, action: string, entityType: string, entityId: string, summary: string) {
  store.auditLogs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actorId: actor.id,
    actorName: actor.fullName,
    action,
    entityType,
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  });
  if (store.auditLogs.length > 100) store.auditLogs.pop();
}

function parseBearer(req: Request): TokenPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return verifyAccessToken(header.slice(7).trim());
}

function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const token = parseBearer(req);
  if (token) {
    const user = store.users.find((u) => u.id === token.sub);
    if (user) {
      req.auth = token;
      req.currentUser = user;
    }
  }
  next();
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = parseBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const user = store.users.find((u) => u.id === token.sub);
  if (!user) {
    res.status(401).json({ error: 'Session user not found.' });
    return;
  }
  req.auth = token;
  req.currentUser = user;
  next();
}

function requireRoles(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.currentUser || !roles.includes(req.currentUser.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action.' });
      return;
    }
    next();
  };
}

function enrichProperty(prop: Property, viewer?: StoredUser): Property {
  const agent = store.users.find((u) => u.id === prop.agentId);
  const owner = store.users.find((u) => u.id === prop.ownerId);
  const hasEnquiryOrVisit = Boolean(
    viewer &&
      (viewer.role === 'ADMIN' ||
        viewer.id === prop.agentId ||
        viewer.id === prop.ownerId ||
        store.enquiries.some((e) => e.propertyId === prop.id && e.customerId === viewer.id) ||
        store.visits.some((v) => v.propertyId === prop.id && v.customerId === viewer.id)),
  );
  const isVerifiedVisitActive = Boolean(
    prop.verifiedVisitAt &&
      prop.status === 'ACTIVE' &&
      Date.now() - new Date(prop.verifiedVisitAt).getTime() <= 90 * 86400000,
  );
  return {
    ...prop,
    agent: agent ? toPublicUser(agent, !hasEnquiryOrVisit) : undefined,
    owner: owner ? toPublicUser(owner, !hasEnquiryOrVisit) : undefined,
    contactUnlocked: hasEnquiryOrVisit,
    isVerifiedVisitActive,
  };
}

// ------------------------------------------------------------
// HEALTH & METRICS
// ------------------------------------------------------------
function getHealthPayload() {
  const supabase = getSupabaseConfigStatus();
  const services: ServiceHealth[] = [
    { name: 'auth-service', port: 4001, status: 'healthy', latencyMs: 6, storage: supabase.configured ? 'Supabase Auth' : 'scrypt + JWT store' },
    { name: 'user-service', port: 4002, status: 'healthy', latencyMs: 8, storage: `${store.users.length} users` },
    { name: 'property-service', port: 4003, status: 'healthy', latencyMs: 11, storage: `${store.properties.length} properties` },
    { name: 'search-service', port: 4004, status: 'healthy', latencyMs: 9, storage: 'Geo + facet index' },
    { name: 'enquiry-service', port: 4005, status: 'healthy', latencyMs: 7, storage: `${store.enquiries.length} enquiries` },
    { name: 'visit-service', port: 4006, status: 'healthy', latencyMs: 10, storage: `${store.visits.length} visits` },
    { name: 'notification-service', port: 4007, status: 'healthy', latencyMs: 5, storage: `${store.notifications.length} delivered` },
  ];
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    supabase,
    services,
  };
}

app.get('/api/health', (_req, res) => res.json(getHealthPayload()));
app.get('/api/v1/health', (_req, res) => res.json(getHealthPayload()));

app.get('/api/v1/metrics', (_req, res) => {
  res.json({
    requestsTotal: totalApiRequests,
    activeProperties: store.properties.filter((p) => p.status === 'ACTIVE').length,
    totalUsers: store.users.length,
    totalEnquiries: store.enquiries.length,
    totalVisits: store.visits.length,
    eventsEmitted: store.events.length,
    uptimeSeconds: Math.round(process.uptime()),
  });
});

// ------------------------------------------------------------
// AUTH ROUTES
// ------------------------------------------------------------
const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  phone: z.string().trim().min(7).max(20).optional().default('+91 98480 00000'),
  password: z.string().min(8).max(120),
  role: z.enum(['CUSTOMER', 'OWNER', 'AGENT']).default('CUSTOMER'),
  agencyName: z.string().trim().max(100).optional(),
  reraId: z.string().trim().max(60).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

app.post('/api/v1/auth/register', rateLimit(30), (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    return;
  }
  const emailLower = parsed.data.email.toLowerCase();
  if (store.users.some((u) => u.email.toLowerCase() === emailLower)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const user: StoredUser = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    role: parsed.data.role,
    fullName: parsed.data.fullName,
    email: emailLower,
    phone: parsed.data.phone,
    avatarUrl: null,
    kycStatus: parsed.data.role === 'CUSTOMER' ? 'VERIFIED' : 'PENDING',
    agencyName: parsed.data.agencyName || null,
    reraId: parsed.data.reraId || null,
    bio: null,
    verifiedAt: parsed.data.role === 'CUSTOMER' ? new Date().toISOString() : null,
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(parsed.data.password),
  };
  store.users.push(user);
  emitEvent('user.registered', { userId: user.id, role: user.role });
  const token = signAccessToken({ sub: user.id, role: user.role, email: user.email });
  res.status(201).json({ token, user: toPublicUser(user) });
});

app.post('/api/v1/auth/login', rateLimit(40), (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid email and password.' });
    return;
  }
  const user = store.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signAccessToken({ sub: user.id, role: user.role, email: user.email });
  res.json({ token, user: toPublicUser(user) });
});

app.post('/api/v1/auth/logout', requireAuth, (req: AuthRequest, res) => {
  if (req.auth) revokeToken(req.auth.jti);
  res.json({ ok: true });
});

app.get('/api/v1/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: toPublicUser(req.currentUser!) });
});

app.get('/api/v1/auth/demo-accounts', (_req, res) => {
  const customer = store.users.find((u) => u.role === 'CUSTOMER');
  const owner = store.users.find((u) => u.role === 'OWNER');
  const agent = store.users.find((u) => u.role === 'AGENT');
  const admin = store.users.find((u) => u.role === 'ADMIN');
  res.json({
    accounts: [customer, owner, agent, admin]
      .filter((u): u is StoredUser => Boolean(u))
      .map((u) => ({
        role: u.role,
        fullName: u.fullName,
        email: u.email,
      })),
  });
});

// ------------------------------------------------------------
// AGENTS & AVAILABILITY
// ------------------------------------------------------------
app.get('/api/v1/agents', optionalAuth, (req: AuthRequest, res) => {
  const agents = store.users
    .filter((u) => u.role === 'AGENT')
    .map((u) => ({
      ...toPublicUser(u, req.currentUser?.role !== 'ADMIN'),
      activeListings: store.properties.filter((p) => p.agentId === u.id && p.status === 'ACTIVE').length,
      localities: Array.from(
        new Set(store.properties.filter((p) => p.agentId === u.id && p.status === 'ACTIVE').map((p) => p.locality)),
      ).slice(0, 3),
    }));
  res.json({ agents });
});

app.get('/api/v1/agents/:id', optionalAuth, (req: AuthRequest, res) => {
  const agent = store.users.find((u) => u.id === req.params.id && u.role === 'AGENT');
  if (!agent) {
    res.status(404).json({ error: 'Agent not found.' });
    return;
  }
  const listings = store.properties
    .filter((p) => p.agentId === agent.id && p.status === 'ACTIVE')
    .map((p) => enrichProperty(p, req.currentUser));
  const unlocked = Boolean(
    req.currentUser &&
      (req.currentUser.role === 'ADMIN' ||
        req.currentUser.id === agent.id ||
        store.enquiries.some((e) => e.agentId === agent.id && e.customerId === req.currentUser?.id) ||
        store.visits.some((v) => v.agentId === agent.id && v.customerId === req.currentUser?.id)),
  );
  res.json({
    agent: toPublicUser(agent, !unlocked),
    listings,
  });
});

function buildSlotsForAgent(agentId: string): AgentSlot[] {
  const booked = new Set(
    store.visits
      .filter((v) => v.agentId === agentId && ['REQUESTED', 'CONFIRMED', 'RESCHEDULED'].includes(v.status))
      .map((v) => new Date(v.slotStart).toISOString()),
  );
  const slots: AgentSlot[] = [];
  const base = new Date();
  const hours = [10, 11, 14, 16, 17]; // IST-like hours represented clearly in labels
  for (let d = 1; d <= 7; d++) {
    const day = new Date(base.getTime() + d * 86400000);
    const dateLabel = day.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    for (const hour of hours) {
      const start = new Date(day);
      start.setUTCHours(hour - 5, 30, 0, 0);
      const end = new Date(start.getTime() + 3600000);
      const iso = start.toISOString();
      if (start.getTime() <= Date.now()) continue;
      slots.push({
        slotStart: iso,
        slotEnd: end.toISOString(),
        label: `${String(hour > 12 ? hour - 12 : hour).padStart(2, '0')}:00 ${hour >= 12 ? 'PM' : 'AM'}`,
        dateLabel,
        available: !booked.has(iso),
      });
    }
  }
  return slots;
}

app.get('/api/v1/agents/:id/availability', (req, res) => {
  const agent = store.users.find((u) => u.id === req.params.id && u.role === 'AGENT');
  if (!agent) {
    res.status(404).json({ error: 'Agent not found.' });
    return;
  }
  res.json({ agentId: agent.id, slots: buildSlotsForAgent(agent.id) });
});

// ------------------------------------------------------------
// PROPERTIES & SEARCH
// ------------------------------------------------------------
app.get('/api/v1/properties/localities', (_req, res) => {
  const summaries: LocalitySummary[] = VIJAYAWADA_LOCALITIES.map((loc) => {
    const active = store.properties.filter((p) => p.locality === loc.name && p.status === 'ACTIVE');
    const sales = active.filter((p) => p.listingType === 'SALE');
    const rents = active.filter((p) => p.listingType === 'RENT');
    return {
      locality: loc.name,
      city: 'Vijayawada',
      count: active.length,
      avgPriceSale: sales.length ? Math.round(sales.reduce((acc, p) => acc + p.price, 0) / sales.length) : 0,
      avgPriceRent: rents.length ? Math.round(rents.reduce((acc, p) => acc + p.price, 0) / rents.length) : 0,
      lat: loc.lat,
      lng: loc.lng,
      tagline: loc.tagline,
      coverImage: loc.coverImage,
    };
  });
  res.json({ localities: summaries });
});

app.get('/api/v1/properties/featured', optionalAuth, (req: AuthRequest, res) => {
  const active = store.properties
    .filter((p) => p.status === 'ACTIVE')
    .sort((a, b) => b.viewsCount - a.viewsCount);
  const picks = [
    active.find((p) => p.locality === 'Benz Circle' && p.propertyType === 'APARTMENT'),
    active.find((p) => p.propertyType === 'VILLA'),
    active.find((p) => p.locality === 'MG Road' && p.propertyType === 'APARTMENT'),
    active.find((p) => p.locality === 'Kanuru' && p.listingType === 'SALE'),
    active.find((p) => p.locality === 'Labbipet' && p.listingType === 'SALE'),
    active.find((p) => p.locality === 'Patamata' && p.listingType === 'SALE'),
  ].filter((p): p is Property => Boolean(p));

  const seen = new Set(picks.map((p) => p.id));
  for (const item of active) {
    if (picks.length >= 6) break;
    if (!seen.has(item.id)) {
      picks.push(item);
      seen.add(item.id);
    }
  }
  res.json({ properties: picks.map((p) => enrichProperty(p, req.currentUser)) });
});

app.get('/api/v1/properties', optionalAuth, (req: AuthRequest, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const city = String(req.query.city || '').trim().toLowerCase();
  const locality = String(req.query.locality || '').trim().toLowerCase();
  const listingType = String(req.query.listingType || '').trim().toUpperCase() as ListingType | '';
  const propertyType = String(req.query.propertyType || '').trim().toUpperCase() as PropertyType | '';
  const furnishing = String(req.query.furnishing || '').trim().toUpperCase() as FurnishingType | '';
  const bhk = req.query.bhk ? Number(req.query.bhk) : null;
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
  const verifiedOnly = req.query.verifiedOnly === 'true';
  const amenitiesParam = String(req.query.amenities || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const sort = String(req.query.sort || 'relevance');
  const limit = Math.min(Math.max(Number(req.query.limit || 24), 1), 60);
  const cursor = req.query.cursor ? Number(req.query.cursor) : 0;

  let items = store.properties.filter((p) => p.status === 'ACTIVE');

  if (city) items = items.filter((p) => p.city.toLowerCase().includes(city));
  if (locality) items = items.filter((p) => p.locality.toLowerCase() === locality);
  if (listingType === 'SALE' || listingType === 'RENT') items = items.filter((p) => p.listingType === listingType);
  if (['APARTMENT', 'VILLA', 'PLOT', 'COMMERCIAL', 'PG'].includes(propertyType)) {
    items = items.filter((p) => p.propertyType === propertyType);
  }
  if (['UNFURNISHED', 'SEMI', 'FURNISHED'].includes(furnishing)) {
    items = items.filter((p) => p.furnishing === furnishing);
  }
  if (bhk !== null && Number.isFinite(bhk) && bhk > 0) {
    items = items.filter((p) => (bhk >= 4 ? p.bhk >= 4 : p.bhk === bhk));
  }
  if (minPrice !== null && Number.isFinite(minPrice) && minPrice > 0) {
    items = items.filter((p) => p.price >= minPrice);
  }
  if (maxPrice !== null && Number.isFinite(maxPrice) && maxPrice > 0) {
    items = items.filter((p) => p.price <= maxPrice);
  }
  if (verifiedOnly) items = items.filter((p) => p.reraApproved);
  if (amenitiesParam.length > 0) {
    items = items.filter((p) =>
      amenitiesParam.every((a) => p.amenities.some((pa) => pa.toLowerCase() === a)),
    );
  }
  if (q) {
    items = items.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.locality.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q),
    );
  }

  // Sort (relevance puts Benz Circle curated matches & RERA verified first, then price)
  items.sort((a, b) => {
    if (sort === 'price_asc') return a.price - b.price;
    if (sort === 'price_desc') return b.price - a.price;
    if (sort === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (sort === 'popular') return b.viewsCount - a.viewsCount;
    const scoreA = (a.locality === 'Benz Circle' ? 120 : 0) + (a.reraApproved ? 30 : 0) + a.viewsCount * 0.1;
    const scoreB = (b.locality === 'Benz Circle' ? 120 : 0) + (b.reraApproved ? 30 : 0) + b.viewsCount * 0.1;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.price - b.price;
  });

  const total = items.length;
  const page = items.slice(cursor, cursor + limit).map((p) => enrichProperty(p, req.currentUser));
  const nextCursor = cursor + limit < total ? String(cursor + limit) : null;

  res.json({
    properties: page,
    total,
    nextCursor,
  });
});

app.get('/api/v1/properties/:slugOrId', optionalAuth, (req: AuthRequest, res) => {
  const key = req.params.slugOrId;
  const property = store.properties.find((p) => p.slug === key || p.id === key);
  if (!property) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  property.viewsCount += 1;
  const similar = store.properties
    .filter(
      (p) =>
        p.id !== property.id &&
        p.status === 'ACTIVE' &&
        (p.locality === property.locality || p.propertyType === property.propertyType),
    )
    .slice(0, 3)
    .map((p) => enrichProperty(p, req.currentUser));
  res.json({ property: enrichProperty(property, req.currentUser), similar });
});

const createPropertySchema = z.object({
  title: z.string().trim().min(6).max(140),
  description: z.string().trim().min(20).max(2000),
  listingType: z.enum(['SALE', 'RENT']),
  propertyType: z.enum(['APARTMENT', 'VILLA', 'PLOT', 'COMMERCIAL', 'PG']),
  bhk: z.number().int().min(0).max(8),
  bathrooms: z.number().int().min(0).max(8),
  balconies: z.number().int().min(0).max(6).default(1),
  superAreaSqft: z.number().int().min(100).max(25000),
  carpetAreaSqft: z.number().int().min(100).max(25000),
  floor: z.number().int().min(0).max(60).default(1),
  totalFloors: z.number().int().min(0).max(60).default(5),
  ageYears: z.number().int().min(0).max(100).default(0),
  furnishing: z.enum(['UNFURNISHED', 'SEMI', 'FURNISHED']).default('SEMI'),
  price: z.number().positive(),
  deposit: z.number().min(0).default(0),
  maintenancePm: z.number().min(0).default(0),
  negotiable: z.boolean().default(true),
  locality: z.string().trim().min(2),
  addressLine: z.string().trim().min(4),
  pincode: z.string().trim().min(5).max(10).default('520010'),
  lat: z.number().min(16.3).max(16.8),
  lng: z.number().min(80.4).max(80.9),
  amenities: z.array(z.string()).default([]),
  reraApproved: z.boolean().default(false),
  coverImageUrl: z.string().trim().optional(),
  coverAlt: z.string().trim().min(4).max(160),
});

app.post('/api/v1/properties', requireAuth, requireRoles('OWNER', 'AGENT', 'ADMIN'), (req: AuthRequest, res) => {
  const parsed = createPropertySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid property details.' });
    return;
  }
  const data = parsed.data;
  const user = req.currentUser!;
  const id = `prop-${crypto.randomUUID().slice(0, 8)}`;
  const slug = `${data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${id.slice(-4)}`;
  const coverUrl =
    data.coverImageUrl && data.coverImageUrl.startsWith('/src/assets/images/')
      ? data.coverImageUrl
      : GALLERY_IMAGES[0].url;
  const agentId = user.role === 'AGENT' ? user.id : store.users.find((u) => u.role === 'AGENT')!.id;

  const images = [
    {
      id: `${id}-img-1`,
      propertyId: id,
      url: coverUrl,
      alt: data.coverAlt,
      sortOrder: 0,
      isCover: true,
      width: 1200,
      height: 900,
    },
    ...GALLERY_IMAGES.filter((g) => g.url !== coverUrl)
      .slice(0, 3)
      .map((g, idx) => ({
        id: `${id}-img-${idx + 2}`,
        propertyId: id,
        url: g.url,
        alt: `${data.title} — ${g.alt}`,
        sortOrder: idx + 1,
        isCover: false,
        width: g.width,
        height: g.height,
      })),
  ];

  const created: Property = {
    id,
    ownerId: user.id,
    agentId,
    title: data.title,
    slug,
    description: data.description,
    listingType: data.listingType,
    propertyType: data.propertyType,
    bhk: data.bhk,
    bathrooms: data.bathrooms,
    balconies: data.balconies,
    superAreaSqft: data.superAreaSqft,
    carpetAreaSqft: data.carpetAreaSqft,
    floor: data.floor,
    totalFloors: data.totalFloors,
    ageYears: data.ageYears,
    furnishing: data.furnishing,
    price: data.price,
    deposit: data.deposit,
    maintenancePm: data.maintenancePm,
    negotiable: data.negotiable,
    availabilityDate: new Date().toISOString().slice(0, 10),
    status: user.role === 'ADMIN' ? 'ACTIVE' : 'PENDING_REVIEW',
    addressLine: data.addressLine,
    locality: data.locality,
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    pincode: data.pincode,
    lat: data.lat,
    lng: data.lng,
    amenities: data.amenities,
    reraApproved: data.reraApproved,
    verifiedVisitAt: null,
    viewsCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    images,
  };
  store.properties.unshift(created);
  emitEvent('property.created', { propertyId: created.id, status: created.status, locality: created.locality });
  addAudit(user, 'PROPERTY_CREATED', 'PROPERTY', created.id, `Listed "${created.title}" in ${created.locality}.`);
  res.status(201).json({ property: enrichProperty(created, user) });
});

app.patch('/api/v1/properties/:id', requireAuth, requireRoles('OWNER', 'AGENT', 'ADMIN'), (req: AuthRequest, res) => {
  const prop = store.properties.find((p) => p.id === req.params.id);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const user = req.currentUser!;
  if (user.role !== 'ADMIN' && prop.ownerId !== user.id && prop.agentId !== user.id) {
    res.status(403).json({ error: 'You can only edit your own listings.' });
    return;
  }
  const patchSchema = z.object({
    title: z.string().trim().min(6).max(140).optional(),
    price: z.number().positive().optional(),
    status: z.enum(['DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'PAUSED', 'SOLD', 'RENTED', 'REJECTED']).optional(),
    negotiable: z.boolean().optional(),
  });
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload.' });
    return;
  }
  if (parsed.data.title) prop.title = parsed.data.title;
  if (parsed.data.price !== undefined) {
    const oldPrice = prop.price;
    prop.price = parsed.data.price;
    // Badge rule A3: any price change over 5% clears verifiedVisitAt
    if (oldPrice > 0 && Math.abs(prop.price - oldPrice) / oldPrice > 0.05) {
      prop.verifiedVisitAt = null;
    }
    const comp = store.comps.find((c) => c.propertyId === prop.id);
    if (comp) {
      comp.pricePaise = prop.price * 100;
      comp.psfPaise = prop.superAreaSqft > 0 ? Math.round((prop.price * 100) / prop.superAreaSqft) : 0;
      comp.updatedAt = new Date().toISOString();
    }
  }
  if (parsed.data.negotiable !== undefined) prop.negotiable = parsed.data.negotiable;
  if (parsed.data.status) {
    if (parsed.data.status === 'ACTIVE' && user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Only admins can publish pending properties directly.' });
      return;
    }
    prop.status = parsed.data.status;
    if (parsed.data.status === 'PAUSED' || parsed.data.status === 'REJECTED') {
      emitEvent('property.unpublished', { propertyId: prop.id, status: prop.status });
    }
  }
  prop.updatedAt = new Date().toISOString();
  emitEvent('property.updated', { propertyId: prop.id, status: prop.status });
  addAudit(user, 'PROPERTY_UPDATED', 'PROPERTY', prop.id, `Updated "${prop.title}" (${prop.status}).`);
  res.json({ property: enrichProperty(prop, user) });
});

app.delete('/api/v1/properties/:id', requireAuth, requireRoles('OWNER', 'AGENT', 'ADMIN'), (req: AuthRequest, res) => {
  const idx = store.properties.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const prop = store.properties[idx];
  const user = req.currentUser!;
  if (user.role !== 'ADMIN' && prop.ownerId !== user.id && prop.agentId !== user.id) {
    res.status(403).json({ error: 'You can only delete your own listings.' });
    return;
  }
  store.properties.splice(idx, 1);
  emitEvent('property.unpublished', { propertyId: prop.id, deleted: true });
  addAudit(user, 'PROPERTY_DELETED', 'PROPERTY', prop.id, `Removed "${prop.title}".`);
  res.json({ ok: true });
});

// ------------------------------------------------------------
// ENQUIRIES
// ------------------------------------------------------------
app.get('/api/v1/enquiries', requireAuth, (req: AuthRequest, res) => {
  const user = req.currentUser!;
  const items =
    user.role === 'ADMIN'
      ? store.enquiries
      : user.role === 'AGENT'
      ? store.enquiries.filter((e) => e.agentId === user.id)
      : user.role === 'OWNER'
      ? store.enquiries.filter((e) => {
          const prop = store.properties.find((p) => p.id === e.propertyId);
          return prop?.ownerId === user.id || e.customerId === user.id;
        })
      : store.enquiries.filter((e) => e.customerId === user.id);
  res.json({ enquiries: items });
});

app.post('/api/v1/enquiries', requireAuth, (req: AuthRequest, res) => {
  const schema = z.object({
    propertyId: z.string().min(1),
    message: z.string().trim().min(6).max(1000),
    budget: z.number().positive().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please enter a short message.' });
    return;
  }
  const prop = store.properties.find((p) => p.id === parsed.data.propertyId);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const user = req.currentUser!;
  const agent = store.users.find((u) => u.id === prop.agentId);
  const enquiry = {
    id: `enq-${crypto.randomUUID().slice(0, 8)}`,
    propertyId: prop.id,
    propertyTitle: prop.title,
    propertySlug: prop.slug,
    customerId: user.id,
    customerName: user.fullName,
    customerEmail: user.email,
    customerPhone: user.phone,
    agentId: prop.agentId,
    agentName: agent?.fullName || 'Advisor',
    message: parsed.data.message,
    budget: parsed.data.budget ?? prop.price,
    status: 'ASSIGNED' as EnquiryStatus,
    createdAt: new Date().toISOString(),
  };
  store.enquiries.unshift(enquiry);
  store.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: prop.agentId,
    channel: 'INAPP',
    template: 'enquiry.created',
    title: 'New buyer enquiry',
    body: `${user.fullName} enquired about ${prop.title}.`,
    payload: { enquiryId: enquiry.id, propertyId: prop.id },
    readAt: null,
    sentAt: new Date().toISOString(),
    status: 'SENT',
  });
  emitEvent('enquiry.created', { enquiryId: enquiry.id, propertyId: prop.id, customerId: user.id });
  emitEvent('enquiry.assigned', { enquiryId: enquiry.id, agentId: prop.agentId });
  res.status(201).json({ enquiry });
});

app.patch('/api/v1/enquiries/:id', requireAuth, requireRoles('AGENT', 'OWNER', 'ADMIN'), (req: AuthRequest, res) => {
  const enquiry = store.enquiries.find((e) => e.id === req.params.id);
  if (!enquiry) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  const schema = z.object({
    status: z.enum(['NEW', 'ASSIGNED', 'CONTACTED', 'CLOSED', 'LOST']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  enquiry.status = parsed.data.status;
  res.json({ enquiry });
});

// ------------------------------------------------------------
// VISITS (Booking rules: no past, no double-book, max 3 active, 2h reschedule cutoff)
// ------------------------------------------------------------
app.get('/api/v1/visits', requireAuth, (req: AuthRequest, res) => {
  const user = req.currentUser!;
  const items =
    user.role === 'ADMIN'
      ? store.visits
      : user.role === 'AGENT'
      ? store.visits.filter((v) => v.agentId === user.id)
      : user.role === 'OWNER'
      ? store.visits.filter((v) => {
          const prop = store.properties.find((p) => p.id === v.propertyId);
          return prop?.ownerId === user.id || v.customerId === user.id;
        })
      : store.visits.filter((v) => v.customerId === user.id);
  const enriched = items.map((v) => {
    const prop = store.properties.find((p) => p.id === v.propertyId);
    return { ...v, propertyLat: prop?.lat, propertyLng: prop?.lng };
  });
  res.json({ visits: enriched });
});

app.post('/api/v1/visits', requireAuth, (req: AuthRequest, res) => {
  const schema = z.object({
    propertyId: z.string().min(1),
    slotStart: z.string().min(10),
    slotEnd: z.string().min(10),
    mode: z.enum(['IN_PERSON', 'VIDEO']),
    notes: z.string().trim().max(500).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select a valid visit slot.' });
    return;
  }
  const prop = store.properties.find((p) => p.id === parsed.data.propertyId);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const startMs = new Date(parsed.data.slotStart).getTime();
  if (!Number.isFinite(startMs) || startMs <= Date.now()) {
    res.status(400).json({ error: 'Cannot schedule a visit in the past.' });
    return;
  }
  const user = req.currentUser!;
  const activeCount = store.visits.filter(
    (v) => v.customerId === user.id && ['REQUESTED', 'CONFIRMED', 'RESCHEDULED'].includes(v.status),
  ).length;
  if (activeCount >= 3) {
    res.status(400).json({ error: 'You already have 3 active site visits. Please complete or cancel one first.' });
    return;
  }
  const isoStart = new Date(startMs).toISOString();
  const conflict = store.visits.some(
    (v) =>
      v.agentId === prop.agentId &&
      new Date(v.slotStart).toISOString() === isoStart &&
      ['REQUESTED', 'CONFIRMED', 'RESCHEDULED'].includes(v.status),
  );
  if (conflict) {
    res.status(409).json({ error: 'That time slot has just been booked. Please pick another slot.' });
    return;
  }
  const agent = store.users.find((u) => u.id === prop.agentId);
  const visit = {
    id: `vis-${crypto.randomUUID().slice(0, 8)}`,
    propertyId: prop.id,
    propertyTitle: prop.title,
    propertySlug: prop.slug,
    propertyLocality: prop.locality,
    customerId: user.id,
    customerName: user.fullName,
    agentId: prop.agentId,
    agentName: agent?.fullName || 'Advisor',
    slotStart: isoStart,
    slotEnd: new Date(parsed.data.slotEnd).toISOString(),
    mode: parsed.data.mode as VisitMode,
    status: 'REQUESTED' as VisitStatus,
    notes: parsed.data.notes,
    cancelReason: null,
    createdAt: new Date().toISOString(),
  };
  store.visits.unshift(visit);
  store.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: prop.agentId,
    channel: 'INAPP',
    template: 'visit.requested',
    title: 'New site visit request',
    body: `${user.fullName} requested ${visit.mode === 'VIDEO' ? 'a video tour' : 'an in-person visit'} for ${prop.title}.`,
    payload: { visitId: visit.id, propertyId: prop.id },
    readAt: null,
    sentAt: new Date().toISOString(),
    status: 'SENT',
  });
  emitEvent('visit.requested', { visitId: visit.id, propertyId: prop.id, agentId: prop.agentId, mode: visit.mode });
  addAudit(user, 'VISIT_REQUESTED', 'VISIT', visit.id, `Requested ${visit.mode} visit for ${prop.title}.`);
  res.status(201).json({ visit });
});

app.patch('/api/v1/visits/:id/status', requireAuth, (req: AuthRequest, res) => {
  const visit = store.visits.find((v) => v.id === req.params.id);
  if (!visit) {
    res.status(404).json({ error: 'Visit not found.' });
    return;
  }
  const user = req.currentUser!;
  const isAgentOrAdmin = user.role === 'ADMIN' || user.id === visit.agentId;
  const isCustomer = user.id === visit.customerId;
  if (!isAgentOrAdmin && !isCustomer) {
    res.status(403).json({ error: 'Not authorized to update this visit.' });
    return;
  }
  const schema = z.object({
    status: z.enum(['CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']),
    slotStart: z.string().optional(),
    slotEnd: z.string().optional(),
    cancelReason: z.string().trim().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid visit status update.' });
    return;
  }
  const nextStatus = parsed.data.status;
  if ((nextStatus === 'CONFIRMED' || nextStatus === 'COMPLETED' || nextStatus === 'NO_SHOW') && !isAgentOrAdmin) {
    res.status(403).json({ error: 'Only the assigned agent or admin can confirm or complete visits.' });
    return;
  }
  if (nextStatus === 'RESCHEDULED') {
    const hoursUntil = (new Date(visit.slotStart).getTime() - Date.now()) / 3600000;
    if (hoursUntil < 2) {
      res.status(400).json({ error: 'Visits cannot be rescheduled within 2 hours of start time.' });
      return;
    }
    if (parsed.data.slotStart) visit.slotStart = new Date(parsed.data.slotStart).toISOString();
    if (parsed.data.slotEnd) visit.slotEnd = new Date(parsed.data.slotEnd).toISOString();
    emitEvent('visit.rescheduled', { visitId: visit.id, slotStart: visit.slotStart });
  }
  visit.status = nextStatus;
  if (nextStatus === 'CANCELLED') {
    visit.cancelReason = parsed.data.cancelReason || 'Cancelled by participant';
    emitEvent('visit.cancelled', { visitId: visit.id, reason: visit.cancelReason });
  }

  // Case study rule #7: confirming a visit increments view_count, notifies customer (INAPP + EMAIL),
  // and auto-creates & assigns an enquiry row if none exists.
  if (nextStatus === 'CONFIRMED') {
    const prop = store.properties.find((p) => p.id === visit.propertyId);
    if (prop) prop.viewsCount += 1;
    const customer = store.users.find((u) => u.id === visit.customerId);
    const hasEnquiry = store.enquiries.some(
      (e) => e.propertyId === visit.propertyId && e.customerId === visit.customerId,
    );
    if (!hasEnquiry && customer && prop) {
      const enq = {
        id: `enq-${crypto.randomUUID().slice(0, 8)}`,
        propertyId: prop.id,
        propertyTitle: prop.title,
        propertySlug: prop.slug,
        customerId: customer.id,
        customerName: customer.fullName,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        agentId: visit.agentId,
        agentName: visit.agentName,
        message: visit.notes || `Auto-created from confirmed ${visit.mode} site visit.`,
        budget: prop.price,
        status: 'ASSIGNED' as EnquiryStatus,
        createdAt: new Date().toISOString(),
      };
      store.enquiries.unshift(enq);
      emitEvent('enquiry.created', { enquiryId: enq.id, propertyId: prop.id, autoFromVisit: visit.id });
    }
    // A3: Generate 6-digit OTP on CONFIRMED, hash it, deliver ONLY to customer (never agent)
    const otpCode = String(crypto.randomInt(100000, 999999));
    const otpExpiresAt = new Date(Date.now() + 15 * 60000).toISOString();
    store.visitCheckins.set(visit.id, {
      visitId: visit.id,
      agentId: visit.agentId,
      otpHash: hashPassword(otpCode),
      otpExpiresAt,
      otpLastSentAt: new Date().toISOString(),
      attempts: 0,
      lat: null,
      lng: null,
      accuracyM: null,
      distanceM: null,
      photoHashes: [],
      completedAt: null,
      rejectReason: null,
    });
    visit.otpExpiresAt = otpExpiresAt;

    store.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: visit.customerId,
      channel: 'SMS',
      template: 'visit.otp',
      title: 'Your PeacEstate check-in OTP',
      body: `Share OTP ${otpCode} with ${visit.agentName} when they arrive for ${visit.propertyTitle}. Valid 15 min.`,
      payload: { visitId: visit.id, otp: otpCode, expiresAt: otpExpiresAt },
      readAt: null,
      sentAt: new Date().toISOString(),
      status: 'SENT',
    });
    store.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: visit.customerId,
      channel: 'INAPP',
      template: 'visit.confirmed',
      title: 'Site visit confirmed',
      body: `${visit.agentName} confirmed your ${visit.mode === 'VIDEO' ? 'video' : 'in-person'} tour of ${visit.propertyTitle}.`,
      payload: { visitId: visit.id, propertyId: visit.propertyId },
      readAt: null,
      sentAt: new Date().toISOString(),
      status: 'SENT',
    });
    store.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: visit.customerId,
      channel: 'EMAIL',
      template: 'visit.confirmed.email',
      title: 'Confirmation email queued',
      body: `Visit details sent for ${visit.propertyTitle} (${visit.propertyLocality}).`,
      payload: { visitId: visit.id },
      readAt: null,
      sentAt: new Date().toISOString(),
      status: 'SENT',
    });
    emitEvent('visit.confirmed', { visitId: visit.id, propertyId: visit.propertyId });
  }

  addAudit(user, `VISIT_${nextStatus}`, 'VISIT', visit.id, `Visit status updated to ${nextStatus}.`);
  res.json({ visit });
});

// ------------------------------------------------------------
// ACCOUNT: NOTIFICATIONS, FAVOURITES, SAVED SEARCHES
// ------------------------------------------------------------
app.get('/api/v1/notifications', requireAuth, (req: AuthRequest, res) => {
  const user = req.currentUser!;
  const items = store.notifications.filter((n) => n.userId === user.id);
  res.json({ notifications: items });
});

app.patch('/api/v1/notifications/:id/read', requireAuth, (req: AuthRequest, res) => {
  const item = store.notifications.find((n) => n.id === req.params.id && n.userId === req.currentUser!.id);
  if (!item) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  item.readAt = new Date().toISOString();
  res.json({ notification: item });
});

app.post('/api/v1/notifications/read-all', requireAuth, (req: AuthRequest, res) => {
  const nowIso = new Date().toISOString();
  store.notifications.forEach((n) => {
    if (n.userId === req.currentUser!.id && !n.readAt) n.readAt = nowIso;
  });
  res.json({ ok: true });
});

app.get('/api/v1/account/favourites', requireAuth, (req: AuthRequest, res) => {
  const set = store.favourites.get(req.currentUser!.id) || new Set<string>();
  const properties = store.properties.filter((p) => set.has(p.id)).map((p) => enrichProperty(p, req.currentUser));
  res.json({ favouriteIds: Array.from(set), properties });
});

app.post('/api/v1/account/favourites/:propertyId', requireAuth, (req: AuthRequest, res) => {
  const propId = req.params.propertyId;
  if (!store.properties.some((p) => p.id === propId)) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  let set = store.favourites.get(req.currentUser!.id);
  if (!set) {
    set = new Set<string>();
    store.favourites.set(req.currentUser!.id, set);
  }
  const active = set.has(propId);
  if (active) set.delete(propId);
  else set.add(propId);
  res.json({ saved: !active, favouriteIds: Array.from(set) });
});

app.get('/api/v1/account/saved-searches', requireAuth, (req: AuthRequest, res) => {
  res.json({
    savedSearches: store.savedSearches.filter((s) => s.userId === req.currentUser!.id),
  });
});

app.post('/api/v1/account/saved-searches', requireAuth, (req: AuthRequest, res) => {
  const schema = z.object({
    label: z.string().trim().min(2).max(120),
    queryParams: z.record(z.string(), z.string()),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid saved search.' });
    return;
  }
  const created = {
    id: `ss-${crypto.randomUUID().slice(0, 8)}`,
    userId: req.currentUser!.id,
    label: parsed.data.label,
    queryParams: parsed.data.queryParams,
    createdAt: new Date().toISOString(),
  };
  store.savedSearches.unshift(created);
  res.status(201).json({ savedSearch: created });
});

app.delete('/api/v1/account/saved-searches/:id', requireAuth, (req: AuthRequest, res) => {
  const idx = store.savedSearches.findIndex((s) => s.id === req.params.id && s.userId === req.currentUser!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Saved search not found.' });
    return;
  }
  store.savedSearches.splice(idx, 1);
  res.json({ ok: true });
});

// ------------------------------------------------------------
// DASHBOARD (Owner / Agent scoped listings)
// ------------------------------------------------------------
app.get('/api/v1/dashboard/properties', requireAuth, requireRoles('OWNER', 'AGENT', 'ADMIN'), (req: AuthRequest, res) => {
  const user = req.currentUser!;
  const items =
    user.role === 'ADMIN'
      ? store.properties
      : store.properties.filter((p) => p.ownerId === user.id || p.agentId === user.id);
  res.json({ properties: items.map((p) => enrichProperty(p, user)) });
});

// ------------------------------------------------------------
// ADMIN CONSOLE
// ------------------------------------------------------------
app.get('/api/v1/admin/overview', requireAuth, requireRoles('ADMIN'), (_req, res) => {
  const activeCount = store.properties.filter((p) => p.status === 'ACTIVE').length;
  const pendingCount = store.properties.filter((p) => p.status === 'PENDING_REVIEW').length;
  const confirmedVisits = store.visits.filter((v) => v.status === 'CONFIRMED' || v.status === 'COMPLETED').length;
  const totalViews = store.properties.reduce((sum, p) => sum + p.viewsCount, 0);

  const funnel = [
    { stage: 'Views', count: Math.round(totalViews / 4) },
    { stage: 'Enquiries', count: store.enquiries.length * 18 },
    { stage: 'Visits', count: store.visits.length * 12 },
    { stage: 'Confirmed', count: Math.max(1, confirmedVisits) * 9 },
  ];

  const monthlyRevenue = [
    { month: 'Jul', brokerage: 4.2, featured: 1.1 },
    { month: 'Aug', brokerage: 5.1, featured: 1.4 },
    { month: 'Sep', brokerage: 4.8, featured: 1.6 },
    { month: 'Oct', brokerage: 6.4, featured: 1.9 },
    { month: 'Nov', brokerage: 7.2, featured: 2.3 },
    { month: 'Dec', brokerage: 8.6, featured: 2.8 },
  ];

  res.json({
    metrics: {
      users: store.users.length,
      activeProperties: activeCount,
      pendingModeration: pendingCount,
      enquiries: store.enquiries.length,
      visits: store.visits.length,
      confirmedVisits,
      totalViews,
    },
    funnel,
    monthlyRevenue,
    health: getHealthPayload(),
    recentEnquiries: store.enquiries.slice(0, 10),
    recentVisits: store.visits.slice(0, 10),
    events: store.events.slice(0, 15),
    auditLogs: store.auditLogs.slice(0, 15),
  });
});

app.get('/api/v1/admin/users', requireAuth, requireRoles('ADMIN'), (_req, res) => {
  res.json({ users: store.users.map((u) => toPublicUser(u, false)) });
});

app.patch('/api/v1/admin/properties/:id/status', requireAuth, requireRoles('ADMIN'), (req: AuthRequest, res) => {
  const prop = store.properties.find((p) => p.id === req.params.id);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const schema = z.object({
    status: z.enum(['ACTIVE', 'PAUSED', 'REJECTED', 'PENDING_REVIEW', 'SOLD', 'RENTED']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid moderation status.' });
    return;
  }
  prop.status = parsed.data.status as PropertyStatus;
  prop.updatedAt = new Date().toISOString();
  addAudit(req.currentUser!, 'MODERATION_STATUS', 'PROPERTY', prop.id, `Set "${prop.title}" to ${prop.status}.`);
  emitEvent(prop.status === 'ACTIVE' ? 'property.updated' : 'property.unpublished', {
    propertyId: prop.id,
    status: prop.status,
  });
  res.json({ property: enrichProperty(prop, req.currentUser) });
});

// ------------------------------------------------------------
// A1. PRICE FAIRNESS ENGINE
// ------------------------------------------------------------
app.get('/api/v1/properties/:id/price-insight', (req, res) => {
  const started = performance.now();
  const key = req.params.id;
  const prop = store.properties.find((p) => p.id === key || p.slug === key);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const insight = computePriceInsight(prop, store.comps, knownLocalitySet);
  insightTelemetry.total += 1;
  if (!insight.available && insight.reason === 'INSUFFICIENT_COMPS') {
    insightTelemetry.insufficient += 1;
  }
  logFeature('price_insight', prop.id, insight.sampleSize ?? insight.n ?? 0, started);
  res.json(insight);
});

// ------------------------------------------------------------
// A2. AGENT RELIABILITY SCORE
// ------------------------------------------------------------
app.get('/api/v1/agents/:id/score', (req, res) => {
  const started = performance.now();
  const snapshot = store.agentScoreSnapshots.get(req.params.id);
  if (!snapshot) {
    res.status(404).json({ error: 'Agent score snapshot not found.' });
    return;
  }
  logFeature('agent_score', req.params.id, snapshot.counts.enquiries, started);
  res.json(snapshot);
});

// ------------------------------------------------------------
// A3. VERIFIED-VISIT GEO CHECK-IN & OTP RESEND
// ------------------------------------------------------------
app.post('/api/v1/visits/:id/resend-otp', requireAuth, (req: AuthRequest, res) => {
  const visit = store.visits.find((v) => v.id === req.params.id);
  if (!visit) {
    res.status(404).json({ error: 'Visit not found.' });
    return;
  }
  if (visit.status !== 'CONFIRMED') {
    res.status(400).json({ error: 'OTP is only available for confirmed visits.' });
    return;
  }
  const user = req.currentUser!;
  if (user.id !== visit.customerId && user.id !== visit.agentId && user.role !== 'ADMIN') {
    res.status(403).json({ error: 'Not authorized for this visit.' });
    return;
  }
  const existing = store.visitCheckins.get(visit.id);
  if (existing && Date.now() - new Date(existing.otpLastSentAt).getTime() < 60000) {
    res.status(429).json({ error: 'Please wait 60 seconds before requesting another OTP.' });
    return;
  }
  const otpCode = String(crypto.randomInt(100000, 999999));
  const otpExpiresAt = new Date(Date.now() + 15 * 60000).toISOString();
  store.visitCheckins.set(visit.id, {
    visitId: visit.id,
    agentId: visit.agentId,
    otpHash: hashPassword(otpCode),
    otpExpiresAt,
    otpLastSentAt: new Date().toISOString(),
    attempts: 0,
    lat: null,
    lng: null,
    accuracyM: null,
    distanceM: null,
    photoHashes: [],
    completedAt: null,
    rejectReason: null,
  });
  visit.otpExpiresAt = otpExpiresAt;
  store.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: visit.customerId,
    channel: 'SMS',
    template: 'visit.otp',
    title: 'New PeacEstate check-in OTP',
    body: `Share OTP ${otpCode} with ${visit.agentName} for ${visit.propertyTitle}. Valid 15 min.`,
    payload: { visitId: visit.id, otp: otpCode, expiresAt: otpExpiresAt },
    readAt: null,
    sentAt: new Date().toISOString(),
    status: 'SENT',
  });
  res.json({ ok: true, otpExpiresAt });
});

app.post('/api/v1/visits/:id/checkin', requireAuth, requireRoles('AGENT', 'ADMIN'), rateLimit(30), (req: AuthRequest, res) => {
  const started = performance.now();
  const visit = store.visits.find((v) => v.id === req.params.id);
  if (!visit) {
    res.status(404).json({ error: 'Visit not found.' });
    return;
  }
  const prop = store.properties.find((p) => p.id === visit.propertyId);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const user = req.currentUser!;
  if (user.role !== 'ADMIN' && visit.agentId !== user.id) {
    res.status(403).json({ error: 'Only the assigned advisor can check in.' });
    return;
  }

  const schema = z.object({
    otp: z.string().trim().length(6),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    accuracyM: z.number().min(0).max(5000),
    photoHashes: z.array(z.string().min(4)).default([]),
    hasFlatNumberPhoto: z.boolean().optional().default(false),
    deviceTimestamp: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid check-in submission payload.' });
    return;
  }

  const checkin = store.visitCheckins.get(visit.id);
  if (!checkin) {
    res.status(400).json({ error: 'No OTP generated for this visit yet. Confirm visit first.', rejectReason: 'OTP_EXPIRED' });
    return;
  }

  // Exact short-circuit validation order per spec A3
  if (checkin.attempts >= 5) {
    checkin.rejectReason = 'OTP_LOCKED';
    res.status(423).json({ error: 'OTP locked after 5 failed attempts.', rejectReason: 'OTP_LOCKED' });
    return;
  }
  if (Date.now() > new Date(checkin.otpExpiresAt).getTime()) {
    checkin.rejectReason = 'OTP_EXPIRED';
    res.status(400).json({ error: 'OTP expired. Ask the customer to request a new code.', rejectReason: 'OTP_EXPIRED' });
    return;
  }
  if (!verifyPassword(parsed.data.otp, checkin.otpHash)) {
    checkin.attempts += 1;
    checkin.rejectReason = 'OTP_INVALID';
    res.status(400).json({ error: `Invalid OTP (${5 - checkin.attempts} attempts left).`, rejectReason: 'OTP_INVALID' });
    return;
  }
  if (parsed.data.deviceTimestamp) {
    const skewMin = Math.abs(Date.now() - new Date(parsed.data.deviceTimestamp).getTime()) / 60000;
    if (Number.isFinite(skewMin) && skewMin > 10) {
      checkin.rejectReason = 'CLOCK_SKEW';
      res.status(400).json({ error: 'Device clock differs from server time by more than 10 minutes.', rejectReason: 'CLOCK_SKEW' });
      return;
    }
  }
  const maxAccuracy = parsed.data.hasFlatNumberPhoto ? 250 : 100;
  if (parsed.data.accuracyM > maxAccuracy) {
    checkin.rejectReason = 'GPS_TOO_IMPRECISE';
    res.status(400).json({
      error: `GPS accuracy (${parsed.data.accuracyM}m) exceeds ${maxAccuracy}m limit.`,
      rejectReason: 'GPS_TOO_IMPRECISE',
    });
    return;
  }
  const slotDeltaMin = Math.abs(Date.now() - new Date(visit.slotStart).getTime()) / 60000;
  if (slotDeltaMin > 30) {
    checkin.rejectReason = 'OUTSIDE_WINDOW';
    res.status(400).json({
      error: 'Check-in is only allowed within ±30 minutes of the scheduled visit slot.',
      rejectReason: 'OUTSIDE_WINDOW',
    });
    return;
  }
  const distanceM = haversineMeters(parsed.data.lat, parsed.data.lng, prop.lat, prop.lng);
  if (distanceM > 150) {
    checkin.rejectReason = 'TOO_FAR';
    checkin.distanceM = distanceM;
    res.status(400).json({
      error: `Advisor is ${distanceM}m away from the property pin (max 150m).`,
      rejectReason: 'TOO_FAR',
      distanceM,
    });
    return;
  }
  const uniquePhotos = new Set(parsed.data.photoHashes);
  if (parsed.data.photoHashes.length < 3 || uniquePhotos.size < 3) {
    checkin.rejectReason = 'INSUFFICIENT_PHOTOS';
    res.status(400).json({
      error: 'Please provide 3 distinct verification photo hashes.',
      rejectReason: 'INSUFFICIENT_PHOTOS',
    });
    return;
  }

  // Passed!
  const completedAt = new Date().toISOString();
  checkin.lat = parsed.data.lat;
  checkin.lng = parsed.data.lng;
  checkin.accuracyM = parsed.data.accuracyM;
  checkin.distanceM = distanceM;
  checkin.photoHashes = Array.from(uniquePhotos);
  checkin.completedAt = completedAt;
  checkin.rejectReason = null;

  visit.status = 'COMPLETED';
  visit.checkinCompletedAt = completedAt;
  visit.checkinDistanceM = distanceM;
  visit.checkinAccuracyM = parsed.data.accuracyM;
  prop.verifiedVisitAt = completedAt;

  store.propertyEvents.unshift({
    id: `pevt-${crypto.randomUUID().slice(0, 8)}`,
    propertyId: prop.id,
    kind: 'VERIFIED_VISIT',
    actorId: user.id,
    at: completedAt,
    meta: { visitId: visit.id, distanceM, accuracyM: parsed.data.accuracyM },
  });

  emitEvent('visit.completed', { visitId: visit.id, propertyId: prop.id, distanceM });
  addAudit(user, 'VISIT_GEO_VERIFIED', 'VISIT', visit.id, `Verified geo check-in at ${distanceM}m accuracy ${parsed.data.accuracyM}m.`);
  store.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: visit.customerId,
    channel: 'INAPP',
    template: 'visit.feedback',
    title: 'How was your visit?',
    body: `Your visit to ${prop.title} is verified complete. Rate ${visit.agentName} in your account.`,
    payload: { visitId: visit.id, propertyId: prop.id },
    readAt: null,
    sentAt: completedAt,
    status: 'SENT',
  });

  logFeature('geo_checkin', visit.id, uniquePhotos.size, started);
  res.json({
    verified: true,
    distanceM,
    accuracyM: parsed.data.accuracyM,
    verifiedVisitAt: completedAt,
    visit,
  });
});

// ------------------------------------------------------------
// A4. NATURAL-LANGUAGE SEARCH PARSER
// ------------------------------------------------------------
app.post('/api/v1/search/parse', rateLimit(30), (req, res) => {
  const started = performance.now();
  const q = typeof req.body?.q === 'string' ? req.body.q : '';
  const parsed = parseNaturalLanguageSearch(q);
  logFeature('nl_search_parse', q.slice(0, 40), parsed.chips.length, started);
  res.json(parsed);
});

// ------------------------------------------------------------
// A5. HIDDEN-COST CALCULATOR
// ------------------------------------------------------------
app.get('/api/v1/properties/:id/cost-estimate', (req, res) => {
  const started = performance.now();
  const key = req.params.id;
  const prop = store.properties.find((p) => p.id === key || p.slug === key);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const downPaymentPct = req.query.downPaymentPct !== undefined ? Number(req.query.downPaymentPct) : undefined;
  const tenureYears = req.query.tenureYears !== undefined ? Number(req.query.tenureYears) : undefined;
  const estimate = computeCostEstimate(prop, downPaymentPct, tenureYears);
  logFeature('cost_estimate', prop.id, estimate.lines.length, started);
  res.json(estimate);
});

// 404 fallback for unknown /api routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// ------------------------------------------------------------
// VITE MIDDLEWARE (DEV) OR STATIC DIST (PROD)
// ------------------------------------------------------------
const port = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`PeacEstate server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PeacEstate server:', err);
  process.exit(1);
});
