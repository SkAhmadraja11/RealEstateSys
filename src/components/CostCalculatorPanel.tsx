import { ChevronDown, ChevronUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import type { CostEstimate, ListingType } from '../types/domain';

interface CostCalculatorPanelProps {
  propertyId: string;
  listingType: ListingType;
}

export function CostCalculatorPanel({ propertyId, listingType }: CostCalculatorPanelProps) {
  const [open, setOpen] = useState(false);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [tenureYears, setTenureYears] = useState(20);
  const [estimate, setEstimate] = useState<CostEstimate | null>(null);

  useEffect(() => {
    let active = true;
    const qs =
      listingType === 'SALE'
        ? `?downPaymentPct=${downPaymentPct}&tenureYears=${tenureYears}`
        : '';
    apiFetch<CostEstimate>(`/api/v1/properties/${propertyId}/cost-estimate${qs}`)
      .then((res) => {
        if (active) setEstimate(res);
      })
      .catch(() => {
        if (active) setEstimate(null);
      });
    return () => {
      active = false;
    };
  }, [propertyId, listingType, downPaymentPct, tenureYears]);

  if (!estimate) return null;

  return (
    <section className="rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] dark:border-[#242933] dark:bg-[#151921]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 p-6 text-left"
      >
        <div>
          <h2 className="font-display text-xl font-medium text-[#0E1116] dark:text-[#F7F5F1]">
            {listingType === 'RENT' ? 'Total move-in cost' : 'Total cost to buy'}
          </h2>
          <p className="mt-0.5 tabular-nums text-sm text-[#6E6A60] dark:text-[#A39D91]">
            Estimated total: ₹{estimate.total.toLocaleString('en-IN')}
            {estimate.emi ? ` · EMI ~₹${estimate.emi.monthly.toLocaleString('en-IN')}/mo` : ''}
          </p>
        </div>
        {open ? (
          <ChevronUp className="h-5 w-5 shrink-0 text-[#6E6A60]" />
        ) : (
          <ChevronDown className="h-5 w-5 shrink-0 text-[#6E6A60]" />
        )}
      </button>

      {open && (
        <div className="border-t border-[#E4E0D9] p-6 pt-5 dark:border-[#242933]">
          <div className="divide-y divide-[#E4E0D9] dark:divide-[#242933]">
            {estimate.lines.map((line) => (
              <div key={line.key} className="flex items-baseline justify-between py-2.5 text-sm">
                <span className="text-[#524E45] dark:text-[#C4BEB2]">{line.label}</span>
                <span className="tabular-nums font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                  ₹{line.amount.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
            <div className="flex items-baseline justify-between py-3 text-base font-semibold">
              <span className="text-[#0E1116] dark:text-[#F7F5F1]">Total estimated outlay</span>
              <span className="tabular-nums text-[#C4622D]">₹{estimate.total.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {estimate.emi && (
            <div className="mt-5 rounded-2xl border border-[#E4E0D9] bg-[#F7F5F1] p-4 dark:border-[#2A303B] dark:bg-[#0E1116]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                  Home loan EMI ({estimate.emi.ratePct}% p.a.)
                </span>
                <span className="tabular-nums font-display text-2xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
                  ₹{estimate.emi.monthly.toLocaleString('en-IN')}/mo
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <div className="flex justify-between text-xs text-[#6E6A60] dark:text-[#A39D91]">
                    <span>Down payment</span>
                    <span className="tabular-nums font-medium text-[#0E1116] dark:text-[#F7F5F1]">
                      {downPaymentPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={5}
                    value={downPaymentPct}
                    onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                    className="mt-2 w-full accent-[#C4622D]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6E6A60] dark:text-[#A39D91]">Tenure</span>
                  <select
                    value={tenureYears}
                    onChange={(e) => setTenureYears(Number(e.target.value))}
                    className="mt-1.5 h-9 w-full rounded-xl border border-[#E4E0D9] bg-white px-2.5 text-xs tabular-nums text-[#0E1116] dark:border-[#2A303B] dark:bg-[#151921] dark:text-[#F7F5F1]"
                  >
                    {[5, 10, 15, 20, 25, 30].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr} years
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <p className="mt-3 tabular-nums text-[11px] text-[#6E6A60] dark:text-[#A39D91]">
                Loan principal: ₹{estimate.emi.principal.toLocaleString('en-IN')}
              </p>
            </div>
          )}

          <div className="mt-4 space-y-1 text-[11px] text-[#8A8578]">
            {estimate.assumptions.map((a) => (
              <p key={a}>{a}</p>
            ))}
            <p className="pt-1">{estimate.disclaimer}</p>
          </div>
        </div>
      )}
    </section>
  );
}
