import { useState } from 'react';
import type { AgentScoreSnapshot } from '../types/domain';
import { cn } from '../lib/format';

export function AgentScoreBadge({ snapshot }: { snapshot?: AgentScoreSnapshot }) {
  const [open, setOpen] = useState(false);

  if (!snapshot) return null;
  const hasCount =
    snapshot.counts.enquiries > 0 || snapshot.counts.visitsEvaluated > 0 || snapshot.counts.ratings > 0;
  if (!hasCount) return null;

  const toneClass =
    snapshot.tier === 'ELITE'
      ? 'text-[#C4622D]'
      : snapshot.tier === 'TRUSTED'
      ? 'text-[#5A6C56] dark:text-[#9AB095]'
      : snapshot.tier === 'STANDARD'
      ? 'text-[#6E6A60] dark:text-[#A39D91]'
      : 'text-[#8A5A44] dark:text-[#D19D86]';

  const summary = `Replies in ~${snapshot.responseMedianMin} min · ${snapshot.noShowRate}% no-shows · ${snapshot.avgRating} from ${snapshot.counts.ratings} ratings`;

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onClick={(e) => {
        e.stopPropagation();
        setOpen((v) => !v);
      }}
    >
      <span
        tabIndex={0}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className={cn(
          'cursor-help text-[11px] font-semibold tracking-[0.06em] uppercase focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C4622D]',
          toneClass,
        )}
      >
        {snapshot.tier}
      </span>

      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-0 z-30 mb-2 w-64 rounded-2xl border border-[#E4E0D9] bg-[#FFFEFC] p-3 text-left text-xs font-normal leading-relaxed text-[#0E1116] shadow-lg dark:border-[#2C3340] dark:bg-[#171B22] dark:text-[#F7F5F1]"
        >
          <span className="block font-medium">
            {snapshot.tier} advisor · Score <span className="tabular-nums">{snapshot.finalScore}</span>
          </span>
          <span className="mt-1 block tabular-nums text-[11px] text-[#6E6A60] dark:text-[#A39D91]">
            {summary}
          </span>
        </span>
      )}
    </span>
  );
}
