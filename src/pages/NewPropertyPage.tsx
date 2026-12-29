import { useState } from 'react';
import { PropertyMap } from '../components/PropertyMap';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { apiFetch } from '../lib/api';
import { cn, formatINR } from '../lib/format';
import type { FurnishingType, ListingType, Property, PropertyType } from '../types/domain';

const LOCALITIES = [
  'Benz Circle',
  'MG Road',
  'Labbipet',
  'Patamata',
  'Gunadala',
  'Currency Nagar',
  'Bhavanipuram',
  'Poranki',
  'Kanuru',
  'Ramavarappadu',
];

const GALLERY_CHOICES = [
  { url: '/src/assets/images/apt_benz_circle_1798563650794.jpg', label: 'Sunlit 2BHK Living' },
  { url: '/src/assets/images/hero_residence_1798563650344.jpg', label: 'Teak Louver Residence' },
  { url: '/src/assets/images/villa_poranki_1798563649167.jpg', label: 'Courtyard Villa' },
  { url: '/src/assets/images/apt_mg_road_1798563651345.jpg', label: 'Modern Marble Kitchen' },
  { url: '/src/assets/images/penthouse_kanuru_1798563652150.jpg', label: 'Master Terrace Suite' },
  { url: '/src/assets/images/interior_balcony_1798563652054.jpg', label: 'Covered Veranda' },
];

