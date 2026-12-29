import { Bell, LogOut, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PropertyCard } from '../components/PropertyCard';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { apiFetch } from '../lib/api';
import { cn, formatDateTime, formatINR } from '../lib/format';
import type { Enquiry, NotificationItem, Property, SavedSearch, Visit } from '../types/domain';

type AccountTab = 'visits' | 'enquiries' | 'saved' | 'searches' | 'notifications';

export function AccountPage() {
  const { user, logout } = useAuth();
  const { navigate } = useRouter();
  const [tab, setTab] = useState<AccountTab>('visits');

  const [visits, setVisits] = useState<Visit[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [favourites, setFavourites] = useState<Property[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resendingVisitId, setResendingVisitId] = useState<string | null>(null);

  const loadAll = () => {
    if (!user) return;
    Promise.all([
      apiFetch<{ visits: Visit[] }>('/api/v1/visits'),
      apiFetch<{ enquiries: Enquiry[] }>('/api/v1/enquiries'),
      apiFetch<{ properties: Property[] }>('/api/v1/account/favourites'),
      apiFetch<{ savedSearches: SavedSearch[] }>('/api/v1/account/saved-searches'),
      apiFetch<{ notifications: NotificationItem[] }>('/api/v1/notifications'),
    ])
      .then(([v, e, f, s, n]) => {
        setVisits(v.visits);
        setEnquiries(e.enquiries);
        setFavourites(f.properties);
        setSavedSearches(s.savedSearches);
        setNotifications(n.notifications);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load account data.'));
  };

  useEffect(() => {
    loadAll();
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">Sign in to view your account</h1>
        <button
          type="button"
          onClick={() => navigate('/auth/login')}
          className="mt-6 rounded-full bg-[#C4622D] px-6 py-2.5 text-sm font-medium text-[#F7F5F1]"
        >
          Go to sign in
        </button>
      </div>
    );
  }

  const cancelVisit = async (id: string) => {
    setError(null);
    try {
      await apiFetch(`/api/v1/visits/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELLED', cancelReason: 'Cancelled from account page' }),
      });
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel visit.');
    }
  };

  const resendOtp = async (visitId: string) => {
    setError(null);
    setNotice(null);
    setResendingVisitId(visitId);
    try {
      await apiFetch(`/api/v1/visits/${visitId}/resend-otp`, { method: 'POST' });
      setNotice('A fresh 6-digit check-in OTP has been sent.');
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend OTP.');
    } finally {
      setResendingVisitId(null);
    }
  };

  const deleteSavedSearch = async (id: string) => {
    await apiFetch(`/api/v1/account/saved-searches/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const markAllRead = async () => {
    await apiFetch('/api/v1/notifications/read-all', { method: 'POST' });
    loadAll();
  };

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="min-h-screen bg-[#F7F5F1] py-10 dark:bg-[#0E1116]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E4E0D9] pb-6 sm:flex-row sm:items-end dark:border-[#242933]">
          <div>
            <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">
              {user.role} · {user.email}
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
              {user.fullName}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {(user.role === 'AGENT' || user.role === 'OWNER' || user.role === 'ADMIN') && (
              <button
                type="button"
                onClick={() => navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard')}
                className="rounded-full border border-[#E4E0D9] bg-[#FFFEFC] px-4 py-2 text-xs font-medium text-[#0E1116] hover:border-[#C4622D] dark:border-[#2A303B] dark:bg-[#151921] dark:text-[#F7F5F1]"
              >
                Open {user.role === 'ADMIN' ? 'Admin' : 'Dashboard'}
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E0D9] px-4 py-2 text-xs font-medium text-[#6E6A60] hover:text-[#A63A2B] dark:border-[#2A303B] dark:text-[#A39D91]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E4E0D9] pb-4 dark:border-[#242933]">
          {(
            [
              ['visits', `Visits (${visits.length})`],
              ['enquiries', `Enquiries (${enquiries.length})`],
              ['saved', `Saved homes (${favourites.length})`],
              ['searches', `Saved searches (${savedSearches.length})`],
              ['notifications', `Notifications${unreadCount ? ` (${unreadCount})` : ''}`],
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
                  : 'text-[#6E6A60] hover:text-[#0E1116] dark:text-[#A39D91] dark:hover:text-[#F7F5F1]',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {error && <p className="mt-4 text-xs font-medium text-[#A63A2B]">{error}</p>}
        {notice && <p className="mt-4 text-xs font-medium text-[#5A6C56] dark:text-[#9AB095]">{notice}</p>}

        <div className="mt-8">
          {tab === 'visits' && (
            <div className="space-y-4">
              {visits.length === 0 ? (
                <p className="text-sm text-[#6E6A60] dark:text-[#A39D91]">
                  No site visits scheduled yet. Explore homes to book a live slot.
                </p>
              ) : (
                visits.map((v) => {
                  const otpNotif =
                    v.status === 'CONFIRMED'
                      ? notifications.find(
                          (n) => n.template === 'visit.otp' && n.payload.visitId === v.id,
                        )
                      : undefined;
                  const otpCode = otpNotif && typeof otpNotif.payload.otp === 'string' ? otpNotif.payload.otp : null;
                  const otpExpiry =
                    otpNotif && typeof otpNotif.payload.expiresAt === 'string'
                      ? otpNotif.payload.expiresAt
                      : v.otpExpiresAt || null;

                  return (
                    <div
                      key={v.id}
                      className="flex flex-col justify-between gap-4 rounded-[20px] border border-[#E4E0D9] bg-[#FFFEFC] p-5 sm:flex-row sm:items-center dark:border-[#242933] dark:bg-[#151921]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">
                          {v.propertyLocality} · {v.mode === 'VIDEO' ? 'Video tour' : 'In person'} · {v.status}
                          {v.checkinCompletedAt ? ' · Verified complete' : ''}
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate(`/property/${v.propertySlug}`)}
                          className="mt-1 text-left font-display text-xl font-medium text-[#0E1116] hover:text-[#C4622D] dark:text-[#F7F5F1]"
                        >
                          {v.propertyTitle}
                        </button>
                        <p className="mt-1 tabular-nums text-xs text-[#6E6A60] dark:text-[#A39D91]">
                          {formatDateTime(v.slotStart)} · Advisor: {v.agentName}
                          {v.checkinDistanceM != null ? ` · Checked in ${v.checkinDistanceM}m from pin` : ''}
                        </p>
                        {v.status === 'CONFIRMED' && (
                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#E4E0D9] pt-3 dark:border-[#242933]">
                            {otpCode ? (
                              <p className="text-xs text-[#0E1116] dark:text-[#F7F5F1]">
                                Check-in OTP:{' '}
                                <span className="font-mono text-sm font-semibold tracking-[0.14em] tabular-nums text-[#C4622D]">
                                  {otpCode}
                                </span>
                                {otpExpiry && (
                                  <span className="ml-2 text-[11px] text-[#6E6A60] dark:text-[#A39D91]">
                                    Expires {formatDateTime(otpExpiry)}
                                  </span>
                                )}
                              </p>
                            ) : (
                              <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">
                                Check-in OTP ready via SMS.
                              </p>
                            )}
                            <button
                              type="button"
                              disabled={resendingVisitId === v.id}
                              onClick={() => resendOtp(v.id)}
                              className="text-xs font-medium text-[#C4622D] hover:underline disabled:opacity-50"
                            >
                              {resendingVisitId === v.id ? 'Sending...' : 'Resend OTP'}
                            </button>
                          </div>
                        )}
                      </div>
                      {['REQUESTED', 'CONFIRMED', 'RESCHEDULED'].includes(v.status) && (
                        <button
                          type="button"
                          onClick={() => cancelVisit(v.id)}
                          className="shrink-0 rounded-full border border-[#E4E0D9] px-4 py-2 text-xs font-medium text-[#6E6A60] hover:border-[#A63A2B] hover:text-[#A63A2B] dark:border-[#2A303B]"
                        >
                          Cancel visit
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'enquiries' && (
            <div className="space-y-4">
              {enquiries.length === 0 ? (
                <p className="text-sm text-[#6E6A60] dark:text-[#A39D91]">No enquiries submitted yet.</p>
              ) : (
                enquiries.map((e) => (
                  <div
                    key={e.id}
                    className="rounded-[20px] border border-[#E4E0D9] bg-[#FFFEFC] p-5 dark:border-[#242933] dark:bg-[#151921]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6A60] dark:text-[#A39D91]">
                      <span>{e.status} · Advisor: {e.agentName}</span>
                      <span className="tabular-nums">{formatDateTime(e.createdAt)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/property/${e.propertySlug}`)}
                      className="mt-1 font-display text-lg font-medium text-[#0E1116] hover:text-[#C4622D] dark:text-[#F7F5F1]"
                    >
                      {e.propertyTitle}
                    </button>
                    <p className="mt-2 text-sm text-[#524E45] dark:text-[#C4BEB2]">{e.message}</p>
                    {e.budget && (
                      <p className="mt-2 tabular-nums text-xs text-[#6E6A60] dark:text-[#A39D91]">
                        Budget: {formatINR(e.budget)}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'saved' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {favourites.length === 0 ? (
                <p className="text-sm text-[#6E6A60] dark:text-[#A39D91]">No saved homes yet.</p>
              ) : (
                favourites.map((p) => <PropertyCard key={p.id} property={p} />)
              )}
            </div>
          )}

          {tab === 'searches' && (
            <div className="space-y-3">
              {savedSearches.length === 0 ? (
                <p className="text-sm text-[#6E6A60] dark:text-[#A39D91]">No saved searches yet.</p>
              ) : (
                savedSearches.map((s) => {
                  const qs = new URLSearchParams(s.queryParams).toString();
                  return (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-4 rounded-[20px] border border-[#E4E0D9] bg-[#FFFEFC] p-5 dark:border-[#242933] dark:bg-[#151921]"
                    >
                      <button
                        type="button"
                        onClick={() => navigate(`/search?${qs}`)}
                        className="text-left text-sm font-medium text-[#0E1116] hover:text-[#C4622D] dark:text-[#F7F5F1]"
                      >
                        {s.label}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete saved search"
                        onClick={() => deleteSavedSearch(s.id)}
                        className="p-2 text-[#6E6A60] hover:text-[#A63A2B]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-4">
              {notifications.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-xs font-medium text-[#C4622D] hover:underline"
                  >
                    Mark all as read
                  </button>
                </div>
              )}
              {notifications.length === 0 ? (
                <p className="text-sm text-[#6E6A60] dark:text-[#A39D91]">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      'flex items-start gap-3 rounded-[20px] border p-4',
                      n.readAt
                        ? 'border-[#E4E0D9] bg-[#FFFEFC] opacity-75 dark:border-[#242933] dark:bg-[#151921]'
                        : 'border-[#C4622D]/40 bg-[#FFFEFC] dark:border-[#C4622D]/40 dark:bg-[#151921]',
                    )}
                  >
                    <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#C4622D]" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-[#0E1116] dark:text-[#F7F5F1]">{n.title}</p>
                        <span className="tabular-nums text-[11px] text-[#6E6A60] dark:text-[#A39D91]">
                          {n.channel} · {formatDateTime(n.sentAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#6E6A60] dark:text-[#A39D91]">{n.body}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
