import { MapPin, Plus, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { apiFetch, getApiToken } from '../lib/api';
import { cn, formatDateTime, formatINR } from '../lib/format';
import type { Enquiry, EnquiryStatus, NotificationItem, Property, Visit, VisitStatus } from '../types/domain';

async function sha256Hex(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function DashboardPage() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const [tab, setTab] = useState<'listings' | 'visits' | 'enquiries' | 'analytics'>('listings');

  const [properties, setProperties] = useState<Property[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [checkinVisit, setCheckinVisit] = useState<Visit | null>(null);
  const [checkinOtp, setCheckinOtp] = useState('');
  const [checkinLat, setCheckinLat] = useState('16.4997');
  const [checkinLng, setCheckinLng] = useState('80.6545');
  const [checkinAccuracy, setCheckinAccuracy] = useState('18');
  const [hasFlatNumberPhoto, setHasFlatNumberPhoto] = useState(false);
  const [photoHashes, setPhotoHashes] = useState<string[]>(['', '', '']);
  const [checkinSubmitting, setCheckinSubmitting] = useState(false);
  const [checkinStatus, setCheckinStatus] = useState<{
    ok: boolean;
    message: string;
    rejectReason?: string;
  } | null>(null);

  const loadData = () => {
    if (!user || !['OWNER', 'AGENT', 'ADMIN'].includes(user.role)) return;
    Promise.all([
      apiFetch<{ properties: Property[] }>('/api/v1/dashboard/properties'),
      apiFetch<{ visits: Visit[] }>('/api/v1/visits'),
      apiFetch<{ enquiries: Enquiry[] }>('/api/v1/enquiries'),
      apiFetch<{ notifications: NotificationItem[] }>('/api/v1/notifications'),
    ])
      .then(([p, v, e, n]) => {
        setProperties(p.properties);
        setVisits(v.visits);
        setEnquiries(e.enquiries);
        setNotifications(n.notifications);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load dashboard.'));
  };

  useEffect(() => {
    loadData();
  }, [user]);

  if (!user || !['OWNER', 'AGENT', 'ADMIN'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">
          Owner & Advisor Dashboard
        </h1>
        <p className="mt-2 text-sm text-[#6E6A60] dark:text-[#A39D91]">
          Sign in with an Agent, Owner, or Admin account to manage listings, enquiries, and visits.
        </p>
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

  const updateVisitStatus = async (visitId: string, status: VisitStatus) => {
    setError(null);
    try {
      await apiFetch(`/api/v1/visits/${visitId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update visit.');
    }
  };

  const updateEnquiryStatus = async (enquiryId: string, status: EnquiryStatus) => {
    await apiFetch(`/api/v1/enquiries/${enquiryId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const pauseListing = async (prop: Property) => {
    const next = prop.status === 'PAUSED' ? 'PENDING_REVIEW' : 'PAUSED';
    await apiFetch(`/api/v1/properties/${prop.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    loadData();
  };

  const openCheckinModal = (v: Visit) => {
    const matchedProp = properties.find((p) => p.id === v.propertyId);
    setCheckinVisit(v);
    setCheckinOtp('');
    setCheckinLat(String(v.propertyLat ?? matchedProp?.lat ?? 16.4997));
    setCheckinLng(String(v.propertyLng ?? matchedProp?.lng ?? 80.6545));
    setCheckinAccuracy('18');
    setHasFlatNumberPhoto(false);
    setPhotoHashes(['', '', '']);
    setCheckinStatus(null);
  };

  const useBrowserGps = () => {
    if (!navigator.geolocation) {
      setCheckinStatus({ ok: false, message: 'Geolocation is not supported by this browser.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCheckinLat(pos.coords.latitude.toFixed(6));
        setCheckinLng(pos.coords.longitude.toFixed(6));
        setCheckinAccuracy(String(Math.round(pos.coords.accuracy)));
        setCheckinStatus(null);
      },
      (geoErr) => {
        setCheckinStatus({ ok: false, message: geoErr.message || 'Unable to read GPS location.' });
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const handlePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3);
    if (files.length === 0) return;
    try {
      const hashes = await Promise.all(files.map((f) => sha256Hex(f)));
      setPhotoHashes([hashes[0] || '', hashes[1] || '', hashes[2] || '']);
      setCheckinStatus(null);
    } catch {
      setCheckinStatus({ ok: false, message: 'Could not hash selected photos.' });
    }
  };

  const submitCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkinVisit) return;
    setCheckinSubmitting(true);
    setCheckinStatus(null);
    try {
      const payload = {
        otp: checkinOtp.trim(),
        lat: Number(checkinLat),
        lng: Number(checkinLng),
        accuracyM: Number(checkinAccuracy),
        hasFlatNumberPhoto,
        photoHashes: photoHashes.map((h) => h.trim()).filter(Boolean),
        deviceTimestamp: new Date().toISOString(),
      };
      const token = getApiToken();
      const res = await fetch(`/api/v1/visits/${checkinVisit.id}/checkin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        verified?: boolean;
        distanceM?: number;
        accuracyM?: number;
        error?: string;
        rejectReason?: string;
      };
      if (!res.ok) {
        setCheckinStatus({
          ok: false,
          message: data.error || 'Check-in rejected.',
          rejectReason: data.rejectReason,
        });
        return;
      }
      setCheckinStatus({
        ok: true,
        message: `Verified visit recorded (${data.distanceM}m from pin, ±${data.accuracyM}m GPS accuracy).`,
      });
      loadData();
    } catch (err) {
      setCheckinStatus({
        ok: false,
        message: err instanceof Error ? err.message : 'Unable to submit check-in.',
      });
    } finally {
      setCheckinSubmitting(false);
    }
  };

  const totalViews = properties.reduce((s, p) => s + p.viewsCount, 0);
  const unreadNotifs = notifications.filter((n) => !n.readAt).length;
  const chartData = properties.slice(0, 6).map((p) => ({
    name: p.locality,
    views: p.viewsCount,
  }));

  return (
    <div className="min-h-screen bg-[#F7F5F1] py-10 dark:bg-[#0E1116]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E4E0D9] pb-6 sm:flex-row sm:items-end dark:border-[#242933]">
          <div>
            <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">
              {user.role} Workspace · {unreadNotifs} unread alerts
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
              Listings & Visits Console
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('/dashboard/properties/new')}
            className="inline-flex items-center gap-2 rounded-full bg-[#C4622D] px-5 py-2.5 text-sm font-medium text-[#F7F5F1] transition-colors hover:bg-[#A85022]"
          >
            <Plus className="h-4 w-4" />
            <span>New listing</span>
          </button>
        </div>

        {/* Summary metrics */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            ['Active listings', properties.filter((p) => p.status === 'ACTIVE').length],
            ['Total views', totalViews.toLocaleString('en-IN')],
            ['Open enquiries', enquiries.length],
            ['Scheduled visits', visits.length],
          ].map(([label, val]) => (
            <div
              key={String(label)}
              className="rounded-[20px] border border-[#E4E0D9] bg-[#FFFEFC] p-5 dark:border-[#242933] dark:bg-[#151921]"
            >
              <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">{label}</p>
              <p className="mt-1 tabular-nums font-display text-3xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
                {val}
              </p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#E4E0D9] pb-4 dark:border-[#242933]">
          {(
            [
              ['listings', 'Properties'],
              ['visits', `Visit calendar (${visits.length})`],
              ['enquiries', `Enquiries (${enquiries.length})`],
              ['analytics', 'Analytics'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                'rounded-full px-4 py-2 text-xs font-medium transition-colors',
                tab === key
                  ? 'bg-[#0E1116] text-[#F7F5F1] dark:bg-[#F7F5F1] dark:text-[#0E1116]'
                  : 'text-[#6E6A60] hover:text-[#0E1116] dark:text-[#A39D91]',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {error && <p className="mt-4 text-xs font-medium text-[#A63A2B]">{error}</p>}

        <div className="mt-6">
          {tab === 'listings' && (
            <div className="overflow-x-auto rounded-[20px] border border-[#E4E0D9] bg-[#FFFEFC] dark:border-[#242933] dark:bg-[#151921]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E4E0D9] text-xs text-[#6E6A60] dark:border-[#242933] dark:text-[#A39D91]">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Property</th>
                    <th className="px-5 py-3.5 font-medium">Locality</th>
                    <th className="px-5 py-3.5 text-right font-medium">Price</th>
                    <th className="px-5 py-3.5 text-right font-medium">Views</th>
                    <th className="px-5 py-3.5 font-medium">Status</th>
                    <th className="px-5 py-3.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E0D9] dark:divide-[#242933]">
                  {properties.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F7F5F1]/60 dark:hover:bg-[#1B2029]">
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/property/${p.slug}`)}
                          className="font-medium text-[#0E1116] hover:text-[#C4622D] dark:text-[#F7F5F1]"
                        >
                          {p.title}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#6E6A60] dark:text-[#A39D91]">{p.locality}</td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-[#0E1116] dark:text-[#F7F5F1]">
                        {formatINR(p.price, p.listingType)}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-[#6E6A60] dark:text-[#A39D91]">
                        {p.viewsCount}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#5A6C56] dark:text-[#9AB095]">{p.status}</td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => pauseListing(p)}
                          className="text-xs font-medium text-[#C4622D] hover:underline"
                        >
                          {p.status === 'PAUSED' ? 'Resubmit' : 'Pause'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'visits' && (
            <div className="space-y-4">
              {visits.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-col justify-between gap-4 rounded-[20px] border border-[#E4E0D9] bg-[#FFFEFC] p-5 sm:flex-row sm:items-center dark:border-[#242933] dark:bg-[#151921]"
                >
                  <div>
                    <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">
                      {v.status} · {v.mode === 'VIDEO' ? 'Video tour' : 'In person'} · Buyer: {v.customerName}
                    </p>
                    <p className="mt-1 font-display text-lg font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                      {v.propertyTitle}
                    </p>
                    <p className="mt-1 tabular-nums text-xs text-[#6E6A60] dark:text-[#A39D91]">
                      {formatDateTime(v.slotStart)} {v.notes ? `· "${v.notes}"` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {v.status === 'REQUESTED' && (
                      <button
                        type="button"
                        onClick={() => updateVisitStatus(v.id, 'CONFIRMED')}
                        className="rounded-full bg-[#C4622D] px-4 py-2 text-xs font-medium text-[#F7F5F1] hover:bg-[#A85022]"
                      >
                        Confirm
                      </button>
                    )}
                    {v.status === 'CONFIRMED' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openCheckinModal(v)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#6F7F6B] px-4 py-2 text-xs font-medium text-[#F7F5F1] hover:bg-[#5D6D59]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Geo check-in</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateVisitStatus(v.id, 'COMPLETED')}
                          className="rounded-full border border-[#E4E0D9] px-4 py-2 text-xs font-medium text-[#0E1116] hover:border-[#6F7F6B] dark:border-[#2A303B] dark:text-[#F7F5F1]"
                        >
                          Mark complete
                        </button>
                      </>
                    )}
                    {['REQUESTED', 'CONFIRMED'].includes(v.status) && (
                      <button
                        type="button"
                        onClick={() => updateVisitStatus(v.id, 'CANCELLED')}
                        className="rounded-full border border-[#E4E0D9] px-4 py-2 text-xs font-medium text-[#6E6A60] dark:border-[#2A303B]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'enquiries' && (
            <div className="space-y-4">
              {enquiries.map((e) => (
                <div
                  key={e.id}
                  className="flex flex-col justify-between gap-4 rounded-[20px] border border-[#E4E0D9] bg-[#FFFEFC] p-5 sm:flex-row sm:items-center dark:border-[#242933] dark:bg-[#151921]"
                >
                  <div>
                    <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">
                      {e.customerName} ({e.customerEmail}) · {formatDateTime(e.createdAt)}
                    </p>
                    <p className="mt-1 font-display text-lg font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                      {e.propertyTitle}
                    </p>
                    <p className="mt-1 text-sm text-[#524E45] dark:text-[#C4BEB2]">{e.message}</p>
                  </div>
                  <select
                    value={e.status}
                    onChange={(ev) => updateEnquiryStatus(e.id, ev.target.value as EnquiryStatus)}
                    className="h-9 rounded-xl border border-[#E4E0D9] bg-white px-3 text-xs font-medium text-[#0E1116] dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  >
                    {['NEW', 'ASSIGNED', 'CONTACTED', 'CLOSED', 'LOST'].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}

          {tab === 'analytics' && (
            <div className="rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-6 dark:border-[#242933] dark:bg-[#151921]">
              <h2 className="font-display text-xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                Views across top listings
              </h2>
              <div className="mt-6 h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" stroke="#8A8578" fontSize={12} />
                    <YAxis stroke="#8A8578" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="views" fill="#C4622D" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </div>

      {checkinVisit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1116]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="geo-checkin-title"
        >
          <div className="w-full max-w-lg rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-6 shadow-2xl dark:border-[#2A303B] dark:bg-[#151921]">
            <div className="flex items-start justify-between gap-4 border-b border-[#E4E0D9] pb-4 dark:border-[#242933]">
              <div>
                <p className="text-[11px] font-medium tracking-[0.08em] text-[#6E6A60] uppercase dark:text-[#A39D91]">
                  Verified visit check-in
                </p>
                <h2
                  id="geo-checkin-title"
                  className="mt-1 font-display text-xl font-medium text-[#0E1116] dark:text-[#F7F5F1]"
                >
                  {checkinVisit.propertyTitle}
                </h2>
                <p className="mt-0.5 tabular-nums text-xs text-[#6E6A60] dark:text-[#A39D91]">
                  {formatDateTime(checkinVisit.slotStart)} · Buyer: {checkinVisit.customerName}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close check-in dialog"
                onClick={() => setCheckinVisit(null)}
                className="rounded-full p-1.5 text-[#6E6A60] hover:bg-[#ECE7DE] hover:text-[#0E1116] dark:hover:bg-[#232936]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitCheckin} className="mt-5 space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">
                  Customer 6-digit OTP
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={checkinOtp}
                  onChange={(e) => setCheckinOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter OTP from customer"
                  className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 font-mono text-sm tracking-[0.18em] tabular-nums text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                />
              </label>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">
                    Location coordinates & accuracy
                  </span>
                  <button
                    type="button"
                    onClick={useBrowserGps}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#C4622D] hover:underline"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>Use browser GPS</span>
                  </button>
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-2.5">
                  <input
                    type="number"
                    step="any"
                    required
                    aria-label="Latitude"
                    value={checkinLat}
                    onChange={(e) => setCheckinLat(e.target.value)}
                    placeholder="Lat"
                    className="h-10 rounded-xl border border-[#E4E0D9] bg-white px-3 text-xs tabular-nums text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  />
                  <input
                    type="number"
                    step="any"
                    required
                    aria-label="Longitude"
                    value={checkinLng}
                    onChange={(e) => setCheckinLng(e.target.value)}
                    placeholder="Lng"
                    className="h-10 rounded-xl border border-[#E4E0D9] bg-white px-3 text-xs tabular-nums text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  />
                  <input
                    type="number"
                    min="0"
                    max="5000"
                    required
                    aria-label="Accuracy in meters"
                    value={checkinAccuracy}
                    onChange={(e) => setCheckinAccuracy(e.target.value)}
                    placeholder="Acc (m)"
                    className="h-10 rounded-xl border border-[#E4E0D9] bg-white px-3 text-xs tabular-nums text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#0E1116] dark:text-[#F7F5F1]">
                <input
                  type="checkbox"
                  checked={hasFlatNumberPhoto}
                  onChange={(e) => setHasFlatNumberPhoto(e.target.checked)}
                  className="h-4 w-4 rounded border-[#E4E0D9] accent-[#C4622D]"
                />
                <span>Includes clear flat/door number photo (allows up to 250m GPS tolerance)</span>
              </label>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">
                    3 distinct verification photo SHA-256 hashes
                  </span>
                  <label className="cursor-pointer text-xs font-medium text-[#C4622D] hover:underline">
                    <span>Hash photos</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoFiles}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="mt-1.5 space-y-2">
                  {[0, 1, 2].map((idx) => (
                    <input
                      key={idx}
                      type="text"
                      required
                      value={photoHashes[idx]}
                      onChange={(e) => {
                        const next = [...photoHashes];
                        next[idx] = e.target.value;
                        setPhotoHashes(next);
                      }}
                      placeholder={`Photo ${idx + 1} SHA-256 hash`}
                      className="h-9 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 font-mono text-[11px] text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                    />
                  ))}
                </div>
              </div>

              {checkinStatus && (
                <div
                  className={cn(
                    'rounded-2xl border px-3.5 py-2.5 text-xs',
                    checkinStatus.ok
                      ? 'border-[#6F7F6B]/40 bg-[#6F7F6B]/10 text-[#495A45] dark:text-[#B5CBB0]'
                      : 'border-[#A63A2B]/40 bg-[#A63A2B]/10 text-[#A63A2B] dark:text-[#E89B91]',
                  )}
                >
                  {checkinStatus.rejectReason && (
                    <span className="mr-2 font-mono font-semibold">{checkinStatus.rejectReason}</span>
                  )}
                  <span>{checkinStatus.message}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCheckinVisit(null)}
                  className="rounded-full border border-[#E4E0D9] px-4 py-2 text-xs font-medium text-[#6E6A60] dark:border-[#2A303B] dark:text-[#A39D91]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={checkinSubmitting}
                  className="rounded-full bg-[#C4622D] px-5 py-2 text-xs font-medium text-[#F7F5F1] hover:bg-[#A85022] disabled:opacity-50"
                >
                  {checkinSubmitting ? 'Verifying...' : 'Verify & complete visit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
