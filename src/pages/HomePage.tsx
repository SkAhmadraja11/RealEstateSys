import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AgentScoreBadge } from '../components/AgentScoreBadge';
import { PropertyCard } from '../components/PropertyCard';
import { useRouter } from '../context/RouterContext';
import { apiFetch } from '../lib/api';
import { formatINR, getInitials } from '../lib/format';
import type { LocalitySummary, Property, PublicUser } from '../types/domain';

interface AgentCardItem extends PublicUser {
  activeListings: number;
  localities: string[];
}

const TESTIMONIALS = [
  {
    quote:
      'We filtered specifically for 2BHK homes near Benz Circle under ₹45L, visited two apartments on Saturday morning, and had the enquiry history and papers ready before signing.',
    name: 'Swathi Naidu',
    detail: 'Bought a 2BHK in Benz Circle · February 2026',
  },
  {
    quote:
      'Masking our contact number until a buyer actually submits a visit request cut out spam calls completely. Every visit on our calendar arrived with clear intent and budget.',
    name: 'Arjun Deshmukh',
    detail: 'Homeowner, Labbipet · January 2026',
  },
  {
    quote:
      'Having real morning and afternoon slot availability synced to my dashboard eliminated endless WhatsApp scheduling across twelve active listings.',
    name: 'Ananya Reddy',
    detail: 'Principal Advisor, Atelier Homes VJA · RERA Registered',
  },
];

