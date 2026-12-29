export function formatINR(amount: number, listingType: 'SALE' | 'RENT' = 'SALE'): string {
  if (listingType === 'RENT') {
    return `₹${amount.toLocaleString('en-IN')}/mo`;
  }
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    return `₹${cr.toFixed(cr % 1 === 0 ? 0 : 2)} Cr`;
  }
  if (amount >= 100000) {
    const l = amount / 100000;
    return `₹${l.toFixed(l % 1 === 0 ? 0 : 1)} L`;
  }
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatShortPrice(amount: number, listingType: 'SALE' | 'RENT'): string {
  if (listingType === 'RENT') {
    return `₹${Math.round(amount / 1000)}k`;
  }
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(1)}Cr`;
  }
  return `₹${Math.round(amount / 100000)}L`;
}

export function formatPropertyType(type: string): string {
  const map: Record<string, string> = {
    APARTMENT: 'Apartment',
    VILLA: 'Villa',
    PLOT: 'Plot',
    COMMERCIAL: 'Commercial',
    PG: 'Studio PG',
  };
  return map[type] || type;
}

export function formatFurnishing(val: string): string {
  const map: Record<string, string> = {
    UNFURNISHED: 'Unfurnished',
    SEMI: 'Semi-furnished',
    FURNISHED: 'Furnished',
  };
  return map[val] || val;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
