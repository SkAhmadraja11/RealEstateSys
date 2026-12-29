import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Heart,
  Mail,
  MessageSquare,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AgentScoreBadge } from '../components/AgentScoreBadge';
import { CostCalculatorPanel } from '../components/CostCalculatorPanel';
import { PriceFairnessBand } from '../components/PriceFairnessBand';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyMap } from '../components/PropertyMap';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { apiFetch } from '../lib/api';
import {
  cn,
  formatDate,
  formatFurnishing,
  formatINR,
  formatPropertyType,
  getInitials,
} from '../lib/format';
import type { AgentSlot, PriceInsight, Property, VisitMode } from '../types/domain';

export function PropertyDetailPage({ slug }: { slug: string }) {
  const { navigate } = useRouter();
  const { user, favouriteIds, toggleFavourite, setReturnPath } = useAuth();

  const [property, setProperty] = useState<Property | null>(null);
  const [similar, setSimilar] = useState<Property[]>([]);
  const [priceInsight, setPriceInsight] = useState<PriceInsight | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Enquiry Modal
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryMsg, setEnquiryMsg] = useState('');
  const [enquiryBusy, setEnquiryBusy] = useState(false);
  const [enquiryFeedback, setEnquiryFeedback] = useState<string | null>(null);

  // Schedule Visit Modal
  const [visitOpen, setVisitOpen] = useState(false);
  const [slots, setSlots] = useState<AgentSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AgentSlot | null>(null);
  const [visitMode, setVisitMode] = useState<VisitMode>('IN_PERSON');
  const [visitNotes, setVisitNotes] = useState('');
  const [visitBusy, setVisitBusy] = useState(false);
  const [visitError, setVisitError] = useState<string | null>(null);
  const [visitSuccess, setVisitSuccess] = useState<string | null>(null);

  const loadProperty = () => {
    setLoading(true);
    setError(null);
    apiFetch<{ property: Property; similar: Property[] }>(`/api/v1/properties/${slug}`)
      .then((res) => {
        setProperty(res.property);
        setSimilar(res.similar);
        setActiveImageIdx(0);
        apiFetch<PriceInsight>(`/api/v1/properties/${res.property.id}/price-insight`)
          .then((ins) => setPriceInsight(ins))
          .catch(() => setPriceInsight(null));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Property not found.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProperty();
  }, [slug, user?.id]);

  // Inject RealEstateListing JSON-LD schema for SEO
  useEffect(() => {
    if (!property) return;
    const scriptId = 'peacestate-jsonld';
    const prev = document.getElementById(scriptId);
    if (prev) prev.remove();
    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: property.title,
      description: property.description,
      url: window.location.href,
      datePosted: property.createdAt,
      offers: {
        '@type': 'Offer',
        price: property.price,
        priceCurrency: 'INR',
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: property.addressLine,
        addressLocality: property.locality,
        addressRegion: property.state,
        postalCode: property.pincode,
        addressCountry: 'IN',
      },
    });
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [property]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (!property) return;
      if (e.key === 'ArrowRight') setActiveImageIdx((i) => (i + 1) % property.images.length);
      if (e.key === 'ArrowLeft') setActiveImageIdx((i) => (i - 1 + property.images.length) % property.images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, property]);

  const openVisitModal = () => {
    if (!user) {
      setReturnPath(`/property/${slug}`);
      navigate('/auth/login');
      return;
    }
    if (!property) return;
    setVisitError(null);
    setVisitSuccess(null);
    setVisitOpen(true);
    apiFetch<{ slots: AgentSlot[] }>(`/api/v1/agents/${property.agentId}/availability`)
      .then((res) => {
        setSlots(res.slots);
        const firstOpen = res.slots.find((s) => s.available) || null;
        setSelectedSlot(firstOpen);
      })
      .catch(() => setSlots([]));
  };

  const openEnquiryModal = () => {
    if (!user) {
      setReturnPath(`/property/${slug}`);
      navigate('/auth/login');
      return;
    }
    setEnquiryFeedback(null);
    setEnquiryOpen(true);
  };

  const submitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!property || !enquiryMsg.trim()) return;
    setEnquiryBusy(true);
    setEnquiryFeedback(null);
    try {
      await apiFetch('/api/v1/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: property.id,
          message: enquiryMsg.trim(),
          budget: property.price,
        }),
      });
      setEnquiryFeedback('Enquiry sent. Advisor contact details are now unlocked below.');
      setEnquiryMsg('');
      loadProperty();
    } catch (err) {
      setEnquiryFeedback(err instanceof Error ? err.message : 'Could not send enquiry.');
    } finally {
      setEnquiryBusy(false);
    }
  };

  const submitVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!property || !selectedSlot) return;
    setVisitBusy(true);
    setVisitError(null);
    try {
      await apiFetch('/api/v1/visits', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: property.id,
          slotStart: selectedSlot.slotStart,
          slotEnd: selectedSlot.slotEnd,
          mode: visitMode,
          notes: visitNotes.trim(),
        }),
      });
      setVisitSuccess('Visit requested. Your advisor has received an instant notification.');
      setVisitNotes('');
      loadProperty();
    } catch (err) {
      setVisitError(err instanceof Error ? err.message : 'Unable to book slot.');
    } finally {
      setVisitBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="aspect-[16/9] animate-pulse rounded-[24px] bg-[#ECE7DE] dark:bg-[#1A1F28]" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">Residence not found</h1>
        <p className="mt-2 text-sm text-[#6E6A60] dark:text-[#A39D91]">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/search?city=Vijayawada')}
          className="mt-6 rounded-full bg-[#C4622D] px-6 py-2.5 text-sm font-medium text-[#F7F5F1]"
        >
          Back to search
        </button>
      </div>
    );
  }

  const isSaved = favouriteIds.includes(property.id);
  const currentImg = property.images[activeImageIdx] || property.images[0];

  const keyFacts = [
    ['Configuration', property.bhk > 0 ? `${property.bhk} BHK` : formatPropertyType(property.propertyType)],
    ['Super Area', `${property.superAreaSqft.toLocaleString('en-IN')} sq.ft.`],
    ['Carpet Area', `${property.carpetAreaSqft.toLocaleString('en-IN')} sq.ft.`],
    ['Bathrooms', property.bathrooms > 0 ? String(property.bathrooms) : '—'],
    ['Balconies', property.balconies > 0 ? String(property.balconies) : '—'],
    ['Floor', property.totalFloors > 0 ? `${property.floor} of ${property.totalFloors}` : 'Ground'],
    ['Furnishing', formatFurnishing(property.furnishing)],
    ['Age of Property', property.ageYears === 0 ? 'New build' : `${property.ageYears} years`],
    ['Maintenance', property.maintenancePm > 0 ? `₹${property.maintenancePm.toLocaleString('en-IN')}/mo` : '—'],
    ['Available From', formatDate(property.availabilityDate)],
  ];

  return (
    <div className="bg-[#F7F5F1] pb-20 dark:bg-[#0E1116]">
      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[#6E6A60] dark:text-[#A39D91]">
          <button type="button" onClick={() => navigate('/')} className="hover:text-[#0E1116] dark:hover:text-[#F7F5F1]">
            Home
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={() => navigate(`/search?city=Vijayawada&locality=${encodeURIComponent(property.locality)}`)}
            className="hover:text-[#0E1116] dark:hover:text-[#F7F5F1]"
          >
            {property.locality}
          </button>
          <span>/</span>
          <span className="truncate text-[#0E1116] dark:text-[#F7F5F1]">{property.title}</span>
        </nav>

        {/* Gallery */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="group relative aspect-[4/3] overflow-hidden rounded-[24px] border border-[#E4E0D9] bg-[#ECE7DE] lg:col-span-8 dark:border-[#242933] dark:bg-[#1E232D]"
          >
            {currentImg && (
              <img
                src={currentImg.url}
                alt={currentImg.alt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
            )}
            <span className="absolute bottom-4 right-4 rounded-full bg-[#0E1116]/75 px-3.5 py-1.5 text-xs font-medium text-[#F7F5F1] backdrop-blur-sm">
              {activeImageIdx + 1} / {property.images.length} photos
            </span>
          </button>

          <div className="grid grid-cols-3 gap-3 lg:col-span-4 lg:grid-cols-2">
            {property.images.slice(0, 6).map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={cn(
                  'aspect-[4/3] overflow-hidden rounded-[16px] border transition-all',
                  idx === activeImageIdx
                    ? 'border-[#C4622D] ring-1 ring-[#C4622D]'
                    : 'border-[#E4E0D9] opacity-85 hover:opacity-100 dark:border-[#242933]',
                )}
              >
                <img
                  src={img.url}
                  alt={img.alt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Content & Sticky Price Module */}
        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="space-y-12 lg:col-span-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6A60] dark:text-[#A39D91]">
                <span>{property.listingType === 'SALE' ? 'For Sale' : 'For Rent'}</span>
                <span aria-hidden="true">·</span>
                <span>{formatPropertyType(property.propertyType)}</span>
                <span aria-hidden="true">·</span>
                <span>{property.locality}, {property.city}</span>
                {property.reraApproved && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#5A6C56] dark:text-[#9AB095]">
                      <ShieldCheck className="h-3.5 w-3.5" /> RERA Verified
                    </span>
                  </>
                )}
                {property.isVerifiedVisitActive && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#C4622D]">Verified Visit</span>
                  </>
                )}
              </div>

              <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-[#0E1116] sm:text-4xl dark:text-[#F7F5F1]">
                {property.title}
              </h1>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#524E45] dark:text-[#C4BEB2]">
                {property.description}
              </p>
            </div>

            {/* A1: Price Fairness Engine Band */}
            <PriceFairnessBand insight={priceInsight} />

            {/* A5: Collapsible Hidden-Cost Calculator */}
            <CostCalculatorPanel propertyId={property.id} listingType={property.listingType} />

            {/* Key Facts */}
            <section>
              <h2 className="font-display text-2xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">Key facts</h2>
              <div className="mt-4 grid grid-cols-2 border-t border-[#E4E0D9] sm:grid-cols-3 dark:border-[#242933]">
                {keyFacts.map(([label, value]) => (
                  <div key={label} className="border-b border-[#E4E0D9] py-4 pr-4 dark:border-[#242933]">
                    <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">{label}</p>
                    <p className="mt-1 tabular-nums text-sm font-medium text-[#0E1116] dark:text-[#F7F5F1]">{value}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Amenities */}
            <section>
              <h2 className="font-display text-2xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">Amenities</h2>
              <div className="mt-4 grid grid-cols-2 gap-y-3 gap-x-6 sm:grid-cols-3">
                {property.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    className="flex items-center gap-2 text-sm text-[#0E1116] dark:text-[#E5E0D7]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#6F7F6B]" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Location Map */}
            <section>
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-2xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">Location</h2>
                <span className="text-xs text-[#6E6A60] dark:text-[#A39D91]">
                  Approximate pin near {property.locality}, {property.pincode}
                </span>
              </div>
              <div className="mt-4 h-[340px]">
                <PropertyMap
                  properties={[property]}
                  selectedId={property.id}
                  center={[property.lng, property.lat]}
                  zoom={14}
                />
              </div>
            </section>
          </div>

          {/* Sticky Price & Agent Card */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 space-y-5">
              <div className="rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-6 dark:border-[#242933] dark:bg-[#151921]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">
                      {property.listingType === 'SALE' ? 'Asking price' : 'Monthly rent'}
                    </p>
                    <p className="mt-1 tabular-nums font-display text-3xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
                      {formatINR(property.price, property.listingType)}
                    </p>
                    {property.negotiable && (
                      <p className="mt-1 text-xs text-[#5A6C56] dark:text-[#9AB095]">Price negotiable</p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={isSaved ? 'Remove from saved' : 'Save residence'}
                    onClick={async () => {
                      if (!user) {
                        setReturnPath(`/property/${slug}`);
                        navigate('/auth/login');
                        return;
                      }
                      await toggleFavourite(property.id);
                    }}
                    className={cn(
                      'inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors',
                      isSaved
                        ? 'border-[#C4622D] bg-[#C4622D] text-[#F7F5F1]'
                        : 'border-[#E4E0D9] text-[#0E1116] hover:border-[#C4622D] dark:border-[#2A303B] dark:text-[#F7F5F1]',
                    )}
                  >
                    <Heart className={cn('h-4 w-4', isSaved && 'fill-current')} />
                  </button>
                </div>

                {property.deposit > 0 && (
                  <p className="mt-3 text-xs text-[#6E6A60] dark:text-[#A39D91]">
                    Refundable deposit: <span className="tabular-nums font-medium">{formatINR(property.deposit)}</span>
                  </p>
                )}

                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={openVisitModal}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#C4622D] px-5 text-sm font-medium text-[#F7F5F1] transition-colors hover:bg-[#A85022]"
                  >
                    <Calendar className="h-4 w-4" />
                    <span>Schedule visit</span>
                  </button>
                  <button
                    type="button"
                    onClick={openEnquiryModal}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#0E1116] px-5 text-sm font-medium text-[#0E1116] transition-colors hover:bg-[#0E1116] hover:text-[#F7F5F1] dark:border-[#F7F5F1] dark:text-[#F7F5F1] dark:hover:bg-[#F7F5F1] dark:hover:text-[#0E1116]"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>Enquire</span>
                  </button>
                </div>

                <p className="mt-4 text-center text-xs text-[#6E6A60] dark:text-[#A39D91]">
                  <span className="tabular-nums">{property.viewsCount}</span> views · Max 3 active tours per account
                </p>
              </div>

              {property.agent && (
                <div className="rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-6 dark:border-[#242933] dark:bg-[#151921]">
                  <button
                    type="button"
                    onClick={() => navigate(`/agent/${property.agent!.id}`)}
                    className="flex w-full items-center gap-3.5 text-left"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ECE7DE] font-display text-lg font-medium text-[#0E1116] dark:bg-[#232936] dark:text-[#F7F5F1]">
                      {getInitials(property.agent.fullName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-display text-lg font-medium text-[#0E1116] hover:text-[#C4622D] dark:text-[#F7F5F1]">
                          {property.agent.fullName}
                        </p>
                        <AgentScoreBadge snapshot={property.agent.scoreSnapshot} />
                      </div>
                      <p className="truncate text-xs text-[#6E6A60] dark:text-[#A39D91]">
                        {property.agent.agencyName}
                      </p>
                    </div>
                  </button>

                  <div className="mt-4 space-y-2 border-t border-[#E4E0D9] pt-4 text-xs text-[#524E45] dark:border-[#242933] dark:text-[#B8B2A6]">
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5" />
                      <span className="tabular-nums">{property.agent.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5" />
                      <span>{property.agent.email}</span>
                    </div>
                    {!property.contactUnlocked && (
                      <p className="pt-1 text-[11px] text-[#8A8578]">
                        Contact masked until you send an enquiry or book a visit.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* Similar Homes */}
        {similar.length > 0 && (
          <section className="mt-20 border-t border-[#E4E0D9] pt-14 dark:border-[#242933]">
            <h2 className="font-display text-3xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
              Similar residences nearby
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {similar.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Lightbox */}
      {lightboxOpen && currentImg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1116]/95 p-4">
          <button
            type="button"
            aria-label="Close gallery"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-5 top-5 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => setActiveImageIdx((i) => (i - 1 + property.images.length) % property.images.length)}
            className="absolute left-5 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <img
            src={currentImg.url}
            alt={currentImg.alt}
            referrerPolicy="no-referrer"
            className="max-h-[82vh] max-w-[90vw] rounded-2xl object-contain"
          />
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => setActiveImageIdx((i) => (i + 1) % property.images.length)}
            className="absolute right-5 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Enquiry Modal */}
      {enquiryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1116]/60 p-4">
          <div className="w-full max-w-md rounded-[24px] border border-[#E4E0D9] bg-[#F7F5F1] p-6 dark:border-[#242933] dark:bg-[#151921]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">Send enquiry</h2>
              <button type="button" onClick={() => setEnquiryOpen(false)} className="rounded-full p-1 text-[#6E6A60]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#6E6A60] dark:text-[#A39D91]">{property.title}</p>
            <form onSubmit={submitEnquiry} className="mt-5 space-y-4">
              <textarea
                rows={4}
                required
                value={enquiryMsg}
                onChange={(e) => setEnquiryMsg(e.target.value)}
                placeholder="Ask about possession timeline, parking, or association charges..."
                className="w-full rounded-xl border border-[#E4E0D9] bg-[#FFFEFC] p-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
              />
              {enquiryFeedback && (
                <p className="text-xs font-medium text-[#5A6C56] dark:text-[#9AB095]">{enquiryFeedback}</p>
              )}
              <button
                type="submit"
                disabled={enquiryBusy}
                className="h-11 w-full rounded-full bg-[#C4622D] text-sm font-medium text-[#F7F5F1] transition-colors hover:bg-[#A85022] disabled:opacity-60"
              >
                {enquiryBusy ? 'Sending...' : 'Send enquiry'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Visit Booking Modal */}
      {visitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1116]/60 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[24px] border border-[#E4E0D9] bg-[#F7F5F1] p-6 dark:border-[#242933] dark:bg-[#151921]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">Schedule visit</h2>
              <button type="button" onClick={() => setVisitOpen(false)} className="rounded-full p-1 text-[#6E6A60]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#6E6A60] dark:text-[#A39D91]">
              {property.title} · Advisor: {property.agent?.fullName}
            </p>

            {visitSuccess ? (
              <div className="mt-6 space-y-4 rounded-2xl border border-[#6F7F6B]/40 bg-[#6F7F6B]/10 p-5 text-sm text-[#0E1116] dark:text-[#F7F5F1]">
                <p className="font-medium">{visitSuccess}</p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/account')}
                    className="rounded-full bg-[#0E1116] px-5 py-2 text-xs font-medium text-[#F7F5F1] dark:bg-[#F7F5F1] dark:text-[#0E1116]"
                  >
                    View my visits
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisitOpen(false)}
                    className="rounded-full border border-[#E4E0D9] px-5 py-2 text-xs font-medium"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submitVisit} className="mt-5 space-y-5">
                <div>
                  <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Visit mode</span>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(['IN_PERSON', 'VIDEO'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setVisitMode(m)}
                        className={cn(
                          'rounded-xl border py-2.5 text-xs font-medium transition-colors',
                          visitMode === m
                            ? 'border-[#C4622D] bg-[#C4622D] text-[#F7F5F1]'
                            : 'border-[#E4E0D9] bg-[#FFFEFC] text-[#0E1116] dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]',
                        )}
                      >
                        {m === 'IN_PERSON' ? 'In person' : 'Video walkthrough'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">
                    Available slots (booked times excluded)
                  </span>
                  <div className="mt-2 grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                    {slots.slice(0, 15).map((slot) => {
                      const active = selectedSlot?.slotStart === slot.slotStart;
                      return (
                        <button
                          key={slot.slotStart}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedSlot(slot)}
                          className={cn(
                            'rounded-xl border px-2.5 py-2 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                            active
                              ? 'border-[#C4622D] bg-[#C4622D] text-[#F7F5F1]'
                              : 'border-[#E4E0D9] bg-[#FFFEFC] text-[#0E1116] hover:border-[#C4622D] dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]',
                          )}
                        >
                          <div className="font-medium">{slot.dateLabel}</div>
                          <div className="tabular-nums opacity-80">{slot.available ? slot.label : 'Booked'}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Note for advisor</span>
                  <textarea
                    rows={2}
                    value={visitNotes}
                    onChange={(e) => setVisitNotes(e.target.value)}
                    placeholder="Optional questions or parking notes..."
                    className="mt-1.5 w-full rounded-xl border border-[#E4E0D9] bg-[#FFFEFC] p-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  />
                </label>

                {visitError && <p className="text-xs font-medium text-[#A63A2B]">{visitError}</p>}

                <button
                  type="submit"
                  disabled={visitBusy || !selectedSlot}
                  className="h-11 w-full rounded-full bg-[#C4622D] text-sm font-medium text-[#F7F5F1] transition-colors hover:bg-[#A85022] disabled:opacity-60"
                >
                  {visitBusy ? 'Requesting...' : 'Request site visit'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