export function HomePage() {
  const { navigate } = useRouter();
  const [featured, setFeatured] = useState<Property[]>([]);
  const [localities, setLocalities] = useState<LocalitySummary[]>([]);
  const [agents, setAgents] = useState<AgentCardItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [listingType, setListingType] = useState<'SALE' | 'RENT'>('SALE');
  const [query, setQuery] = useState('Vijayawada');
  const [propertyType, setPropertyType] = useState('APARTMENT');
  const [bhk, setBhk] = useState('2');
  const [maxPrice, setMaxPrice] = useState('4500000');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ properties: Property[] }>('/api/v1/properties/featured'),
      apiFetch<{ localities: LocalitySummary[] }>('/api/v1/properties/localities'),
      apiFetch<{ agents: AgentCardItem[] }>('/api/v1/agents'),
    ])
      .then(([featRes, locRes, agentRes]) => {
        if (!active) return;
        setFeatured(featRes.properties);
        setLocalities(locRes.localities.slice(0, 6));
        setAgents(agentRes.agents.slice(0, 4));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('city', query.trim());
    params.set('listingType', listingType);
    if (propertyType) params.set('propertyType', propertyType);
    if (bhk) params.set('bhk', bhk);
    if (maxPrice) params.set('maxPrice', maxPrice);
    navigate(`/search?${params.toString()}`);
  };

  return (
    <div className="bg-[#F7F5F1] dark:bg-[#0E1116]">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-[#E4E0D9] dark:border-[#242933]">
        <div className="relative min-h-[540px] w-full lg:min-h-[600px]">
          <img
            src="/src/assets/images/hero_residence_1798563650344.jpg"
            alt="Sunlit modern residence living room in Vijayawada with teak louver screens and terrace greenery"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E1116]/85 via-[#0E1116]/45 to-[#0E1116]/25" />

          <div className="relative mx-auto flex min-h-[540px] max-w-[1240px] flex-col justify-end px-4 pb-12 pt-20 sm:px-6 lg:min-h-[600px] lg:px-8 lg:pb-16">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl"
            >
              <p className="text-xs font-medium tracking-[0.14em] text-[#F7F5F1]/85 uppercase">
                Vijayawada · Curated Residential Directory
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#F7F5F1] sm:text-5xl lg:text-[56px]">
                Quiet homes built for unhurried city living
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#F7F5F1]/85 sm:text-lg">
                Verified apartments, courtyard villas, and plots across Benz Circle, MG Road, and Labbipet — with live visit scheduling.
              </p>
            </motion.div>

            {/* Search Panel */}
            <motion.form
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleSearch}
              className="mt-8 rounded-[24px] border border-[#E4E0D9]/80 bg-[#F7F5F1] p-4 shadow-xl dark:border-[#2C3340] dark:bg-[#151921]"
            >
              <div className="mb-3 flex items-center gap-1.5 border-b border-[#E4E0D9] pb-3 dark:border-[#242933]">
                {(['SALE', 'RENT'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setListingType(type);
                      setMaxPrice(type === 'SALE' ? '4500000' : '30000');
                    }}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                      listingType === type
                        ? 'bg-[#0E1116] text-[#F7F5F1] dark:bg-[#F7F5F1] dark:text-[#0E1116]'
                        : 'text-[#6E6A60] hover:text-[#0E1116] dark:text-[#A39D91] dark:hover:text-[#F7F5F1]'
                    }`}
                  >
                    {type === 'SALE' ? 'Buy' : 'Rent'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
                <label className="flex flex-col lg:col-span-3">
                  <span className="text-[11px] font-medium text-[#6E6A60] dark:text-[#A39D91]">City or locality</span>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Vijayawada"
                    className="mt-1 h-10 rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  />
                </label>

                <label className="flex flex-col lg:col-span-3">
                  <span className="text-[11px] font-medium text-[#6E6A60] dark:text-[#A39D91]">Property type</span>
                  <select
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value)}
                    className="mt-1 h-10 rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  >
                    <option value="">All types</option>
                    <option value="APARTMENT">Apartment</option>
                    <option value="VILLA">Villa</option>
                    <option value="PLOT">Plot</option>
                    <option value="COMMERCIAL">Commercial</option>
                    <option value="PG">Studio PG</option>
                  </select>
                </label>

                <label className="flex flex-col lg:col-span-2">
                  <span className="text-[11px] font-medium text-[#6E6A60] dark:text-[#A39D91]">Bedrooms</span>
                  <select
                    value={bhk}
                    onChange={(e) => setBhk(e.target.value)}
                    className="mt-1 h-10 rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  >
                    <option value="">Any BHK</option>
                    <option value="1">1 BHK</option>
                    <option value="2">2 BHK</option>
                    <option value="3">3 BHK</option>
                    <option value="4">4+ BHK</option>
                  </select>
                </label>

                <label className="flex flex-col lg:col-span-2">
                  <span className="text-[11px] font-medium text-[#6E6A60] dark:text-[#A39D91]">Max budget</span>
                  <select
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="mt-1 h-10 rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm tabular-nums text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  >
                    {listingType === 'SALE' ? (
                      <>
                        <option value="">Any budget</option>
                        <option value="3500000">Up to ₹35 L</option>
                        <option value="4500000">Up to ₹45 L</option>
                        <option value="7500000">Up to ₹75 L</option>
                        <option value="10000000">Up to ₹1 Cr</option>
                        <option value="15000000">Up to ₹1.5 Cr</option>
                      </>
                    ) : (
                      <>
                        <option value="">Any rent</option>
                        <option value="15000">Up to ₹15k/mo</option>
                        <option value="25000">Up to ₹25k/mo</option>
                        <option value="40000">Up to ₹40k/mo</option>
                      </>
                    )}
                  </select>
                </label>

                <div className="flex items-end lg:col-span-2">
                  <button
                    type="submit"
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#C4622D] px-4 text-sm font-medium text-[#F7F5F1] transition-colors hover:bg-[#A85022] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4622D]"
                  >
                    <Search className="h-4 w-4" />
                    <span>Search</span>
                  </button>
                </div>
              </div>
            </motion.form>
          </div>
        </div>
      </section>

      {/* Featured Residences */}
      <section className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Handpicked this week</p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#0E1116] sm:text-4xl dark:text-[#F7F5F1]">
              Featured residences
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/search?city=Vijayawada&listingType=SALE')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#C4622D] transition-colors hover:text-[#0E1116] dark:hover:text-[#F7F5F1]"
          >
            <span>Explore all homes</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-9 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-[4/4.2] animate-pulse rounded-[24px] border border-[#E4E0D9] bg-[#ECE7DE] dark:border-[#242933] dark:bg-[#1A1F28]"
                />
              ))
            : featured.map((prop) => <PropertyCard key={prop.id} property={prop} />)}
        </div>
      </section>

      {/* Localities Grid */}
      <section className="border-y border-[#E4E0D9] bg-[#F1EDE6] py-16 dark:border-[#242933] dark:bg-[#12161D] lg:py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Neighbourhood guide</p>
              <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#0E1116] sm:text-4xl dark:text-[#F7F5F1]">
                Explore by locality
              </h2>
            </div>
            <p className="max-w-sm text-sm text-[#6E6A60] dark:text-[#A39D91]">
              Every listing is pinned within its exact Vijayawada pocket with realistic local asking prices.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {localities.map((loc) => (
              <button
                key={loc.locality}
                type="button"
                onClick={() => navigate(`/search?city=Vijayawada&locality=${encodeURIComponent(loc.locality)}`)}
                className="group flex flex-col overflow-hidden rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#C4622D] dark:border-[#242933] dark:bg-[#151921]"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#E5DFD5] dark:bg-[#1E232D]">
                  <img
                    src={loc.coverImage}
                    alt={`${loc.locality}, Vijayawada`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-display text-xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                      {loc.locality}
                    </h3>
                    <span className="tabular-nums text-xs text-[#6E6A60] dark:text-[#A39D91]">
                      {loc.count} active
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-[#6E6A60] dark:text-[#A39D91]">{loc.tagline}</p>
                  {loc.avgPriceSale > 0 && (
                    <p className="mt-3 tabular-nums text-xs font-medium text-[#C4622D]">
                      Avg. sale {formatINR(loc.avgPriceSale, 'SALE')}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Agent Spotlight & Trust */}
      <section className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4">
            <p className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Verified advisory</p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#0E1116] dark:text-[#F7F5F1]">
              People who know every lane
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#6E6A60] dark:text-[#A39D91]">
              Every advisor on PeacEstate holds active KYC verification and AP-RERA registration. Schedule an in-person or video tour directly from their live calendar.
            </p>
            <div className="mt-6 space-y-3 text-sm text-[#0E1116] dark:text-[#F7F5F1]">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6F7F6B]" />
                <span>Double-booking prevented atomically</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6F7F6B]" />
                <span>Phone & email masked until enquiry</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6F7F6B]" />
                <span>Instant agent alerts & confirmation trail</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/agents')}
              className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-[#C4622D] hover:text-[#0E1116] dark:hover:text-[#F7F5F1]"
            >
              <span>Meet all advisors</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-8">
            {agents.map((agent) => (
              <button
                key={agent.id}
                type="button"
                onClick={() => navigate(`/agent/${agent.id}`)}
                className="flex flex-col rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-6 text-left transition-colors hover:border-[#C4622D] dark:border-[#242933] dark:bg-[#151921]"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ECE7DE] font-display text-lg font-medium text-[#0E1116] dark:bg-[#232936] dark:text-[#F7F5F1]">
                    {getInitials(agent.fullName)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-display text-lg font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                        {agent.fullName}
                      </h3>
                      <AgentScoreBadge snapshot={agent.scoreSnapshot} />
                    </div>
                    <p className="truncate text-xs text-[#6E6A60] dark:text-[#A39D91]">
                      {agent.agencyName} · {agent.activeListings} active
                    </p>
                  </div>
                </div>
                <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-[#6E6A60] dark:text-[#A39D91]">
                  {agent.bio}
                </p>
                <p className="mt-4 font-mono text-[11px] text-[#5A6C56] dark:text-[#9AB095]">
                  {agent.reraId}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-[#E4E0D9] bg-[#FFFEFC] py-16 dark:border-[#242933] dark:bg-[#12161D] lg:py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Homeowner & buyer notes</p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#0E1116] dark:text-[#F7F5F1]">
              Built for trust, not noise
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <figure key={item.name} className="flex flex-col justify-between border-t border-[#E4E0D9] pt-6 dark:border-[#242933]">
                <blockquote className="text-[15px] leading-relaxed text-[#0E1116] dark:text-[#E9E4DB]">
                  “{item.quote}”
                </blockquote>
                <figcaption className="mt-6">
                  <p className="text-sm font-medium text-[#0E1116] dark:text-[#F7F5F1]">{item.name}</p>
                  <p className="mt-0.5 text-xs text-[#6E6A60] dark:text-[#A39D91]">{item.detail}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
