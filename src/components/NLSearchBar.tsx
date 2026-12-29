import { Search, X } from 'lucide-react';
import { useState } from 'react';
import { apiFetch } from '../lib/api';
import type { NLSearchChip, NLSearchParseResponse } from '../types/domain';

interface NLSearchBarProps {
  onApplyFilters: (patch: Record<string, string | null>) => void;
  onRemoveChip?: (chip: NLSearchChip) => void;
}

export function NLSearchBar({ onApplyFilters, onRemoveChip }: NLSearchBarProps) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [parsed, setParsed] = useState<NLSearchParseResponse | null>(null);

  const buildPatch = (result: NLSearchParseResponse): Record<string, string | null> => {
    const f = result.filters;
    return {
      city: f.city || 'Vijayawada',
      locality: f.locality || null,
      listingType: f.listingType || null,
      propertyType: f.propertyType || null,
      bhk: f.bhk?.length ? String(f.bhk[0]) : null,
      maxPrice: f.maxPrice ? String(f.maxPrice) : null,
      amenities: f.amenities?.length ? f.amenities.join(',') : null,
      q: null,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      const res = await apiFetch<NLSearchParseResponse>('/api/v1/search/parse', {
        method: 'POST',
        body: JSON.stringify({ q: text.trim() }),
      });
      setParsed(res);
      if (!res.needsConfirmation && res.unresolved.length === 0) {
        onApplyFilters(buildPatch(res));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = (chip: NLSearchChip) => {
    if (!parsed) return;
    const nextChips = parsed.chips.filter((c) => !(c.key === chip.key && c.value === chip.value));
    const nextFilters = { ...parsed.filters };
    if (chip.key === 'maxPrice') delete nextFilters.maxPrice;
    if (chip.key === 'bhk') delete nextFilters.bhk;
    if (chip.key === 'listingType') delete nextFilters.listingType;
    if (chip.key === 'propertyType') delete nextFilters.propertyType;
    if (chip.key === 'locality') delete nextFilters.locality;
    if (chip.key === 'amenities') {
      nextFilters.amenities = (nextFilters.amenities || []).filter((a) => a !== chip.value);
    }
    const nextParsed: NLSearchParseResponse = {
      ...parsed,
      filters: nextFilters,
      chips: nextChips,
      confidence: 1,
      needsConfirmation: false,
    };
    setParsed(nextParsed);
    if (onRemoveChip) {
      onRemoveChip(chip);
    } else {
      onApplyFilters(buildPatch(nextParsed));
    }
  };

  const pickLocality = (locName: string) => {
    if (!parsed) return;
    const next: NLSearchParseResponse = {
      ...parsed,
      filters: { ...parsed.filters, locality: locName },
      chips: [...parsed.chips.filter((c) => c.key !== 'locality'), { key: 'locality', label: locName, value: locName }],
      unresolved: [],
      needsConfirmation: false,
      confidence: 1,
    };
    setParsed(next);
    onApplyFilters(buildPatch(next));
  };

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 rounded-2xl border border-[#E4E0D9] bg-[#FFFEFC] p-1.5 pl-4 focus-within:border-[#C4622D] dark:border-[#2A303B] dark:bg-[#151921]"
      >
        <Search className="h-4 w-4 shrink-0 text-[#8A8578]" />
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='Try: "2 bhk apartment under 45L near benz circle"'
          className="h-9 flex-1 bg-transparent text-sm text-[#0E1116] placeholder:text-[#8A8578] focus:outline-none dark:text-[#F7F5F1]"
        />
        <button
          type="submit"
          disabled={busy}
          className="h-9 shrink-0 rounded-xl bg-[#0E1116] px-4 text-xs font-medium text-[#F7F5F1] transition-colors hover:bg-[#C4622D] disabled:opacity-60 dark:bg-[#F7F5F1] dark:text-[#0E1116] dark:hover:bg-[#C4622D] dark:hover:text-[#F7F5F1]"
        >
          {busy ? 'Parsing...' : 'Parse search'}
        </button>
      </form>

      {parsed && (parsed.chips.length > 0 || parsed.unresolved.length > 0 || parsed.needsConfirmation) && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {parsed.chips.map((chip) => (
            <button
              key={`${chip.key}-${chip.value}`}
              type="button"
              onClick={() => handleRemove(chip)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E0D9] bg-[#FFFEFC] px-3 py-1 text-xs font-medium text-[#0E1116] hover:border-[#C4622D] dark:border-[#2A303B] dark:bg-[#151921] dark:text-[#F7F5F1]"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3 text-[#8A8578]" />
            </button>
          ))}

          {parsed.unresolved.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[#8A8578]">Did you mean:</span>
              {parsed.unresolved.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => pickLocality(loc)}
                  className="rounded-full border border-[#C4622D] px-3 py-1 text-xs font-medium text-[#C4622D] hover:bg-[#C4622D] hover:text-[#F7F5F1]"
                >
                  {loc}
                </button>
              ))}
            </div>
          )}

          {parsed.needsConfirmation && (
            <div className="flex items-center gap-2">
              <span className="text-[#8A8578]">
                Low confidence ({Math.round(parsed.confidence * 100)}%) — confirm filters:
              </span>
              <button
                type="button"
                onClick={() => {
                  const confirmed = { ...parsed, needsConfirmation: false, confidence: 1 };
                  setParsed(confirmed);
                  onApplyFilters(buildPatch(confirmed));
                }}
                className="rounded-full bg-[#C4622D] px-3 py-1 text-xs font-medium text-[#F7F5F1]"
              >
                Apply filters
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
