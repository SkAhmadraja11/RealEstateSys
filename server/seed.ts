import type {
  AgentScoreSnapshot,
  AuditLog,
  DomainEvent,
  Enquiry,
  FurnishingType,
  ListingType,
  NotificationItem,
  Property,
  PropertyStatus,
  PropertyType,
  PublicUser,
  SavedSearch,
  UserRole,
  Visit,
} from '../src/types/domain.ts';
import { hashPassword } from './auth.ts';
import {
  computeAgentScore,
  type AgentEnquiryRecord,
  type AgentRatingRecord,
  type AgentVisitRecord,
  type CompRecord,
} from './differentiators.ts';

export interface StoredUser extends PublicUser {
  passwordHash: string;
}

export interface VisitCheckinRecord {
  visitId: string;
  agentId: string;
  otpHash: string;
  otpExpiresAt: string;
  otpLastSentAt: string;
  attempts: number;
  lat: number | null;
  lng: number | null;
  accuracyM: number | null;
  distanceM: number | null;
  photoHashes: string[];
  completedAt: string | null;
  rejectReason: string | null;
}

export interface StoreState {
  users: StoredUser[];
  properties: Property[];
  enquiries: Enquiry[];
  visits: Visit[];
  notifications: NotificationItem[];
  favourites: Map<string, Set<string>>;
  savedSearches: SavedSearch[];
  events: DomainEvent[];
  auditLogs: AuditLog[];
  comps: CompRecord[];
  agentEnquiries: AgentEnquiryRecord[];
  agentVisits: AgentVisitRecord[];
  agentRatings: AgentRatingRecord[];
  agentScoreSnapshots: Map<string, AgentScoreSnapshot>;
  visitCheckins: Map<string, VisitCheckinRecord>;
  propertyEvents: Array<{
    id: string;
    propertyId: string;
    kind: string;
    actorId: string;
    at: string;
    meta: Record<string, string | number | boolean | null>;
  }>;
}

// Generated architectural photography stored in src/assets/images
export const GALLERY_IMAGES = [
  {
    url: '/src/assets/images/hero_residence_1798563650344.jpg',
    alt: 'Sunlit living room with teak louver screens and balcony greenery',
    width: 1600,
    height: 900,
  },
  {
    url: '/src/assets/images/apt_benz_circle_1798563650794.jpg',
    alt: 'Bright living and dining space with limewash walls and oak furniture',
    width: 1200,
    height: 900,
  },
  {
    url: '/src/assets/images/villa_poranki_1798563649167.jpg',
    alt: 'Modern tropical courtyard villa exterior with terracotta brick screen',
    width: 1200,
    height: 900,
  },
  {
    url: '/src/assets/images/apt_mg_road_1798563651345.jpg',
    alt: 'Open-plan kitchen island with honed marble counter and walnut cabinetry',
    width: 1200,
    height: 900,
  },
  {
    url: '/src/assets/images/penthouse_kanuru_1798563652150.jpg',
    alt: 'Quiet master bedroom opening onto a landscaped private terrace',
    width: 1200,
    height: 900,
  },
  {
    url: '/src/assets/images/interior_balcony_1798563652054.jpg',
    alt: 'Covered veranda balcony overlooking a leafy avenue at sunrise',
    width: 1200,
    height: 900,
  },
] as const;

export interface LocalityMeta {
  name: string;
  lat: number;
  lng: number;
  pincode: string;
  tagline: string;
  coverImage: string;
}

export const VIJAYAWADA_LOCALITIES: LocalityMeta[] = [
  {
    name: 'Benz Circle',
    lat: 16.4997,
    lng: 80.6542,
    pincode: '520010',
    tagline: 'Central boulevard access with quiet side-street residences',
    coverImage: GALLERY_IMAGES[1].url,
  },
  {
    name: 'MG Road',
    lat: 16.5062,
    lng: 80.6358,
    pincode: '520002',
    tagline: 'Tree-lined avenues beside cafés, schools, and business offices',
    coverImage: GALLERY_IMAGES[3].url,
  },
  {
    name: 'Labbipet',
    lat: 16.5023,
    lng: 80.6422,
    pincode: '520010',
    tagline: 'Established residential lanes prized by families for calm living',
    coverImage: GALLERY_IMAGES[5].url,
  },
  {
    name: 'Patamata',
    lat: 16.4944,
    lng: 80.6631,
    pincode: '520010',
    tagline: 'Well-connected enclave with modern mid-rise communities',
    coverImage: GALLERY_IMAGES[0].url,
  },
  {
    name: 'Gunadala',
    lat: 16.5194,
    lng: 80.6669,
    pincode: '520004',
    tagline: 'Hillside views and breezy apartments near Eluru Road',
    coverImage: GALLERY_IMAGES[4].url,
  },
  {
    name: 'Poranki',
    lat: 16.4754,
    lng: 80.7069,
    pincode: '521137',
    tagline: 'Spacious courtyard villas and green gated layouts east of the city',
    coverImage: GALLERY_IMAGES[2].url,
  },
  {
    name: 'Currency Nagar',
    lat: 16.5138,
    lng: 80.6635,
    pincode: '520008',
    tagline: 'Quiet inner pockets close to hospitals and civic parks',
    coverImage: GALLERY_IMAGES[1].url,
  },
  {
    name: 'Bhavanipuram',
    lat: 16.5262,
    lng: 80.5882,
    pincode: '520012',
    tagline: 'Westside river-breeze neighbourhood with generous floorplans',
    coverImage: GALLERY_IMAGES[5].url,
  },
  {
    name: 'Ajit Singh Nagar',
    lat: 16.5356,
    lng: 80.6317,
    pincode: '520015',
    tagline: 'Accessible north Vijayawada homes with strong rental demand',
    coverImage: GALLERY_IMAGES[3].url,
  },
  {
    name: 'Ramavarappadu',
    lat: 16.5218,
    lng: 80.6845,
    pincode: '521108',
    tagline: 'Rapidly appreciating gateway hub towards the airport corridor',
    coverImage: GALLERY_IMAGES[0].url,
  },
  {
    name: 'Gollapudi',
    lat: 16.5364,
    lng: 80.5739,
    pincode: '521225',
    tagline: 'Open-sky residences and plots along the western ring road',
    coverImage: GALLERY_IMAGES[2].url,
  },
  {
    name: 'Kanuru',
    lat: 16.4859,
    lng: 80.6924,
    pincode: '520007',
    tagline: 'Academic and engineering corridor lined with sunlit penthouses',
    coverImage: GALLERY_IMAGES[4].url,
  },
  {
    name: 'Tadigapada',
    lat: 16.4832,
    lng: 80.7156,
    pincode: '521134',
    tagline: 'Peaceful villa plots and newly finished apartment blocks',
    coverImage: GALLERY_IMAGES[2].url,
  },
  {
    name: 'Nunna',
    lat: 16.5642,
    lng: 80.6852,
    pincode: '521212',
    tagline: 'Growing suburban retreat surrounded by mango groves',
    coverImage: GALLERY_IMAGES[5].url,
  },
];

