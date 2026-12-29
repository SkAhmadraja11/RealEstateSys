import { Mail, Phone, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AgentScoreBadge } from '../components/AgentScoreBadge';
import { PropertyCard } from '../components/PropertyCard';
import { useRouter } from '../context/RouterContext';
import { apiFetch } from '../lib/api';
import { getInitials } from '../lib/format';
import type { Property, PublicUser } from '../types/domain';

export function AgentProfilePage({ id }: { id: string }) {
  const { navigate } = useRouter();
  const [agent, setAgent] = useState<PublicUser | null>(null);
  const [listings, setListings] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ agent: PublicUser; listings: Property[] }>(`/api/v1/agents/${id}`)
      .then((res) => {
        setAgent(res.agent);
        setListings(res.listings);
      })
      .catch(() => setAgent(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-12">
        <div className="h-44 animate-pulse rounded-[24px] bg-[#ECE7DE] dark:bg-[#1A1F28]" />
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#0E1116] dark:text-[#F7F5F1]">Advisor not found</h1>
        <button
          type="button"
          onClick={() => navigate('/agents')}
          className="mt-5 rounded-full bg-[#C4622D] px-6 py-2 text-sm font-medium text-[#F7F5F1]"
        >
          View all advisors
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F5F1] py-12 dark:bg-[#0E1116]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-8 dark:border-[#242933] dark:bg-[#151921]">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#ECE7DE] font-display text-2xl font-medium text-[#0E1116] dark:bg-[#232936] dark:text-[#F7F5F1]">
              {getInitials(agent.fullName)}
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-3xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
                  {agent.fullName}
                </h1>
                <AgentScoreBadge snapshot={agent.scoreSnapshot} />
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5A6C56] dark:text-[#9AB095]">
                  <ShieldCheck className="h-3.5 w-3.5" /> KYC Verified
                </span>
              </div>
              <p className="mt-1 text-sm text-[#6E6A60] dark:text-[#A39D91]">
                {agent.agencyName} · <span className="font-mono text-xs">{agent.reraId}</span>
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#524E45] dark:text-[#C4BEB2]">{agent.bio}</p>
              <div className="mt-4 flex flex-wrap gap-5 text-xs text-[#6E6A60] dark:text-[#A39D91]">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="h-3.5 w-3.5" /> {agent.phone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" /> {agent.email}
                </span>
              </div>
            </div>
          </div>
        </div>

        <h2 className="mt-12 font-display text-2xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
          Active portfolio ({listings.length})
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {listings.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </div>
    </div>
  );
}
