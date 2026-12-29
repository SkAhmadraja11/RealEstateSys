import { useEffect, useState } from 'react';
import { AgentScoreBadge } from '../components/AgentScoreBadge';
import { useRouter } from '../context/RouterContext';
import { apiFetch } from '../lib/api';
import { getInitials } from '../lib/format';
import type { PublicUser } from '../types/domain';

interface AgentListItem extends PublicUser {
  activeListings: number;
  localities: string[];
}

export function AgentsPage() {
  const { navigate } = useRouter();
  const [agents, setAgents] = useState<AgentListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ agents: AgentListItem[] }>('/api/v1/agents')
      .then((res) => setAgents(res.agents))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F5F1] py-12 dark:bg-[#0E1116]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Advisory directory</p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
            Verified Vijayawada advisors
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#6E6A60] dark:text-[#A39D91]">
            Browse AP-RERA registered partners across all fourteen city neighbourhoods. Contact details unlock automatically once you submit an enquiry or book a tour.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-48 animate-pulse rounded-[24px] bg-[#ECE7DE] dark:bg-[#1A1F28]" />
              ))
            : agents.map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => navigate(`/agent/${agent.id}`)}
                  className="flex flex-col rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-6 text-left transition-all hover:-translate-y-1 hover:border-[#C4622D] dark:border-[#242933] dark:bg-[#151921]"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ECE7DE] font-display text-lg font-medium text-[#0E1116] dark:bg-[#232936] dark:text-[#F7F5F1]">
                      {getInitials(agent.fullName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate font-display text-xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                          {agent.fullName}
                        </h2>
                        <AgentScoreBadge snapshot={agent.scoreSnapshot} />
                      </div>
                      <p className="truncate text-xs text-[#6E6A60] dark:text-[#A39D91]">{agent.agencyName}</p>
                    </div>
                  </div>
                  <p className="mt-4 line-clamp-2 text-sm text-[#6E6A60] dark:text-[#A39D91]">{agent.bio}</p>
                  <div className="mt-auto flex items-center justify-between border-t border-[#E4E0D9] pt-4 text-xs dark:border-[#242933]">
                    <span className="font-mono text-[#5A6C56] dark:text-[#9AB095]">{agent.reraId}</span>
                    <span className="tabular-nums font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                      {agent.activeListings} listings
                    </span>
                  </div>
                </button>
              ))}
        </div>
      </div>
    </div>
  );
}