// Deterministic PRNG (Mulberry32)
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AMENITY_POOL = [
  'Covered Parking',
  'Lift Access',
  'Power Backup',
  '24/7 Security',
  'Rainwater Harvesting',
  'Solar Water Heater',
  'Terrace Garden',
  'Vastu Compliant',
  'Gymnasium',
  'Children Play Area',
  'EV Charging Point',
  'Water Softener',
  'Video Door Phone',
  'Cross Ventilation',
  'Walking Track',
];

const AGENT_NAMES = [
  ['Srinivas Koduri', 'srinivas.k@nesthive.in', 'Krishna Estates', 'AP-RERA-2023-0194'],
  ['Ananya Reddy', 'ananya.r@nesthive.in', 'Atelier Homes VJA', 'AP-RERA-2022-0841'],
  ['Raghava Rao', 'raghava.rao@nesthive.in', 'Deccan Realty Group', 'AP-RERA-2024-0029'],
  ['Prashanthi Nair', 'prashanthi.n@nesthive.in', 'Coastline Advisory', 'AP-RERA-2023-0512'],
  ['Harsha Vardhan', 'harsha.v@nesthive.in', 'Benz Corridor Realty', 'AP-RERA-2021-0774'],
  ['Divya Lakshmi', 'divya.l@nesthive.in', 'Riverfront Properties', 'AP-RERA-2023-0663'],
  ['Karthik Challa', 'karthik.c@nesthive.in', 'Urban Canopy Homes', 'AP-RERA-2024-0118'],
  ['Shruti Menon', 'shruti.m@nesthive.in', 'Terracotta Advisory', 'AP-RERA-2022-0935'],
  ['Venkatesh P', 'venkatesh.p@nesthive.in', 'Amaravati Nest', 'AP-RERA-2021-0442'],
  ['Meenakshi Verma', 'meena.v@nesthive.in', 'MG Road Living', 'AP-RERA-2023-0309'],
  ['Nikhil Gundu', 'nikhil.g@nesthive.in', 'Kanuru Estates', 'AP-RERA-2024-0287'],
  ['Lakshmi Narayana', 'lakshmi.n@nesthive.in', 'Poranki Courtyard Co', 'AP-RERA-2022-0581'],
] as const;

const CUSTOMER_NAMES = [
  'Kavya Rao',
  'Arjun Deshmukh',
  'Sneha Kulkarni',
  'Vikramaditya Sai',
  'Priyanka Joshi',
  'Rohan Malhotra',
  'Bhavana Shetty',
  'Aditya Kiran',
  'Nandini Murthy',
  'Siddharth Varma',
  'Keerthi Reddy',
  'Manoj Kumar',
  'Deepika Iyer',
  'Varun Teja',
  'Swathi Naidu',
  'Pavan Kalyan G',
  'Aishwarya Prasad',
  'Surya Prakash',
  'Revathi Sharma',
  'Tejaswini B',
  'Gautam Krishna',
  'Aparna Bose',
  'Chetan Rao',
  'Madhuri Devi',
];