export function NewPropertyPage() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const [step, setStep] = useState(1);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [listingType, setListingType] = useState<ListingType>('SALE');
  const [propertyType, setPropertyType] = useState<PropertyType>('APARTMENT');
  const [bhk, setBhk] = useState(2);
  const [bathrooms, setBathrooms] = useState(2);
  const [superAreaSqft, setSuperAreaSqft] = useState(1180);
  const [carpetAreaSqft, setCarpetAreaSqft] = useState(960);
  const [furnishing, setFurnishing] = useState<FurnishingType>('SEMI');
  const [price, setPrice] = useState(4200000);
  const [locality, setLocality] = useState('Benz Circle');
  const [addressLine, setAddressLine] = useState('');
  const [lat, setLat] = useState(16.4997);
  const [lng, setLng] = useState(80.6542);
  const [coverImageUrl, setCoverImageUrl] = useState(GALLERY_CHOICES[0].url);
  const [coverAlt, setCoverAlt] = useState('');
  const [reraApproved, setReraApproved] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!user || !['OWNER', 'AGENT', 'ADMIN'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#0E1116] dark:text-[#F7F5F1]">Sign in as an Owner or Advisor</h1>
        <button
          type="button"
          onClick={() => navigate('/auth/login')}
          className="mt-6 rounded-full bg-[#C4622D] px-6 py-2.5 text-sm font-medium text-[#F7F5F1]"
        >
          Sign in
        </button>
      </div>
    );
  }

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch<{ property: Property }>('/api/v1/properties', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          listingType,
          propertyType,
          bhk,
          bathrooms,
          superAreaSqft,
          carpetAreaSqft,
          furnishing,
          price,
          locality,
          addressLine: addressLine || `${locality} Main Avenue`,
          lat,
          lng,
          amenities: ['Covered Parking', 'Lift Access', 'Power Backup', 'Vastu Compliant'],
          reraApproved,
          coverImageUrl,
          coverAlt: coverAlt || `${title} exterior and living room view`,
        }),
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const previewProperty: Property = {
    id: 'preview-pin',
    ownerId: user.id,
    agentId: user.id,
    title: title || 'New listing',
    slug: 'preview',
    description: '',
    listingType,
    propertyType,
    bhk,
    bathrooms,
    balconies: 1,
    superAreaSqft,
    carpetAreaSqft,
    floor: 2,
    totalFloors: 5,
    ageYears: 1,
    furnishing,
    price,
    deposit: 0,
    maintenancePm: 2000,
    negotiable: true,
    availabilityDate: new Date().toISOString().slice(0, 10),
    status: 'PENDING_REVIEW',
    addressLine,
    locality,
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    pincode: '520010',
    lat,
    lng,
    amenities: [],
    reraApproved,
    verifiedVisitAt: null,
    viewsCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    images: [],
  };

  return (
    <div className="min-h-screen bg-[#F7F5F1] py-10 dark:bg-[#0E1116]">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">Step {step} of 4</p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
          Publish a new property
        </h1>

        <div className="mt-6 flex gap-2">
          {['Details', 'Location', 'Photos', 'Review'].map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(i + 1)}
              className={cn(
                'flex-1 rounded-full py-2 text-xs font-medium transition-colors',
                step === i + 1
                  ? 'bg-[#0E1116] text-[#F7F5F1] dark:bg-[#F7F5F1] dark:text-[#0E1116]'
                  : 'border border-[#E4E0D9] text-[#6E6A60] dark:border-[#2A303B]',
              )}
            >
              {i + 1}. {label}
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-6 sm:p-8 dark:border-[#242933] dark:bg-[#151921]">
          {step === 1 && (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Listing headline</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Sunlit 2BHK near Benz Circle Park"
                  className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                />
              </label>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Listing type</span>
                  <select
                    value={listingType}
                    onChange={(e) => setListingType(e.target.value as ListingType)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  >
                    <option value="SALE">Sale</option>
                    <option value="RENT">Rent</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Property type</span>
                  <select
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  >
                    <option value="APARTMENT">Apartment</option>
                    <option value="VILLA">Villa</option>
                    <option value="PLOT">Plot</option>
                    <option value="COMMERCIAL">Commercial</option>
                    <option value="PG">Studio PG</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Furnishing</span>
                  <select
                    value={furnishing}
                    onChange={(e) => setFurnishing(e.target.value as FurnishingType)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  >
                    <option value="UNFURNISHED">Unfurnished</option>
                    <option value="SEMI">Semi-furnished</option>
                    <option value="FURNISHED">Furnished</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#6E6A60]">BHK</span>
                  <input
                    type="number"
                    min={0}
                    max={8}
                    value={bhk}
                    onChange={(e) => setBhk(Number(e.target.value))}
                    className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm tabular-nums dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E6A60]">Bathrooms</span>
                  <input
                    type="number"
                    min={0}
                    max={8}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(Number(e.target.value))}
                    className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm tabular-nums dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E6A60]">Super area (sq.ft.)</span>
                  <input
                    type="number"
                    value={superAreaSqft}
                    onChange={(e) => setSuperAreaSqft(Number(e.target.value))}
                    className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm tabular-nums dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E6A60]">Carpet area</span>
                  <input
                    type="number"
                    value={carpetAreaSqft}
                    onChange={(e) => setCarpetAreaSqft(Number(e.target.value))}
                    className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm tabular-nums dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#6E6A60]">Price (INR)</span>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm tabular-nums dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#6E6A60]">Editorial description</span>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe natural light, layout, neighbourhood walkability, and recent upgrades..."
                  className="mt-1 w-full rounded-xl border border-[#E4E0D9] bg-white p-3 text-sm dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                />
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-[#6E6A60]">Locality</span>
                  <select
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  >
                    {LOCALITIES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6E6A60]">Street / Address line</span>
                  <input
                    type="text"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="Plot 14, 2nd Cross Lane"
                    className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  />
                </label>
              </div>
              <p className="text-xs text-[#6E6A60]">
                Click anywhere on the map to place the approximate pin ({lat}, {lng}).
              </p>
              <div className="h-[320px]">
                <PropertyMap
                  properties={[previewProperty]}
                  selectedId="preview-pin"
                  center={[lng, lat]}
                  zoom={13}
                  pickerMode
                  onPickLocation={({ lat: newLat, lng: newLng }) => {
                    setLat(newLat);
                    setLng(newLng);
                  }}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <p className="text-xs font-medium text-[#6E6A60]">Select cover photograph</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {GALLERY_CHOICES.map((g) => (
                  <button
                    key={g.url}
                    type="button"
                    onClick={() => setCoverImageUrl(g.url)}
                    className={cn(
                      'overflow-hidden rounded-2xl border text-left transition-all',
                      coverImageUrl === g.url ? 'border-[#C4622D] ring-1 ring-[#C4622D]' : 'border-[#E4E0D9] dark:border-[#2A303B]',
                    )}
                  >
                    <img src={g.url} alt={g.label} className="aspect-[4/3] w-full object-cover" />
                    <p className="p-2 text-[11px] font-medium text-[#0E1116] dark:text-[#F7F5F1]">{g.label}</p>
                  </button>
                ))}
              </div>
              <label className="block">
                <span className="text-xs font-medium text-[#6E6A60]">Required cover alt text (accessibility)</span>
                <input
                  type="text"
                  value={coverAlt}
                  onChange={(e) => setCoverAlt(e.target.value)}
                  placeholder="Sunlit living room opening onto a green balcony"
                  className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-[#0E1116] dark:text-[#F7F5F1]">
                <input
                  type="checkbox"
                  checked={reraApproved}
                  onChange={(e) => setReraApproved(e.target.checked)}
                  className="h-4 w-4 accent-[#C4622D]"
                />
                <span>Listing holds verified AP-RERA documentation</span>
              </label>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <img src={coverImageUrl} alt={coverAlt || title} className="aspect-[16/9] w-full rounded-2xl object-cover" />
              <h2 className="font-display text-2xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
                {title || 'Untitled residence'}
              </h2>
              <p className="tabular-nums text-lg font-medium text-[#C4622D]">
                {formatINR(price, listingType)} · {bhk} BHK · {superAreaSqft.toLocaleString('en-IN')} sq.ft.
              </p>
              <p className="text-sm text-[#6E6A60] dark:text-[#A39D91]">
                {locality}, Vijayawada ({lat}, {lng})
              </p>
              <p className="text-sm text-[#524E45] dark:text-[#C4BEB2]">{description}</p>
              {error && <p className="text-xs font-medium text-[#A63A2B]">{error}</p>}
            </div>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-[#E4E0D9] pt-5 dark:border-[#242933]">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="rounded-full border border-[#E4E0D9] px-5 py-2 text-xs font-medium text-[#0E1116] disabled:opacity-40 dark:border-[#2A303B] dark:text-[#F7F5F1]"
            >
              Back
            </button>
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(4, s + 1))}
                className="rounded-full bg-[#0E1116] px-6 py-2 text-xs font-medium text-[#F7F5F1] dark:bg-[#F7F5F1] dark:text-[#0E1116]"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="rounded-full bg-[#C4622D] px-6 py-2 text-xs font-medium text-[#F7F5F1] hover:bg-[#A85022] disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit listing'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
