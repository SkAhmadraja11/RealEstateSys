import { BookmarkPlus, Grid, Map as MapIcon, SlidersHorizontal, Columns2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { NLSearchBar } from '../components/NLSearchBar';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyMap } from '../components/PropertyMap';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { apiFetch } from '../lib/api';
import { cn } from '../lib/format';
import type { LocalitySummary, Property } from '../types/domain';

const AMENITY_FILTERS = [
  'Covered Parking',
  'Lift Access',
  'Power Backup',
  'Vastu Compliant',
  'Rainwater Harvesting',
  'EV Charging Point',
];

export function SearchPage() {
  const { search, navigate } = useRouter();
  const { user, setReturnPath } = useAuth();

  const params = useMemo(() => new URLSearchParams(search), [search]);

  const [properties, setProperties] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [localities, setLocalities] = useState<LocalitySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'split' | 'grid' | 'map'>('split');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const filters = useMemo(
    () => ({
      q: params.get('q') || '',
      city: params.get('city') || '',
      locality: params.get('locality') || '',
      listingType: params.get('listingType') || '',
      propertyType: params.get('propertyType') || '',
      bhk: params.get('bhk') || '',
      maxPrice: params.get('maxPrice') || '',
      furnishing: params.get('furnishing') || '',
      verifiedOnly: params.get('verifiedOnly') === 'true',
      amenities: (params.get('amenities') || '').split(',').filter(Boolean),
      sort: params.get('sort') || 'relevance',
    }),
    [params],
  );

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(search);
      Object.entries(patch).forEach(([k, v]) => {
        if (!v) next.delete(k);
        else next.set(k, v);
      });
      navigate(`/search?${next.toString()}`, { replace: true });
    },
    [search, navigate],
  );

  useEffect(() => {
    apiFetch<{ localities: LocalitySummary[] }>('/api/v1/properties/localities')
      .then((res) => setLocalities(res.localities))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiFetch<{ properties: Property[]; total: number }>(`/api/v1/properties${search}`)
      .then((res) => {
        if (!active) return;
        setProperties(res.properties);
        setTotal(res.total);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load properties.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search]);

  const toggleAmenity = (amenity: string) => {
    const exists = filters.amenities.includes(amenity);
    const next = exists ? filters.amenities.filter((a) => a !== amenity) : [...filters.amenities, amenity];
    updateParams({ amenities: next.length ? next.join(',') : null });
  };

  const resetFilters = () => {
    navigate('/search?city=Vijayawada', { replace: true });
  };

  const handleSaveSearch = async () => {
    if (!user) {
      setReturnPath(`/search${search}`);
      navigate('/auth/login');
      return;
    }
    const labelParts = [
      filters.bhk ? `${filters.bhk}BHK` : null,
      filters.propertyType ? filters.propertyType.toLowerCase() : 'Homes',
      filters.locality || filters.city || 'Vijayawada',
    ].filter(Boolean);
    const queryObj: Record<string, string> = {};
    params.forEach((v, k) => {
      queryObj[k] = v;
    });
    await apiFetch('/api/v1/account/saved-searches', {
      method: 'POST',
      body: JSON.stringify({ label: labelParts.join(' · '), queryParams: queryObj }),
    });
    setSavedMsg('Search saved to your account.');
    setTimeout(() => setSavedMsg(null), 3000);
  };

  const filterControls = (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Listing type</span>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-[#ECE7DE] p-1 dark:bg-[#1E232D]">
          {[
            { label: 'All', value: '' },
            { label: 'Buy', value: 'SALE' },
            { label: 'Rent', value: 'RENT' },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => updateParams({ listingType: opt.value || null, maxPrice: null })}
              className={cn(
                'rounded-lg py-1.5 text-xs font-medium transition-colors',
                filters.listingType === opt.value
                  ? 'bg-[#FFFEFC] text-[#0E1116] shadow-sm dark:bg-[#0E1116] dark:text-[#F7F5F1]'
                  : 'text-[#6E6A60] hover:text-[#0E1116] dark:text-[#A39D91]',
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Keyword or city</label>
        <input
          type="text"
          value={filters.q || filters.city}
          onChange={(e) => updateParams({ city: null, q: e.target.value || null })}
          placeholder="Search Vijayawada, MG Road..."
          className="mt-2 h-10 w-full rounded-xl border border-[#E4E0D9] bg-[#FFFEFC] px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Locality</label>
        <select
          value={filters.locality}
          onChange={(e) => updateParams({ locality: e.target.value || null })}
          className="mt-2 h-10 w-full rounded-xl border border-[#E4E0D9] bg-[#FFFEFC] px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
        >
          <option value="">All localities</option>
          {localities.map((l) => (
            <option key={l.locality} value={l.locality}>
              {l.locality} ({l.count})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Property type</label>
        <select
          value={filters.propertyType}
          onChange={(e) => updateParams({ propertyType: e.target.value || null })}
          className="mt-2 h-10 w-full rounded-xl border border-[#E4E0D9] bg-[#FFFEFC] px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
        >
          <option value="">Any type</option>
          <option value="APARTMENT">Apartment</option>
          <option value="VILLA">Villa</option>
          <option value="PLOT">Plot</option>
          <option value="COMMERCIAL">Commercial</option>
          <option value="PG">Studio PG</option>
        </select>
      </div>

      <div>
        <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Bedrooms</span>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {['1', '2', '3', '4'].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => updateParams({ bhk: filters.bhk === val ? null : val })}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                filters.bhk === val
                  ? 'border-[#C4622D] bg-[#C4622D] text-[#F7F5F1]'
                  : 'border-[#E4E0D9] bg-[#FFFEFC] text-[#0E1116] hover:border-[#C4622D] dark:border-[#2A303B] dark:bg-[#151921] dark:text-[#F7F5F1]',
              )}
            >
              {val === '4' ? '4+ BHK' : `${val} BHK`}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Max budget</label>
        <select
          value={filters.maxPrice}
          onChange={(e) => updateParams({ maxPrice: e.target.value || null })}
          className="mt-2 h-10 w-full rounded-xl border border-[#E4E0D9] bg-[#FFFEFC] px-3 text-sm tabular-nums text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
        >
          <option value="">No maximum</option>
          {filters.listingType === 'RENT' ? (
            <>
              <option value="12000">Up to ₹12,000/mo</option>
              <option value="20000">Up to ₹20,000/mo</option>
              <option value="30000">Up to ₹30,000/mo</option>
              <option value="45000">Up to ₹45,000/mo</option>
            </>
          ) : (
            <>
              <option value="3500000">Up to ₹35 L</option>
              <option value="4500000">Up to ₹45 L</option>
              <option value="6500000">Up to ₹65 L</option>
              <option value="10000000">Up to ₹1 Cr</option>
              <option value="15000000">Up to ₹1.5 Cr</option>
            </>
          )}
        </select>
      </div>

      <div>
        <label className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Furnishing</label>
        <select
          value={filters.furnishing}
          onChange={(e) => updateParams({ furnishing: e.target.value || null })}
          className="mt-2 h-10 w-full rounded-xl border border-[#E4E0D9] bg-[#FFFEFC] px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
        >
          <option value="">Any furnishing</option>
          <option value="UNFURNISHED">Unfurnished</option>
          <option value="SEMI">Semi-furnished</option>
          <option value="FURNISHED">Furnished</option>
        </select>
      </div>

      <div>
        <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Amenities</span>
        <div className="mt-2 space-y-2">
          {AMENITY_FILTERS.map((a) => (
            <label key={a} className="flex cursor-pointer items-center gap-2.5 text-sm text-[#0E1116] dark:text-[#E5E0D7]">
              <input
                type="checkbox"
                checked={filters.amenities.includes(a)}
                onChange={() => toggleAmenity(a)}
                className="h-4 w-4 rounded border-[#C9C2B6] accent-[#C4622D]"
              />
              <span>{a}</span>
            </label>
          ))}
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 border-t border-[#E4E0D9] pt-4 text-sm font-medium text-[#0E1116] dark:border-[#242933] dark:text-[#F7F5F1]">
        <input
          type="checkbox"
          checked={filters.verifiedOnly}
          onChange={(e) => updateParams({ verifiedOnly: e.target.checked ? 'true' : null })}
          className="h-4 w-4 rounded border-[#C9C2B6] accent-[#C4622D]"
        />
        <span>RERA verified only</span>
      </label>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full rounded-xl border border-[#E4E0D9] py-2 text-xs font-medium text-[#6E6A60] transition-colors hover:border-[#0E1116] hover:text-[#0E1116] dark:border-[#2A303B] dark:text-[#A39D91] dark:hover:text-[#F7F5F1]"
      >
        Reset all filters
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F5F1] dark:bg-[#0E1116]">
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        {/* A4: Natural-Language Search with visible removable chips */}
        <div className="mb-6">
          <NLSearchBar
            onApplyFilters={(patch) => updateParams(patch)}
            onRemoveChip={(chip) => {
              if (chip.key === 'amenities') {
                const next = filters.amenities.filter((a) => a !== chip.value);
                updateParams({ amenities: next.length ? next.join(',') : null });
              } else {
                updateParams({ [chip.key]: null });
              }
            }}
          />
        </div>

        {/* Toolbar */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#E4E0D9] pb-6 md:flex-row md:items-end dark:border-[#242933]">
          <div>
            <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">
              {filters.locality ? `${filters.locality}, ` : ''}
              {filters.city || 'Vijayawada'}
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
              <span className="tabular-nums">{loading ? '—' : total}</span> residences matching your search
            </h1>
            {savedMsg && <p className="mt-2 text-xs font-medium text-[#5A6C56] dark:text-[#9AB095]">{savedMsg}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E4E0D9] bg-[#FFFEFC] px-3.5 text-xs font-medium text-[#0E1116] lg:hidden dark:border-[#2A303B] dark:bg-[#151921] dark:text-[#F7F5F1]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
            </button>

            <button
              type="button"
              onClick={handleSaveSearch}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E4E0D9] bg-[#FFFEFC] px-3.5 text-xs font-medium text-[#0E1116] transition-colors hover:border-[#C4622D] dark:border-[#2A303B] dark:bg-[#151921] dark:text-[#F7F5F1]"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span>Save search</span>
            </button>

            <select
              aria-label="Sort results"
              value={filters.sort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="h-10 rounded-xl border border-[#E4E0D9] bg-[#FFFEFC] px-3 text-xs font-medium text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#151921] dark:text-[#F7F5F1]"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="price_asc">Price: Low to high</option>
              <option value="price_desc">Price: High to low</option>
              <option value="newest">Newest listed</option>
              <option value="popular">Most viewed</option>
            </select>

            <div className="hidden items-center gap-1 rounded-xl border border-[#E4E0D9] bg-[#FFFEFC] p-1 sm:flex dark:border-[#2A303B] dark:bg-[#151921]">
              <button
                type="button"
                aria-label="Split view"
                onClick={() => setViewMode('split')}
                className={cn(
                  'rounded-lg p-1.5 transition-colors',
                  viewMode === 'split'
                    ? 'bg-[#0E1116] text-[#F7F5F1] dark:bg-[#F7F5F1] dark:text-[#0E1116]'
                    : 'text-[#6E6A60] hover:text-[#0E1116] dark:text-[#A39D91]',
                )}
              >
                <Columns2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
                className={cn(
                  'rounded-lg p-1.5 transition-colors',
                  viewMode === 'grid'
                    ? 'bg-[#0E1116] text-[#F7F5F1] dark:bg-[#F7F5F1] dark:text-[#0E1116]'
                    : 'text-[#6E6A60] hover:text-[#0E1116] dark:text-[#A39D91]',
                )}
              >
                <Grid className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Map view"
                onClick={() => setViewMode('map')}
                className={cn(
                  'rounded-lg p-1.5 transition-colors',
                  viewMode === 'map'
                    ? 'bg-[#0E1116] text-[#F7F5F1] dark:bg-[#F7F5F1] dark:text-[#0E1116]'
                    : 'text-[#6E6A60] hover:text-[#0E1116] dark:text-[#A39D91]',
                )}
              >
                <MapIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Main split body */}
        <div className="mt-8 flex items-start gap-8">
          {/* Desktop sticky filter rail */}
          <aside className="sticky top-24 hidden w-[260px] shrink-0 lg:block">{filterControls}</aside>

          {/* Results + Map */}
          <div className="min-w-0 flex-1">
            {error ? (
              <div className="rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-12 text-center dark:border-[#242933] dark:bg-[#151921]">
                <p className="text-sm text-[#A63A2B]">{error}</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 rounded-full bg-[#0E1116] px-5 py-2 text-xs font-medium text-[#F7F5F1]"
                >
                  Try default search
                </button>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="aspect-[4/4.2] animate-pulse rounded-[24px] border border-[#E4E0D9] bg-[#ECE7DE] dark:border-[#242933] dark:bg-[#1A1F28]"
                  />
                ))}
              </div>
            ) : properties.length === 0 ? (
              <div className="rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-14 text-center dark:border-[#242933] dark:bg-[#151921]">
                <h2 className="font-display text-2xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                  No residences match those filters
                </h2>
                <p className="mt-2 text-sm text-[#6E6A60] dark:text-[#A39D91]">
                  Widen your price range, switch locality, or reset filters to explore all active Vijayawada listings.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-6 rounded-full bg-[#C4622D] px-6 py-2.5 text-sm font-medium text-[#F7F5F1]"
                >
                  Reset filters
                </button>
              </div>
            ) : viewMode === 'map' ? (
              <div className="h-[640px] w-full">
                <PropertyMap
                  properties={properties}
                  selectedId={hoveredId}
                  onSelect={(p) => navigate(`/property/${p.slug}`)}
                />
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {properties.map((p) => (
                  <PropertyCard
                    key={p.id}
                    property={p}
                    highlighted={hoveredId === p.id}
                    onMouseEnter={() => setHoveredId(p.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:col-span-7">
                  {properties.map((p) => (
                    <PropertyCard
                      key={p.id}
                      property={p}
                      highlighted={hoveredId === p.id}
                      onMouseEnter={() => setHoveredId(p.id)}
                      onMouseLeave={() => setHoveredId(null)}
                    />
                  ))}
                </div>
                <div className="hidden xl:col-span-5 xl:block">
                  <div className="sticky top-24 h-[calc(100vh-120px)]">
                    <PropertyMap
                      properties={properties}
                      selectedId={hoveredId}
                      onSelect={(p) => navigate(`/property/${p.slug}`)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#0E1116]/60" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative z-10 flex h-full w-full max-w-xs flex-col overflow-y-auto bg-[#F7F5F1] p-6 dark:bg-[#0E1116]">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-display text-xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-full p-2 text-[#0E1116] dark:text-[#F7F5F1]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterControls}
          </div>
        </div>
      )}
    </div>
  );
}
