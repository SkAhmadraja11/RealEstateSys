import type {
  AgentScoreSnapshot,
  AgentTier,
  CostEstimate,
  CostLine,
  NLSearchChip,
  NLSearchParseResponse,
  PriceInsight,
  PriceInsightLabel,
  Property,
  PropertyType,
} from '../src/types/domain.ts';
import { VIJAYAWADA_LOCALITIES } from './seed.ts';

export interface CompRecord {
  propertyId: string;
  city: string;
  locality: string;
  propertyType: PropertyType;
  bhk: number;
  listingType: 'SALE' | 'RENT';
  superAreaSqft: number;
  pricePaise: number;
  psfPaise: number;
  updatedAt: string;
  status: 'ACTIVE' | 'SOLD' | 'RENTED';
}

export interface AgentEnquiryRecord {
  enquiryId: string;
  agentId: string;
  createdAt: string;
  firstResponseAt: string | null;
}

export interface AgentVisitRecord {
  visitId: string;
  agentId: string;
  status: 'COMPLETED' | 'NO_SHOW' | 'CONFIRMED' | 'CANCELLED';
  slotStart: string;
}

export interface AgentRatingRecord {
  id: string;
  agentId: string;
  rating: number;
  createdAt: string;
}

export interface CostConfig {
  city: string;
  stampDutyPct: number;
  registrationPct: number;
  gstPct: number;
  brokeragePct: number;
  legalFlatPaise: number;
  maintenanceMonths: number;
  loanRatePct: number;
  maxTenureYears: number;
}

export const COST_CONFIGS: Record<string, CostConfig> = {
  Vijayawada: {
    city: 'Vijayawada',
    stampDutyPct: 6.0,
    registrationPct: 2.0,
    gstPct: 0.0,
    brokeragePct: 1.0,
    legalFlatPaise: 1500000, // ₹15,000 in paise
    maintenanceMonths: 12,
    loanRatePct: 8.6,
    maxTenureYears: 20,
  },
};

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return percentile(sorted, 0.5);
}

// ------------------------------------------------------------
// A1. PRICE FAIRNESS ENGINE
// ------------------------------------------------------------
export function computePriceInsight(
  property: Pick<Property, 'city' | 'locality' | 'propertyType' | 'bhk' | 'listingType' | 'superAreaSqft' | 'price'>,
  comps: CompRecord[],
  knownLocalities: Set<string>,
): PriceInsight {
  if (property.propertyType === 'PLOT' || property.propertyType === 'COMMERCIAL') {
    return { available: false, reason: 'UNSUPPORTED_TYPE', n: 0 };
  }
  if (!knownLocalities.has(property.locality.toLowerCase())) {
    return { available: false, reason: 'UNKNOWN_LOCALITY', n: 0 };
  }
  if (property.superAreaSqft <= 0 || property.price <= 0) {
    return { available: false, reason: 'INSUFFICIENT_COMPS', n: 0 };
  }

  const cutoff = Date.now() - 180 * 86400000;
  const subjectPsf = property.price / property.superAreaSqft;

  const baseFilter = (c: CompRecord, allowWideCity: boolean) =>
    c.city.toLowerCase() === property.city.toLowerCase() &&
    (allowWideCity || c.locality.toLowerCase() === property.locality.toLowerCase()) &&
    c.propertyType === property.propertyType &&
    c.listingType === property.listingType &&
    c.bhk === property.bhk &&
    c.superAreaSqft > 0 &&
    c.pricePaise > 0 &&
    new Date(c.updatedAt).getTime() >= cutoff &&
    Math.abs(c.superAreaSqft - property.superAreaSqft) / property.superAreaSqft <= (allowWideCity ? 0.35 : 0.25);

  let matching = comps.filter((c) => baseFilter(c, false));
  let scope: 'LOCALITY' | 'CITY' = 'LOCALITY';

  if (matching.length < 12) {
    const cityFallback = comps.filter((c) => baseFilter(c, true));
    if (cityFallback.length >= 12) {
      matching = cityFallback;
      scope = 'CITY';
    } else {
      return { available: false, reason: 'INSUFFICIENT_COMPS', n: matching.length };
    }
  }

  const psfList = matching.map((c) => c.psfPaise / 100).sort((a, b) => a - b);
  const p25 = percentile(psfList, 0.25);
  const p50 = percentile(psfList, 0.5);
  const p75 = percentile(psfList, 0.75);

  if (p50 <= 0) {
    return { available: false, reason: 'INSUFFICIENT_COMPS', n: matching.length };
  }

  const deltaPct = ((subjectPsf - p50) / p50) * 100;
  let label: PriceInsightLabel;
  if (deltaPct <= -10) label = 'GREAT_DEAL';
  else if (deltaPct <= -4) label = 'BELOW_MARKET';
  else if (deltaPct < 4) label = 'FAIR_PRICE';
  else if (deltaPct < 10) label = 'ABOVE_MARKET';
  else label = 'OVERPRICED';

  return {
    available: true,
    subjectPsf: Math.round(subjectPsf),
    medianPsf: Math.round(p50),
    deltaPct: Number(deltaPct.toFixed(1)),
    label,
    sampleSize: matching.length,
    scope,
    band: {
      p25: Math.round(p25),
      p50: Math.round(p50),
      p75: Math.round(p75),
    },
    windowDays: 180,
    locality: scope === 'LOCALITY' ? property.locality : property.city,
    bhk: property.bhk,
    computedAt: new Date().toISOString(),
  };
}

