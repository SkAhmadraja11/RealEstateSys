import { useEffect, useState } from 'react';
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { apiFetch } from '../lib/api';
import { cn, formatDateTime, formatINR } from '../lib/format';
import type { AuditLog, DomainEvent, Enquiry, Property, PublicUser, ServiceHealth, Visit } from '../types/domain';

interface AdminOverview {
  metrics: {
    users: number;
    activeProperties: number;
    pendingModeration: number;
    enquiries: number;
    visits: number;
    confirmedVisits: number;
    totalViews: number;
  };
  funnel: Array<{ stage: string; count: number }>;
  monthlyRevenue: Array<{ month: string; brokerage: number; featured: number }>;
  health: {
    status: string;
    supabase: { configured: boolean; mode: string; hasUrl: boolean; hasServiceKey: boolean };
    services: ServiceHealth[];
  };
  recentEnquiries: Enquiry[];
  recentVisits: Visit[];
  events: DomainEvent[];
  auditLogs: AuditLog[];
}

export function AdminPage() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const [tab, setTab] = useState<'overview' | 'moderation' | 'feed' | 'users' | 'health'>('overview');

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadAll = () => {
    if (!user || user.role !== 'ADMIN') return;
    Promise.all([
      apiFetch<AdminOverview>('/api/v1/admin/overview'),
      apiFetch<{ properties: Property[] }>('/api/v1/dashboard/properties'),
      apiFetch<{ users: PublicUser[] }>('/api/v1/admin/users'),
    ])
      .then(([ov, propRes, userRes]) => {
        setOverview(ov);
        setProperties(propRes.properties);
        setUsers(userRes.users);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load admin console.'));
  };

  useEffect(() => {
    loadAll();
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">Admin Operations</h1>
        <p className="mt-2 text-sm text-[#6E6A60] dark:text-[#A39D91]">
          Sign in with an administrator account to access moderation, live feeds, and service health.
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

  const moderate = async (id: string, status: 'ACTIVE' | 'PAUSED' | 'REJECTED') => {
    await apiFetch(`/api/v1/admin/properties/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadAll();
  };

  return (
    <div className="min-h-screen bg-[#F7F5F1] py-10 dark:bg-[#0E1116]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="border-b border-[#E4E0D9] pb-6 dark:border-[#242933]">
          <p className="text-xs text-[#6E6A60] dark:text-[#A39D91]">Operations & Governance</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
            PeacEstate Admin Console
          </h1>
        </div>

        {overview && (
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              ['Registered users', overview.metrics.users],
              ['Active listings', overview.metrics.activeProperties],
              ['Pending review', overview.metrics.pendingModeration],
              ['Visits & enquiries', `${overview.metrics.visits} / ${overview.metrics.enquiries}`],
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
        )}

        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#E4E0D9] pb-4 dark:border-[#242933]">
          {(
            [
              ['overview', 'Analytics'],
              ['moderation', 'Moderation queue'],
              ['feed', 'Live feed & events'],
              ['users', 'Users'],
              ['health', 'Service health'],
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

        {overview && tab === 'overview' && (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-6 dark:border-[#242933] dark:bg-[#151921]">
              <h2 className="font-display text-xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                Revenue trajectory (₹ Lakhs)
              </h2>
              <div className="mt-5 h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={overview.monthlyRevenue}>
                    <XAxis dataKey="month" stroke="#8A8578" fontSize={12} />
                    <YAxis stroke="#8A8578" fontSize={12} />
                    <Tooltip />
                    <Line type="monotone" dataKey="brokerage" stroke="#C4622D" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="featured" stroke="#6F7F6B" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-6 dark:border-[#242933] dark:bg-[#151921]">
              <h2 className="font-display text-xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                Buyer conversion funnel
              </h2>
              <div className="mt-5 h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview.funnel}>
                    <XAxis dataKey="stage" stroke="#8A8578" fontSize={12} />
                    <YAxis stroke="#8A8578" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#6F7F6B" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {tab === 'moderation' && (
          <div className="mt-6 overflow-x-auto rounded-[20px] border border-[#E4E0D9] bg-[#FFFEFC] dark:border-[#242933] dark:bg-[#151921]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E0D9] text-xs text-[#6E6A60] dark:border-[#242933]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Listing</th>
                  <th className="px-5 py-3.5 font-medium">Locality</th>
                  <th className="px-5 py-3.5 text-right font-medium">Price</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E0D9] dark:divide-[#242933]">
                {properties.slice(0, 20).map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3.5 font-medium text-[#0E1116] dark:text-[#F7F5F1]">{p.title}</td>
                    <td className="px-5 py-3.5 text-xs text-[#6E6A60]">{p.locality}</td>
                    <td className="px-5 py-3.5 text-right tabular-nums">{formatINR(p.price, p.listingType)}</td>
                    <td className="px-5 py-3.5 text-xs">{p.status}</td>
                    <td className="px-5 py-3.5 text-right space-x-3">
                      <button
                        type="button"
                        onClick={() => moderate(p.id, 'ACTIVE')}
                        className="text-xs font-medium text-[#5A6C56] hover:underline"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => moderate(p.id, 'PAUSED')}
                        className="text-xs font-medium text-[#8A8578] hover:underline"
                      >
                        Pause
                      </button>
                      <button
                        type="button"
                        onClick={() => moderate(p.id, 'REJECTED')}
                        className="text-xs font-medium text-[#A63A2B] hover:underline"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {overview && tab === 'feed' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="font-display text-xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">Live visits & enquiries</h2>
              {overview.recentVisits.map((v) => (
                <div key={v.id} className="rounded-2xl border border-[#E4E0D9] bg-[#FFFEFC] p-4 dark:border-[#242933] dark:bg-[#151921]">
                  <p className="text-xs text-[#C4622D] font-medium">Visit · {v.status}</p>
                  <p className="mt-1 text-sm font-medium text-[#0E1116] dark:text-[#F7F5F1]">{v.propertyTitle}</p>
                  <p className="mt-0.5 text-xs text-[#6E6A60]">{v.customerName} → {v.agentName} · {formatDateTime(v.slotStart)}</p>
                </div>
              ))}
              {overview.recentEnquiries.map((e) => (
                <div key={e.id} className="rounded-2xl border border-[#E4E0D9] bg-[#FFFEFC] p-4 dark:border-[#242933] dark:bg-[#151921]">
                  <p className="text-xs text-[#5A6C56] font-medium">Enquiry · {e.status}</p>
                  <p className="mt-1 text-sm font-medium text-[#0E1116] dark:text-[#F7F5F1]">{e.propertyTitle}</p>
                  <p className="mt-0.5 text-xs text-[#6E6A60]">{e.customerName}: {e.message}</p>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <h2 className="font-display text-xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">peacestate.events stream</h2>
              {overview.events.map((evt) => (
                <div key={evt.eventId} className="rounded-2xl border border-[#E4E0D9] bg-[#FFFEFC] p-4 font-mono text-xs dark:border-[#242933] dark:bg-[#151921]">
                  <div className="flex justify-between text-[#0E1116] dark:text-[#F7F5F1]">
                    <span>{evt.eventType}</span>
                    <span className="text-[#8A8578]">v{evt.version}</span>
                  </div>
                  <p className="mt-1 text-[#6E6A60]">{formatDateTime(evt.occurredAt)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="mt-6 overflow-x-auto rounded-[20px] border border-[#E4E0D9] bg-[#FFFEFC] dark:border-[#242933] dark:bg-[#151921]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E0D9] text-xs text-[#6E6A60] dark:border-[#242933]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Name</th>
                  <th className="px-5 py-3.5 font-medium">Role</th>
                  <th className="px-5 py-3.5 font-medium">Email</th>
                  <th className="px-5 py-3.5 font-medium">KYC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E0D9] dark:divide-[#242933]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 font-medium text-[#0E1116] dark:text-[#F7F5F1]">{u.fullName}</td>
                    <td className="px-5 py-3 text-xs">{u.role}</td>
                    <td className="px-5 py-3 text-xs text-[#6E6A60]">{u.email}</td>
                    <td className="px-5 py-3 text-xs text-[#5A6C56]">{u.kycStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {overview && tab === 'health' && (
          <div className="mt-6 space-y-6">
            <div className="rounded-[20px] border border-[#E4E0D9] bg-[#FFFEFC] p-5 dark:border-[#242933] dark:bg-[#151921]">
              <p className="text-xs text-[#6E6A60]">Supabase integration</p>
              <p className="mt-1 font-display text-xl text-[#0E1116] dark:text-[#F7F5F1]">
                {overview.health.supabase.configured
                  ? `Connected (${overview.health.supabase.mode} key active)`
                  : 'Running local seeded store — add SUPABASE_URL & unmasked SUPABASE_SECRET_KEY in Secrets'}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {overview.health.services.map((svc) => (
                <div
                  key={svc.name}
                  className="rounded-[20px] border border-[#E4E0D9] bg-[#FFFEFC] p-5 dark:border-[#242933] dark:bg-[#151921]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-medium text-[#0E1116] dark:text-[#F7F5F1]">{svc.name}</span>
                    <span className="tabular-nums text-xs text-[#5A6C56]">:{svc.port}</span>
                  </div>
                  <p className="mt-2 text-xs text-[#6E6A60] dark:text-[#A39D91]">{svc.storage}</p>
                  <p className="mt-1 tabular-nums text-[11px] text-[#8A8578]">
                    Status: {svc.status} · {svc.latencyMs}ms
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
