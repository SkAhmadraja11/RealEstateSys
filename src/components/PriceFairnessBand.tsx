import type { PriceInsight } from '../types/domain';

const LABEL_MAP: Record<string, string> = {
  GREAT_DEAL: 'Great deal',
  BELOW_MARKET: 'Below market',
  FAIR_PRICE: 'Fair price',
  ABOVE_MARKET: 'Above market',
  OVERPRICED: 'Above median range',
};

export function PriceFairnessBand({ insight }: { insight: PriceInsight | null }) {
  // Per spec A1: Render nothing when unavailable
  if (!insight || !insight.available || !insight.band || !insight.subjectPsf || !insight.medianPsf) {
    return null;
  }

  const { p25, p50, p75 } = insight.band;
  const minBound = Math.min(p25 * 0.85, insight.subjectPsf * 0.94);
  const maxBound = Math.max(p75 * 1.15, insight.subjectPsf * 1.06);
  const span = Math.max(1, maxBound - minBound);
  const pct = (val: number) => `${Math.max(2, Math.min(98, ((val - minBound) / span) * 100))}%`;

  const delta = insight.deltaPct ?? 0;
  const absDelta = Math.abs(delta).toFixed(0);
  const comparison =
    delta < -1
      ? `${absDelta}% below`
      : delta > 1
      ? `${absDelta}% above`
      : 'in line with';
  const scopeLabel =
    insight.scope === 'CITY'
      ? `${insight.locality} ${insight.bhk ? `${insight.bhk}BHK ` : ''}city median`
      : `${insight.locality} ${insight.bhk ? `${insight.bhk}BHK ` : ''}median`;

  return (
    <section className="rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-6 dark:border-[#242933] dark:bg-[#151921]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">
          Price fairness estimate
        </h2>
        <span className="text-xs font-medium text-[#C4622D]">
          {LABEL_MAP[insight.label || 'FAIR_PRICE'] || 'Fair price'}
        </span>
      </div>

      <p className="mt-2 text-sm text-[#524E45] dark:text-[#C4BEB2]">
        <span className="tabular-nums font-medium text-[#0E1116] dark:text-[#F7F5F1]">
          ₹{insight.subjectPsf.toLocaleString('en-IN')}/sqft
        </span>{' '}
        — {comparison} the {scopeLabel}, based on{' '}
        <span className="tabular-nums">{insight.sampleSize}</span> recent listings.
      </p>

      {/* Band visualization */}
      <div className="mt-6">
        <div className="relative h-2.5 w-full rounded-full bg-[#ECE7DE] dark:bg-[#232936]">
          <div
            className="absolute top-0 h-full rounded-full bg-[#6F7F6B]/40 dark:bg-[#6F7F6B]/55"
            style={{
              left: pct(p25),
              width: `calc(${pct(p75)} - ${pct(p25)})`,
            }}
          />
          <div
            className="absolute -top-1 h-4 w-0.5 bg-[#0E1116]/60 dark:bg-[#F7F5F1]/60"
            style={{ left: pct(p50) }}
            title={`Median: ₹${p50.toLocaleString('en-IN')}/sqft`}
          />
          <div
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FFFEFC] bg-[#C4622D] shadow-sm dark:border-[#151921]"
            style={{ left: pct(insight.subjectPsf) }}
            title={`This listing: ₹${insight.subjectPsf.toLocaleString('en-IN')}/sqft`}
          />
        </div>

        <div className="mt-3 flex justify-between text-[11px] tabular-nums text-[#6E6A60] dark:text-[#A39D91]">
          <span>25th: ₹{p25.toLocaleString('en-IN')}</span>
          <span>Median: ₹{p50.toLocaleString('en-IN')}</span>
          <span>75th: ₹{p75.toLocaleString('en-IN')}</span>
        </div>
      </div>

      <p className="mt-4 text-[11px] text-[#8A8578]">
        Market estimate over a {insight.windowDays}-day window — not a certified property valuation.
      </p>
    </section>
  );
}