// ------------------------------------------------------------
// A2. AGENT RELIABILITY SCORE (90-day window + Bayesian shrinkage prior 70)
// ------------------------------------------------------------
export function computeAgentScore(
  agentId: string,
  enquiries: AgentEnquiryRecord[],
  visits: AgentVisitRecord[],
  ratings: AgentRatingRecord[],
  closes: number,
): AgentScoreSnapshot {
  const cutoff = Date.now() - 90 * 86400000;
  const recentEnq = enquiries.filter((e) => e.agentId === agentId && new Date(e.createdAt).getTime() >= cutoff);
  const recentVisits = visits.filter((v) => v.agentId === agentId && new Date(v.slotStart).getTime() >= cutoff);
  const recentRatings = ratings
    .filter((r) => r.agentId === agentId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 20);

  const responseMins = recentEnq
    .filter((e) => e.firstResponseAt)
    .map((e) => Math.max(1, (new Date(e.firstResponseAt!).getTime() - new Date(e.createdAt).getTime()) / 60000));

  const responseMedianMin = responseMins.length ? median(responseMins) : 120;
  const responseC = responseMins.length ? clamp(1 - responseMedianMin / 240, 0, 1) : 0.5;

  const completed = recentVisits.filter((v) => v.status === 'COMPLETED').length;
  const noShows = recentVisits.filter((v) => v.status === 'NO_SHOW').length;
  const visitsEvaluated = completed + noShows;
  const noShowRate = visitsEvaluated > 0 ? noShows / Math.max(1, visitsEvaluated) : 0;
  const noshowC = visitsEvaluated > 0 ? 1 - noShowRate : 0.7;

  const enqCount = recentEnq.length;
  const conversionR = closes / Math.max(1, enqCount);
  const conversionC = enqCount > 0 ? Math.min(1, conversionR / 0.15) : 0.5;

  const avgRating = recentRatings.length
    ? recentRatings.reduce((sum, r) => sum + r.rating, 0) / recentRatings.length
    : 4.0;
  const ratingC = recentRatings.length ? clamp((avgRating - 3) / 2, 0, 1) : 0.5;

  const raw = 100 * (0.4 * responseC + 0.25 * noshowC + 0.2 * conversionC + 0.15 * ratingC);
  const finalScore = (raw * enqCount + 70 * 5) / (enqCount + 5);

  let tier: AgentTier;
  if (finalScore >= 85 && enqCount >= 10) tier = 'ELITE';
  else if (finalScore >= 70) tier = 'TRUSTED';
  else if (finalScore >= 55) tier = 'STANDARD';
  else tier = 'WATCH';

  return {
    agentId,
    tier,
    finalScore: Number(finalScore.toFixed(1)),
    featuredEligible: tier === 'ELITE' || tier === 'TRUSTED',
    responseMedianMin: Math.round(responseMedianMin),
    noShowRate: Number((noShowRate * 100).toFixed(1)),
    conversionRate: Number((conversionR * 100).toFixed(1)),
    avgRating: Number(avgRating.toFixed(1)),
    counts: {
      enquiries: enqCount,
      visitsEvaluated,
      closes,
      ratings: recentRatings.length,
    },
    computedAt: new Date().toISOString(),
  };
}