const ADMIN_NAMES = [
  ['Ahmad Raja', 'ahmadraja984821@gmail.com'],
  ['Ramesh N', 'ramesh.admin@nesthive.in'],
  ['Padma S', 'padma.admin@nesthive.in'],
  ['Kiran K', 'kiran.admin@nesthive.in'],
] as const;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function buildSeedStore(): StoreState {
  const rng = createRng(20261229);
  const sharedHash = hashPassword(process.env.SEED_DEFAULT_PASSWORD || 'Password123!');
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86400000).toISOString();

  const users: StoredUser[] = [];

  // 4 Admins
  ADMIN_NAMES.forEach(([fullName, email], idx) => {
    users.push({
      id: `usr-admin-${idx + 1}`,
      role: 'ADMIN',
      fullName,
      email,
      phone: idx === 0 ? '+91 90144 80783' : `+91 98480 1000${idx + 1}`,
      avatarUrl: null,
      kycStatus: 'VERIFIED',
      agencyName: 'PeacEstate Operations',
      reraId: null,
      bio: 'Platform moderation, verification, and marketplace governance.',
      verifiedAt: daysAgo(120 - idx * 10),
      createdAt: daysAgo(180 - idx * 10),
      passwordHash: sharedHash,
    });
  });

  // 12 Agents
  AGENT_NAMES.forEach(([fullName, email, agencyName, reraId], idx) => {
    users.push({
      id: `usr-agent-${idx + 1}`,
      role: 'AGENT',
      fullName,
      email,
      phone: `+91 98481 ${String(21000 + idx * 137).padStart(5, '0')}`,
      avatarUrl: null,
      kycStatus: 'VERIFIED',
      agencyName,
      reraId,
      bio: `Senior residential advisor specializing in verified apartments and courtyard homes across ${VIJAYAWADA_LOCALITIES[idx % VIJAYAWADA_LOCALITIES.length].name} and neighbouring avenues.`,
      verifiedAt: daysAgo(90 - idx * 4),
      createdAt: daysAgo(150 - idx * 4),
      passwordHash: sharedHash,
    });
  });

  // 24 Customers (first 4 also own properties for OWNER flow evaluation)
  CUSTOMER_NAMES.forEach((fullName, idx) => {
    const emailSlug = fullName.toLowerCase().replace(/[^a-z]+/g, '.');
    const role: UserRole = idx === 1 ? 'OWNER' : 'CUSTOMER';
    const email = idx === 0 ? 'kavya.rao@nesthive.in' : idx === 1 ? 'owner@nesthive.in' : `${emailSlug}@nesthive.in`;
    users.push({
      id: `usr-cust-${idx + 1}`,
      role,
      fullName,
      email,
      phone: `+91 99490 ${String(41000 + idx * 211).padStart(5, '0')}`,
      avatarUrl: null,
      kycStatus: idx < 16 ? 'VERIFIED' : 'PENDING',
      agencyName: role === 'OWNER' ? 'Independent Homeowner' : null,
      reraId: null,
      bio: role === 'OWNER' ? 'Direct homeowner offering well-kept residences in central Vijayawada.' : null,
      verifiedAt: idx < 16 ? daysAgo(45 - idx) : null,
      createdAt: daysAgo(70 - idx),
      passwordHash: sharedHash,
    });
  });

  const agents = users.filter((u) => u.role === 'AGENT');
  const customers = users.filter((u) => u.role === 'CUSTOMER');
  const owners = users.filter((u) => u.role === 'OWNER');

  const properties: Property[] = [];

  // Handcrafted top 12 case-study residences (guaranteed ACTIVE 2BHK APARTMENT <= ₹45L, top in Benz Circle)
  const curatedBenzAndCore = [
    {
      title: 'Sunlit 2BHK off MG Road, 3 min to Benz Circle',
      locality: 'Benz Circle',
      price: 4250000,
      area: 1180,
      carpet: 965,
      furnishing: 'SEMI' as FurnishingType,
      coverIdx: 1,
      floor: 4,
      totalFloors: 6,
      ageYears: 2,
      description:
        'A calm, east-facing two-bedroom apartment tucked down a quiet residential lane just three minutes from Benz Circle. Limewash-toned living interiors open onto a deep cross-ventilated balcony lined with neem trees. Walkable to schools, groceries, and MG Road bus links.',
    },
    {
      title: 'Courtyard-Facing 2BHK Residence at Benz Circle',
      locality: 'Benz Circle',
      price: 3950000,
      area: 1120,
      carpet: 910,
      furnishing: 'FURNISHED' as FurnishingType,
      coverIdx: 0,
      floor: 3,
      totalFloors: 5,
      ageYears: 3,
      description:
        'Thoughtfully appointed corner flat with teak louver screens, modular kitchen cabinetry, and morning sunlight across both bedrooms. Located inside a quiet boutique association of twelve families with dedicated covered parking.',
    },
    {
      title: 'Corner Balcony 2BHK near Trendset Mall, Benz Circle',
      locality: 'Benz Circle',
      price: 4400000,
      area: 1245,
      carpet: 1020,
      furnishing: 'SEMI' as FurnishingType,
      coverIdx: 5,
      floor: 5,
      totalFloors: 7,
      ageYears: 1,
      description:
        'Newly handed-over corner residence overlooking a tree-lined avenue steps from Trendset Mall. High ceilings, honed stone flooring, and generous utility balcony make daily living effortless for young families.',
    },
    {
      title: 'Minimalist 2BHK Garden-Edge Home, Benz Circle',
      locality: 'Benz Circle',
      price: 3780000,
      area: 1085,
      carpet: 890,
      furnishing: 'UNFURNISHED' as FurnishingType,
      coverIdx: 3,
      floor: 2,
      totalFloors: 5,
      ageYears: 4,
      description:
        'Bright unfurnished shell ready for your own interior signature. Vastu-aligned east entry, wide kitchen window over calm inner gardens, and zero shared bedroom walls.',
    },
    {
      title: 'Airy 2BHK with Teak Interiors off Labbipet Park',
      locality: 'Labbipet',
      price: 4150000,
      area: 1160,
      carpet: 940,
      furnishing: 'SEMI' as FurnishingType,
      coverIdx: 1,
      floor: 3,
      totalFloors: 5,
      ageYears: 3,
      description:
        'Quiet second-lane residence overlooking mature avenue trees in Labbipet. Generous dining bay, granite kitchen counter, and instant access to MG Road and Benz Circle.',
    },
    {
      title: 'Calm 2BHK Residence near Patamata Rythu Bazaar',
      locality: 'Patamata',
      price: 3450000,
      area: 1060,
      carpet: 860,
      furnishing: 'SEMI' as FurnishingType,
      coverIdx: 4,
      floor: 2,
      totalFloors: 5,
      ageYears: 5,
      description:
        'Practical, light-filled home on a peaceful Patamata street with excellent bus and auto connectivity. Full power backup, lift, and solar water heating included.',
    },
    {
      title: 'Modern 2BHK Overlooking MG Road Canopy',
      locality: 'MG Road',
      price: 4480000,
      area: 1210,
      carpet: 980,
      furnishing: 'FURNISHED' as FurnishingType,
      coverIdx: 3,
      floor: 6,
      totalFloors: 8,
      ageYears: 2,
      description:
        'Elevated sixth-floor apartment catching constant evening breezes off the Krishna delta plain. Delivered with bespoke walnut wardrobes and brushed brass kitchen hardware.',
    },
    {
      title: 'Bright 2BHK Starter Residence, Gunadala Slope',
      locality: 'Gunadala',
      price: 3180000,
      area: 1020,
      carpet: 830,
      furnishing: 'UNFURNISHED' as FurnishingType,
      coverIdx: 5,
      floor: 4,
      totalFloors: 6,
      ageYears: 2,
      description:
        'Open hillside sightlines from an unblocked north-east balcony. Quiet community near Eluru Road hospitals and schools, priced sensibly for first-time buyers.',
    },
    {
      title: 'Quiet 2BHK in Currency Nagar Inner Lane',
      locality: 'Currency Nagar',
      price: 3880000,
      area: 1135,
      carpet: 920,
      furnishing: 'SEMI' as FurnishingType,
      coverIdx: 0,
      floor: 3,
      totalFloors: 5,
      ageYears: 4,
      description:
        'Tucked inside Currency Nagar with wide internal roads and ample guest parking. Bright study alcove off the living room ideal for hybrid work.',
    },
    {
      title: 'Terrace-Access 2BHK at Ramavarappadu Junction',
      locality: 'Ramavarappadu',
      price: 3320000,
      area: 1095,
      carpet: 895,
      furnishing: 'SEMI' as FurnishingType,
      coverIdx: 4,
      floor: 5,
      totalFloors: 5,
      ageYears: 1,
      description:
        'Top-floor sunlit apartment with breezy shared roof garden and twenty-minute reach to Vijayawada Airport. Rainwater harvesting and EV charging ready.',
    },
    {
      title: 'Refined 2BHK Apartment in Kanuru Enclave',
      locality: 'Kanuru',
      price: 3650000,
      area: 1140,
      carpet: 935,
      furnishing: 'FURNISHED' as FurnishingType,
      coverIdx: 1,
      floor: 2,
      totalFloors: 6,
      ageYears: 3,
      description:
        'Warm neutral interiors, wide bedroom windows, and close proximity to leading engineering campuses and Poranki civic amenities.',
    },
    {
      title: 'River-Breeze 2BHK Apartment, Bhavanipuram',
      locality: 'Bhavanipuram',
      price: 2980000,
      area: 990,
      carpet: 805,
      furnishing: 'UNFURNISHED' as FurnishingType,
      coverIdx: 5,
      floor: 3,
      totalFloors: 4,
      ageYears: 6,
      description:
        'Comfortable, well-maintained two-bedroom unit catching cool westerly breezes off the Krishna riverbank. Low monthly maintenance and clear title deed.',
    },
  ];

  curatedBenzAndCore.forEach((item, idx) => {
    const loc = VIJAYAWADA_LOCALITIES.find((l) => l.name === item.locality) || VIJAYAWADA_LOCALITIES[0];
    const agent = agents[idx % agents.length];
    const owner = owners[0] || agents[idx % agents.length];
    const id = `prop-${String(idx + 1).padStart(3, '0')}`;
    const slug = `${slugify(item.title)}-${idx + 1}`;
    const images = [0, 1, 2, 3, 4, 5].map((offset) => {
      const g = GALLERY_IMAGES[(item.coverIdx + offset) % GALLERY_IMAGES.length];
      return {
        id: `${id}-img-${offset + 1}`,
        propertyId: id,
        url: g.url,
        alt: `${item.title} — ${g.alt}`,
        sortOrder: offset,
        isCover: offset === 0,
        width: g.width,
        height: g.height,
      };
    });

    const amenities = [
      'Covered Parking',
      'Lift Access',
      'Power Backup',
      '24/7 Security',
      'Vastu Compliant',
      'Cross Ventilation',
      AMENITY_POOL[(idx + 4) % AMENITY_POOL.length],
      AMENITY_POOL[(idx + 7) % AMENITY_POOL.length],
    ];

    properties.push({
      id,
      ownerId: owner.id,
      agentId: agent.id,
      title: item.title,
      slug,
      description: item.description,
      listingType: 'SALE',
      propertyType: 'APARTMENT',
      bhk: 2,
      bathrooms: 2,
      balconies: idx % 2 === 0 ? 2 : 1,
      superAreaSqft: item.area,
      carpetAreaSqft: item.carpet,
      floor: item.floor,
      totalFloors: item.totalFloors,
      ageYears: item.ageYears,
      furnishing: item.furnishing,
      price: item.price,
      deposit: 0,
      maintenancePm: 2200 + (idx % 4) * 400,
      negotiable: idx % 2 === 0,
      availabilityDate: new Date(now + (idx % 30) * 86400000).toISOString().slice(0, 10),
      status: 'ACTIVE',
      addressLine: `Plot ${14 + idx * 3}, ${idx % 2 === 0 ? '2nd Cross Lane' : 'Avenue Road'}, ${loc.name}`,
      locality: loc.name,
      city: 'Vijayawada',
      state: 'Andhra Pradesh',
      pincode: loc.pincode,
      lat: Number((loc.lat + (rng() - 0.5) * 0.008).toFixed(5)),
      lng: Number((loc.lng + (rng() - 0.5) * 0.008).toFixed(5)),
      amenities: Array.from(new Set(amenities)),
      reraApproved: true,
      verifiedVisitAt: idx < 4 ? daysAgo(6 + idx * 4) : null,
      viewsCount: 142 + Math.floor(rng() * 380),
      createdAt: daysAgo(35 - idx * 2),
      updatedAt: daysAgo(12 - (idx % 10)),
      images,
    });
  });

  // Remaining 48 deterministic properties across all 14 localities (SALE villas, 3BHKs, plots, commercial, PG, RENT apartments)
  const descriptors = [
    'Sunlit',
    'Corner',
    'Garden-facing',
    'Quiet',
    'Breezy',
    'Architect-designed',
    'Courtyard',
    'High-floor',
    'Spacious',
    'Restored',
  ];

  const typesPool: PropertyType[] = ['APARTMENT', 'APARTMENT', 'VILLA', 'APARTMENT', 'PLOT', 'COMMERCIAL', 'PG'];
  const furnishingPool: FurnishingType[] = ['UNFURNISHED', 'SEMI', 'FURNISHED'];
  const statusPool: PropertyStatus[] = [
    'ACTIVE',
    'ACTIVE',
    'ACTIVE',
    'ACTIVE',
    'ACTIVE',
    'ACTIVE',
    'ACTIVE',
    'ACTIVE',
    'PENDING_REVIEW',
    'PAUSED',
    'SOLD',
  ];

  for (let i = 12; i < 60; i++) {
    const loc = VIJAYAWADA_LOCALITIES[i % VIJAYAWADA_LOCALITIES.length];
    const pType = typesPool[i % typesPool.length];
    const listingType: ListingType = pType === 'PG' ? 'RENT' : i % 3 === 0 ? 'RENT' : 'SALE';
    const bhk = pType === 'PLOT' || pType === 'COMMERCIAL' ? 0 : pType === 'PG' ? 1 : pType === 'VILLA' ? 3 + (i % 2) : 1 + (i % 4);
    const superArea =
      pType === 'VILLA'
        ? 2200 + Math.floor(rng() * 1400)
        : pType === 'PLOT'
        ? 1800 + Math.floor(rng() * 1800)
        : pType === 'COMMERCIAL'
        ? 1400 + Math.floor(rng() * 2000)
        : pType === 'PG'
        ? 280 + Math.floor(rng() * 160)
        : 680 + bhk * 380 + Math.floor(rng() * 260);
    const carpetArea = Math.floor(superArea * (pType === 'PLOT' ? 1 : 0.82));

    let price = 0;
    let deposit = 0;
    let maintenancePm = 0;
    if (listingType === 'SALE') {
      if (pType === 'VILLA') price = (8800000 + Math.floor(rng() * 52) * 100000);
      else if (pType === 'PLOT') price = (4600000 + Math.floor(rng() * 48) * 100000);
      else if (pType === 'COMMERCIAL') price = (6200000 + Math.floor(rng() * 70) * 100000);
      else if (bhk === 1) price = 2800000 + Math.floor(rng() * 9) * 100000;
      else if (bhk === 2) price = 3500000 + Math.floor(rng() * 22) * 100000;
      else price = 5800000 + Math.floor(rng() * 55) * 100000;
      maintenancePm = pType === 'PLOT' ? 0 : 1800 + Math.floor(rng() * 32) * 100;
    } else {
      if (pType === 'PG') price = 8000 + Math.floor(rng() * 6) * 500;
      else if (pType === 'VILLA') price = 28000 + Math.floor(rng() * 10) * 1000;
      else if (pType === 'COMMERCIAL') price = 26000 + Math.floor(rng() * 12) * 1000;
      else if (bhk === 1) price = 9500 + Math.floor(rng() * 6) * 500;
      else if (bhk === 2) price = 14500 + Math.floor(rng() * 9) * 1000;
      else price = 22000 + Math.floor(rng() * 14) * 1000;
      deposit = price * 3;
      maintenancePm = 1200 + Math.floor(rng() * 16) * 100;
    }

    const adj = descriptors[i % descriptors.length];
    const typeLabel =
      pType === 'APARTMENT'
        ? `${bhk}BHK Apartment`
        : pType === 'VILLA'
        ? `${bhk}BHK Courtyard Villa`
        : pType === 'PLOT'
        ? 'East-Facing Residential Plot'
        : pType === 'COMMERCIAL'
        ? 'Ground-Floor Office Suite'
        : 'Private Studio PG';
    const title = `${adj} ${typeLabel} in ${loc.name}`;
    const id = `prop-${String(i + 1).padStart(3, '0')}`;
    const slug = `${slugify(title)}-${i + 1}`;
    const coverIdx = pType === 'VILLA' || pType === 'PLOT' ? 2 : i % GALLERY_IMAGES.length;

    const imgCount = 5 + (i % 2);
    const images = Array.from({ length: imgCount }).map((_, offset) => {
      const g = GALLERY_IMAGES[(coverIdx + offset) % GALLERY_IMAGES.length];
      return {
        id: `${id}-img-${offset + 1}`,
        propertyId: id,
        url: g.url,
        alt: `${title} — ${g.alt}`,
        sortOrder: offset,
        isCover: offset === 0,
        width: g.width,
        height: g.height,
      };
    });

    const chosenAmenities = AMENITY_POOL.filter((_, idx) => (idx + i) % 3 === 0 || idx === 0 || idx === 2).slice(0, 7);
    const agent = agents[i % agents.length];
    const owner = i % 5 === 0 ? owners[0] : agents[i % agents.length];
    const status = i < 52 ? 'ACTIVE' : statusPool[i % statusPool.length];

    properties.push({
      id,
      ownerId: owner.id,
      agentId: agent.id,
      title,
      slug,
      description: `${loc.tagline}. Spanning ${superArea.toLocaleString('en-IN')} sq.ft. in ${loc.name}, this ${pType.toLowerCase()} combines calm architectural proportions, strong natural daylight, and immediate access to everyday essentials across Vijayawada.`,
      listingType,
      propertyType: pType,
      bhk,
      bathrooms: pType === 'PLOT' ? 0 : Math.max(1, bhk),
      balconies: pType === 'PLOT' || pType === 'COMMERCIAL' ? 0 : 1 + (i % 3),
      superAreaSqft: superArea,
      carpetAreaSqft: carpetArea,
      floor: pType === 'VILLA' || pType === 'PLOT' ? 0 : 1 + (i % 8),
      totalFloors: pType === 'VILLA' ? 2 : pType === 'PLOT' ? 0 : 5 + (i % 6),
      ageYears: Math.floor(rng() * 11),
      furnishing: pType === 'PLOT' ? 'UNFURNISHED' : furnishingPool[i % furnishingPool.length],
      price,
      deposit,
      maintenancePm,
      negotiable: rng() > 0.35,
      availabilityDate: new Date(now + (i % 45) * 86400000).toISOString().slice(0, 10),
      status,
      addressLine: `No. ${10 + i}, ${loc.name} Main Pocket`,
      locality: loc.name,
      city: 'Vijayawada',
      state: 'Andhra Pradesh',
      pincode: loc.pincode,
      lat: Number((loc.lat + (rng() - 0.5) * 0.012).toFixed(5)),
      lng: Number((loc.lng + (rng() - 0.5) * 0.012).toFixed(5)),
      amenities: chosenAmenities,
      reraApproved: i % 4 !== 3,
      verifiedVisitAt: i % 7 === 0 && status === 'ACTIVE' ? daysAgo(12 + (i % 20)) : null,
      viewsCount: 48 + Math.floor(rng() * 410),
      createdAt: daysAgo(58 - (i % 45)),
      updatedAt: daysAgo(15 - (i % 12)),
      images,
    });
  }

  // Seed initial enquiries
  const enquiries: Enquiry[] = [
    {
      id: 'enq-1',
      propertyId: properties[0].id,
      propertyTitle: properties[0].title,
      propertySlug: properties[0].slug,
      customerId: customers[2].id,
      customerName: customers[2].fullName,
      customerEmail: customers[2].email,
      customerPhone: customers[2].phone,
      agentId: properties[0].agentId,
      agentName: agents.find((a) => a.id === properties[0].agentId)?.fullName || 'Agent',
      message: 'Interested in the east-facing balcony layout and covered parking width for an SUV.',
      budget: 4200000,
      status: 'CONTACTED',
      createdAt: daysAgo(3),
    },
    {
      id: 'enq-2',
      propertyId: properties[1].id,
      propertyTitle: properties[1].title,
      propertySlug: properties[1].slug,
      customerId: customers[3].id,
      customerName: customers[3].fullName,
      customerEmail: customers[3].email,
      customerPhone: customers[3].phone,
      agentId: properties[1].agentId,
      agentName: agents.find((a) => a.id === properties[1].agentId)?.fullName || 'Agent',
      message: 'Could you share the floor plan and monthly association fee breakdown?',
      budget: 3900000,
      status: 'ASSIGNED',
      createdAt: daysAgo(2),
    },
    {
      id: 'enq-3',
      propertyId: properties[14].id,
      propertyTitle: properties[14].title,
      propertySlug: properties[14].slug,
      customerId: customers[4].id,
      customerName: customers[4].fullName,
      customerEmail: customers[4].email,
      customerPhone: customers[4].phone,
      agentId: properties[14].agentId,
      agentName: agents.find((a) => a.id === properties[14].agentId)?.fullName || 'Agent',
      message: 'Looking to relocate next month. Is immediate possession available?',
      budget: properties[14].price,
      status: 'NEW',
      createdAt: daysAgo(1),
    },
  ];

  // Seed initial visits (upcoming slots)
  const tomorrow = new Date(now + 86400000);
  tomorrow.setUTCHours(4, 30, 0, 0); // 10:00 IST
  const tomorrowEnd = new Date(tomorrow.getTime() + 3600000);

  const dayAfter = new Date(now + 2 * 86400000);
  dayAfter.setUTCHours(10, 30, 0, 0); // 16:00 IST
  const dayAfterEnd = new Date(dayAfter.getTime() + 3600000);

  const visits: Visit[] = [
    {
      id: 'vis-1',
      propertyId: properties[0].id,
      propertyTitle: properties[0].title,
      propertySlug: properties[0].slug,
      propertyLocality: properties[0].locality,
      customerId: customers[2].id,
      customerName: customers[2].fullName,
      agentId: properties[0].agentId,
      agentName: agents.find((a) => a.id === properties[0].agentId)?.fullName || 'Agent',
      slotStart: tomorrow.toISOString(),
      slotEnd: tomorrowEnd.toISOString(),
      mode: 'IN_PERSON',
      status: 'CONFIRMED',
      notes: 'Visiting with parents to see morning light.',
      cancelReason: null,
      createdAt: daysAgo(2),
    },
    {
      id: 'vis-2',
      propertyId: properties[1].id,
      propertyTitle: properties[1].title,
      propertySlug: properties[1].slug,
      propertyLocality: properties[1].locality,
      customerId: customers[3].id,
      customerName: customers[3].fullName,
      agentId: properties[1].agentId,
      agentName: agents.find((a) => a.id === properties[1].agentId)?.fullName || 'Agent',
      slotStart: dayAfter.toISOString(),
      slotEnd: dayAfterEnd.toISOString(),
      mode: 'VIDEO',
      status: 'REQUESTED',
      notes: 'Walkthrough of kitchen storage and terrace view.',
      cancelReason: null,
      createdAt: daysAgo(1),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      userId: properties[0].agentId,
      channel: 'INAPP',
      template: 'visit.confirmed',
      title: 'Site visit confirmed',
      body: `${customers[2].fullName} is confirmed for ${properties[0].title}.`,
      payload: { visitId: 'vis-1', propertyId: properties[0].id },
      readAt: null,
      sentAt: daysAgo(2),
      status: 'SENT',
    },
    {
      id: 'notif-2',
      userId: properties[1].agentId,
      channel: 'INAPP',
      template: 'visit.requested',
      title: 'New visit request',
      body: `${customers[3].fullName} requested a video walkthrough for ${properties[1].title}.`,
      payload: { visitId: 'vis-2', propertyId: properties[1].id },
      readAt: null,
      sentAt: daysAgo(1),
      status: 'SENT',
    },
  ];

  const events: DomainEvent[] = [
    {
      eventId: 'evt-seed-1',
      eventType: 'visit.confirmed',
      occurredAt: daysAgo(2),
      version: '1.0',
      payload: { visitId: 'vis-1', propertyId: properties[0].id, locality: 'Benz Circle' },
    },
    {
      eventId: 'evt-seed-2',
      eventType: 'enquiry.assigned',
      occurredAt: daysAgo(2),
      version: '1.0',
      payload: { enquiryId: 'enq-2', agentId: properties[1].agentId },
    },
    {
      eventId: 'evt-seed-3',
      eventType: 'property.created',
      occurredAt: daysAgo(5),
      version: '1.0',
      payload: { propertyId: properties[0].id, title: properties[0].title },
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'aud-1',
      actorId: users[0].id,
      actorName: users[0].fullName,
      action: 'PROPERTY_VERIFIED',
      entityType: 'PROPERTY',
      entityId: properties[0].id,
      summary: 'Verified RERA documentation and published Benz Circle 2BHK listing.',
      createdAt: daysAgo(10),
    },
    {
      id: 'aud-2',
      actorId: properties[0].agentId,
      actorName: agents[0].fullName,
      action: 'VISIT_CONFIRMED',
      entityType: 'VISIT',
      entityId: 'vis-1',
      summary: 'Confirmed in-person tour for Kavya/Sneha family visit.',
      createdAt: daysAgo(2),
    },
  ];

  const favourites = new Map<string, Set<string>>();
  favourites.set(customers[0].id, new Set([properties[0].id, properties[2].id]));

  const savedSearches: SavedSearch[] = [
    {
      id: 'ss-1',
      userId: customers[0].id,
      label: '2BHK Apartments under ₹45L · Benz Circle',
      queryParams: {
        city: 'Vijayawada',
        listingType: 'SALE',
        propertyType: 'APARTMENT',
        bhk: '2',
        maxPrice: '4500000',
        locality: 'Benz Circle',
      },
      createdAt: daysAgo(4),
    },
  ];

  // A1: Seed 34 comparable sales per locality so price fairness engine has real p25/p50/p75 medians
  const comps: CompRecord[] = [];
  properties.forEach((p) => {
    if (['ACTIVE', 'SOLD', 'RENTED'].includes(p.status) && p.superAreaSqft > 0 && p.price > 0) {
      comps.push({
        propertyId: p.id,
        city: p.city,
        locality: p.locality,
        propertyType: p.propertyType,
        bhk: p.bhk,
        listingType: p.listingType,
        superAreaSqft: p.superAreaSqft,
        pricePaise: p.price * 100,
        psfPaise: Math.round((p.price * 100) / p.superAreaSqft),
        updatedAt: p.updatedAt,
        status: p.status === 'SOLD' ? 'SOLD' : p.status === 'RENTED' ? 'RENTED' : 'ACTIVE',
      });
    }
  });

  const basePsfByLocality: Record<string, number> = {
    'Benz Circle': 3920,
    'MG Road': 4050,
    Labbipet: 3820,
    Patamata: 3480,
    Gunadala: 3250,
    Poranki: 3150,
    'Currency Nagar': 3600,
    Bhavanipuram: 3100,
    'Ajit Singh Nagar': 2950,
    Ramavarappadu: 3200,
    Gollapudi: 2880,
    Kanuru: 3320,
    Tadigapada: 2960,
    Nunna: 2650,
  };

  VIJAYAWADA_LOCALITIES.forEach((loc, lIdx) => {
    const basePsf = basePsfByLocality[loc.name] || 3400;
    for (let c = 0; c < 34; c++) {
      const bhkVal = c < 20 ? 2 : c < 30 ? 3 : 1;
      const superArea = bhkVal === 1 ? 720 + Math.floor(rng() * 140) : bhkVal === 2 ? 1100 + Math.floor(rng() * 180) : 1620 + Math.floor(rng() * 240);
      const variance = (rng() - 0.48) * 0.28; // realistic market spread
      const psf = Math.round(basePsf * (1 + variance));
      const price = psf * superArea;
      comps.push({
        propertyId: `comp-${lIdx}-${c}`,
        city: 'Vijayawada',
        locality: loc.name,
        propertyType: 'APARTMENT',
        bhk: bhkVal,
        listingType: 'SALE',
        superAreaSqft: superArea,
        pricePaise: price * 100,
        psfPaise: Math.round((price * 100) / superArea),
        updatedAt: daysAgo(5 + Math.floor(rng() * 145)),
        status: c % 4 === 0 ? 'SOLD' : 'ACTIVE',
      });
    }
    // Add 14 villa comps in key localities
    if (lIdx < 8) {
      for (let v = 0; v < 14; v++) {
        const superArea = 2400 + Math.floor(rng() * 800);
        const psf = Math.round((basePsf + 750) * (1 + (rng() - 0.5) * 0.22));
        const price = psf * superArea;
        comps.push({
          propertyId: `comp-villa-${lIdx}-${v}`,
          city: 'Vijayawada',
          locality: loc.name,
          propertyType: 'VILLA',
          bhk: v % 2 === 0 ? 3 : 4,
          listingType: 'SALE',
          superAreaSqft: superArea,
          pricePaise: price * 100,
          psfPaise: Math.round((price * 100) / superArea),
          updatedAt: daysAgo(10 + Math.floor(rng() * 130)),
          status: 'ACTIVE',
        });
      }
    }
  });

  // A2: Seed 90-day enquiry, visit & rating history per agent and compute score snapshots
  const agentEnquiries: AgentEnquiryRecord[] = [];
  const agentVisits: AgentVisitRecord[] = [];
  const agentRatings: AgentRatingRecord[] = [];
  const agentScoreSnapshots = new Map<string, AgentScoreSnapshot>();

  agents.forEach((ag, aIdx) => {
    const enqCount = 14 + (aIdx % 4) * 5;
    const avgRespMin = aIdx < 4 ? 26 + aIdx * 6 : aIdx < 8 ? 55 + (aIdx - 4) * 14 : 115 + (aIdx - 8) * 18;
    for (let e = 0; e < enqCount; e++) {
      const createdAt = new Date(now - (4 + Math.floor(rng() * 80)) * 86400000);
      const firstResp = new Date(createdAt.getTime() + (avgRespMin + (rng() - 0.5) * 20) * 60000);
      agentEnquiries.push({
        enquiryId: `hist-enq-${aIdx}-${e}`,
        agentId: ag.id,
        createdAt: createdAt.toISOString(),
        firstResponseAt: firstResp.toISOString(),
      });
    }

    const visitTotal = 10 + (aIdx % 5) * 3;
    for (let v = 0; v < visitTotal; v++) {
      const isNoShow = aIdx >= 8 ? v % 5 === 0 : v === 0 && aIdx % 3 === 1;
      agentVisits.push({
        visitId: `hist-vis-${aIdx}-${v}`,
        agentId: ag.id,
        status: isNoShow ? 'NO_SHOW' : 'COMPLETED',
        slotStart: new Date(now - (5 + Math.floor(rng() * 75)) * 86400000).toISOString(),
      });
    }

    const ratingCount = 10 + (aIdx % 12);
    for (let r = 0; r < ratingCount; r++) {
      const baseRating = aIdx < 4 ? 5 : aIdx < 9 ? 4 : 3;
      const val = Math.min(5, Math.max(1, baseRating + (rng() > 0.65 ? (aIdx < 9 ? 1 : 0) : 0) - (rng() > 0.85 ? 1 : 0)));
      agentRatings.push({
        id: `hist-rat-${aIdx}-${r}`,
        agentId: ag.id,
        rating: val,
        createdAt: new Date(now - (3 + Math.floor(rng() * 75)) * 86400000).toISOString(),
      });
    }

    const closes = aIdx < 4 ? Math.ceil(enqCount * 0.16) : aIdx < 8 ? Math.ceil(enqCount * 0.1) : 1;
    agentScoreSnapshots.set(ag.id, computeAgentScore(ag.id, agentEnquiries, agentVisits, agentRatings, closes));
  });

  const visitCheckins = new Map<string, VisitCheckinRecord>();
  const propertyEvents = properties.slice(0, 8).map((p, idx) => ({
    id: `pevt-${idx + 1}`,
    propertyId: p.id,
    kind: p.verifiedVisitAt ? 'VERIFIED_VISIT' : 'LISTED',
    actorId: p.agentId,
    at: p.verifiedVisitAt || p.createdAt,
    meta: { locality: p.locality },
  }));

  return {
    users,
    properties,
    enquiries,
    visits,
    notifications,
    favourites,
    savedSearches,
    events,
    auditLogs,
    comps,
    agentEnquiries,
    agentVisits,
    agentRatings,
    agentScoreSnapshots,
    visitCheckins,
    propertyEvents,
  };
}