// ------------------------------------------------------------
// A3. GEO DISTANCE (Haversine matching PostGIS ST_Distance in meters)
// ------------------------------------------------------------
export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// ------------------------------------------------------------
// A4. NATURAL-LANGUAGE SEARCH PARSER (Trigram similarity + rules)
// ------------------------------------------------------------
function trigrams(input: string): Set<string> {
  const norm = `  ${input.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()}  `;
  const set = new Set<string>();
  for (let i = 0; i <= norm.length - 3; i++) {
    set.add(norm.slice(i, i + 3));
  }
  return set;
}

function trigramSimilarity(a: string, b: string): number {
  const setA = trigrams(a);
  const setB = trigrams(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let shared = 0;
  setA.forEach((g) => {
    if (setB.has(g)) shared += 1;
  });
  return (2 * shared) / (setA.size + setB.size);
}

const PROPERTY_TYPE_LEXICON: Array<[RegExp, PropertyType, string]> = [
  [/\b(apartments?|flats?|condos?)\b/i, 'APARTMENT', 'Apartment'],
  [/\b(villas?|bungalows?|independent houses?|duplex(?:es)?)\b/i, 'VILLA', 'Villa'],
  [/\b(plots?|lands?|sites?)\b/i, 'PLOT', 'Plot'],
  [/\b(commercial|offices?|shops?|showrooms?)\b/i, 'COMMERCIAL', 'Commercial'],
  [/\b(pg|hostels?|co-?living|studios?)\b/i, 'PG', 'Studio PG'],
];

const AMENITY_LEXICON: Array<[RegExp, string]> = [
  [/\b(covered\s+)?parking\b/i, 'Covered Parking'],
  [/\b(lift|elevator)\b/i, 'Lift Access'],
  [/\b(power\s+backup|generator|inverter)\b/i, 'Power Backup'],
  [/\bvastu\b/i, 'Vastu Compliant'],
  [/\brainwater\b/i, 'Rainwater Harvesting'],
  [/\bev(\s+charging)?\b/i, 'EV Charging Point'],
  [/\bgym(nasium)?\b/i, 'Gymnasium'],
  [/\bsecurity\b/i, '24/7 Security'],
];

export function parseNaturalLanguageSearch(rawQuery: string): NLSearchParseResponse {
  const q = rawQuery.trim();
  const lower = q.toLowerCase();
  const filters: NLSearchParseResponse['filters'] = { city: 'Vijayawada' };
  const chips: NLSearchChip[] = [];
  const unresolved: string[] = [];
  let matchedSignals = 0;

  // 1. Price extractor (e.g. "under 45 lakh", "under 45L", "1.2 cr", "25k")
  const priceMatch = lower.match(
    /(?:under|below|max|upto|up\s+to|within|less\s+than)?\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(cr|crore|l|lakh|lac|k|thousand)\b/i,
  );
  if (priceMatch) {
    const amount = Number(priceMatch[1]);
    const unit = priceMatch[2].toLowerCase();
    let inr = amount;
    if (unit === 'cr' || unit === 'crore') inr = Math.round(amount * 10000000);
    else if (unit === 'l' || unit === 'lakh' || unit === 'lac') inr = Math.round(amount * 100000);
    else if (unit === 'k' || unit === 'thousand') inr = Math.round(amount * 1000);
    filters.maxPrice = inr;
    filters.maxPricePaise = inr * 100;
    const label =
      inr >= 10000000
        ? `Under ₹${(inr / 10000000).toFixed(inr % 10000000 === 0 ? 0 : 1)} Cr`
        : inr >= 100000
        ? `Under ₹${(inr / 100000).toFixed(inr % 100000 === 0 ? 0 : 1)} L`
        : `Under ₹${Math.round(inr / 1000)}k`;
    chips.push({ key: 'maxPrice', label, value: String(inr) });
    matchedSignals += 1.2;
  }

  // 2. BHK extractor
  const bhkMatch = lower.match(/\b([1-5])\s*bhk\b/i);
  if (bhkMatch) {
    const count = Number(bhkMatch[1]);
    filters.bhk = [count];
    chips.push({ key: 'bhk', label: count >= 4 ? '4+ BHK' : `${count} BHK`, value: String(count) });
    matchedSignals += 1;
  }

  // 3. Listing type extractor
  if (/\b(rent|rental|lease|to-?let|for\s+rent)\b/i.test(lower)) {
    filters.listingType = 'RENT';
    chips.push({ key: 'listingType', label: 'For Rent', value: 'RENT' });
    matchedSignals += 0.9;
  } else if (/\b(buy|sale|purchase|for\s+sale)\b/i.test(lower)) {
    filters.listingType = 'SALE';
    chips.push({ key: 'listingType', label: 'For Sale', value: 'SALE' });
    matchedSignals += 0.9;
  }

  // 4. Property type lexicon
  for (const [regex, type, label] of PROPERTY_TYPE_LEXICON) {
    if (regex.test(lower)) {
      filters.propertyType = type;
      chips.push({ key: 'propertyType', label, value: type });
      matchedSignals += 0.9;
      break;
    }
  }

  // 5. Amenity lexicon
  const matchedAmenities: string[] = [];
  for (const [regex, amenity] of AMENITY_LEXICON) {
    if (regex.test(lower)) {
      matchedAmenities.push(amenity);
      chips.push({ key: 'amenities', label: amenity, value: amenity });
      matchedSignals += 0.5;
    }
  }
  if (matchedAmenities.length) filters.amenities = matchedAmenities;

  // 6. Locality matching via exact inclusion OR trigram similarity > 0.6
  const nearPhrase = lower.match(/\b(?:near|in|at|around|off)\s+([a-z][a-z\s]{2,26})/i);
  const candidatePhrase = nearPhrase ? nearPhrase[1].trim() : '';

  const exactHits = VIJAYAWADA_LOCALITIES.filter((loc) => lower.includes(loc.name.toLowerCase()));
  if (exactHits.length === 1) {
    filters.locality = exactHits[0].name;
    chips.push({ key: 'locality', label: exactHits[0].name, value: exactHits[0].name });
    matchedSignals += 1.2;
  } else if (exactHits.length > 1) {
    exactHits.forEach((h) => unresolved.push(h.name));
  } else if (candidatePhrase) {
    const scored = VIJAYAWADA_LOCALITIES.map((loc) => ({
      name: loc.name,
      score: trigramSimilarity(candidatePhrase, loc.name),
    }))
      .filter((s) => s.score > 0.6)
      .sort((a, b) => b.score - a.score);

    if (scored.length === 1) {
      filters.locality = scored[0].name;
      chips.push({ key: 'locality', label: scored[0].name, value: scored[0].name });
      matchedSignals += 1;
    } else if (scored.length > 1) {
      if (scored[0].score - scored[1].score > 0.15) {
        filters.locality = scored[0].name;
        chips.push({ key: 'locality', label: scored[0].name, value: scored[0].name });
        matchedSignals += 1;
      } else {
        scored.slice(0, 2).forEach((s) => unresolved.push(s.name));
      }
    }
  }

  // Vague subjective terms lower confidence so UI asks confirmation
  const isVague = /\b(cheap|affordable|nice|good|best|budget|luxury|calm)\b/i.test(lower);
  let confidence = clamp(matchedSignals / 3.2, 0, 1);
  if (isVague && matchedSignals < 1.8) confidence = Math.min(confidence, 0.35);
  if (q.length === 0) confidence = 0;

  return {
    filters,
    chips,
    confidence: Number(confidence.toFixed(2)),
    unresolved,
    needsConfirmation: confidence < 0.5 && q.length > 0,
  };
}

// ------------------------------------------------------------
// A5. HIDDEN-COST CALCULATOR (INR + exact paise, safe clamps)
// ------------------------------------------------------------
export function computeCostEstimate(
  property: Pick<Property, 'city' | 'listingType' | 'price' | 'deposit' | 'maintenancePm'>,
  downPaymentPctRaw?: number,
  tenureYearsRaw?: number,
): CostEstimate {
  const cfg = COST_CONFIGS[property.city] || COST_CONFIGS.Vijayawada;
  const downPaymentPct = clamp(Number.isFinite(downPaymentPctRaw) ? Number(downPaymentPctRaw) : 20, 0, 90);
  const tenureYears = clamp(
    Number.isFinite(tenureYearsRaw) ? Math.round(Number(tenureYearsRaw)) : cfg.maxTenureYears,
    1,
    30,
  );

  const toLine = (key: string, label: string, amountInr: number): CostLine => {
    const rounded = Math.round(amountInr);
    return { key, label, amount: rounded, amountPaise: rounded * 100 };
  };

  if (property.listingType === 'RENT') {
    const deposit = property.deposit > 0 ? property.deposit : property.price * 3;
    const brokerage = property.price; // 1 month typical
    const lines: CostLine[] = [
      toLine('first_month_rent', 'First month rent', property.price),
      toLine('security_deposit', 'Refundable security deposit', deposit),
      toLine('brokerage', 'Advisory brokerage (1 month)', brokerage),
      toLine('maintenance', 'First month maintenance', property.maintenancePm),
    ];
    const total = lines.reduce((sum, l) => sum + l.amount, 0);
    return {
      currency: 'INR',
      listingType: 'RENT',
      lines,
      total,
      totalPaise: total * 100,
      emi: null,
      assumptions: [
        'Refundable deposit typically equals 3 months rent in Vijayawada.',
        'Maintenance excludes metered electricity and water usage.',
      ],
      disclaimer: 'Estimate only. Confirm exact move-in terms in the rental agreement.',
    };
  }

  const base = property.price;
  const stampDuty = (base * cfg.stampDutyPct) / 100;
  const registration = (base * cfg.registrationPct) / 100;
  const gst = (base * cfg.gstPct) / 100;
  const brokerage = (base * cfg.brokeragePct) / 100;
  const legal = cfg.legalFlatPaise / 100;
  const maintenance = property.maintenancePm * cfg.maintenanceMonths;

  const lines: CostLine[] = [
    toLine('base', 'Property asking price', base),
    toLine('stamp_duty', `Stamp duty (${cfg.stampDutyPct.toFixed(1)}%)`, stampDuty),
    toLine('registration', `Registration (${cfg.registrationPct.toFixed(1)}%)`, registration),
    ...(gst > 0 ? [toLine('gst', `GST (${cfg.gstPct.toFixed(1)}%)`, gst)] : []),
    toLine('brokerage', `Brokerage (${cfg.brokeragePct.toFixed(1)}%)`, brokerage),
    toLine('legal', 'Legal & title verification', legal),
    ...(maintenance > 0 ? [toLine('maintenance', `Advance maintenance (${cfg.maintenanceMonths} mo)`, maintenance)] : []),
  ];

  const total = lines.reduce((sum, l) => sum + l.amount, 0);

  // Loan EMI calculation (safe against zero down payment / zero rate)
  const principal = Math.round(base - (base * downPaymentPct) / 100);
  const r = cfg.loanRatePct / 12 / 100;
  const n = tenureYears * 12;
  let monthly = 0;
  if (principal > 0 && n > 0) {
    if (r === 0) monthly = principal / n;
    else {
      const factor = Math.pow(1 + r, n);
      monthly = (principal * r * factor) / (factor - 1);
    }
  }

  return {
    currency: 'INR',
    listingType: 'SALE',
    lines,
    total,
    totalPaise: total * 100,
    emi: {
      monthly: Math.round(monthly),
      principal,
      downPaymentPct,
      tenureYears,
      ratePct: cfg.loanRatePct,
    },
    assumptions: [
      `${cfg.city} baseline: ${cfg.stampDutyPct}% stamp duty + ${cfg.registrationPct}% registration.`,
      `Home loan estimate uses ${cfg.loanRatePct}% p.a. floating interest over ${tenureYears} years.`,
      'Resale homes typically carry 0% GST; under-construction units may differ.',
    ],
    disclaimer: 'Estimate only, not a formal tax assessment or bank loan sanction.',
  };
}
