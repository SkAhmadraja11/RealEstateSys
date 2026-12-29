import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedMode: 'service' | 'publishable' | 'unconfigured' = 'unconfigured';

export function getSupabaseConfigStatus() {
  const url = process.env.SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();

  const hasValidUrl = Boolean(url && url.startsWith('https://') && !url.includes('your-project-ref'));
  const hasRealSecret = Boolean(secretKey && !secretKey.includes('•') && !secretKey.includes('your-secret'));
  const hasPublishable = Boolean(publishableKey && !publishableKey.includes('your-publishable'));

  return {
    configured: hasValidUrl && (hasRealSecret || hasPublishable),
    mode: hasValidUrl && hasRealSecret ? 'service' : hasValidUrl && hasPublishable ? 'publishable' : 'unconfigured',
    hasUrl: hasValidUrl,
    hasServiceKey: hasRealSecret,
    hasPublishableKey: hasPublishable,
    jwksUrl: process.env.SUPABASE_JWKS_URL?.trim() || null,
  } as const;
}

export function getServerSupabaseClient(): { client: SupabaseClient | null; mode: 'service' | 'publishable' | 'unconfigured' } {
  if (cachedClient) {
    return { client: cachedClient, mode: cachedMode };
  }
  const url = process.env.SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();

  const hasValidUrl = Boolean(url && url.startsWith('https://') && !url.includes('your-project-ref'));
  const hasRealSecret = Boolean(secretKey && !secretKey.includes('•') && !secretKey.includes('your-secret'));
  const hasPublishable = Boolean(publishableKey && !publishableKey.includes('your-publishable'));

  if (!hasValidUrl) {
    return { client: null, mode: 'unconfigured' };
  }

  const key = hasRealSecret ? secretKey! : hasPublishable ? publishableKey! : null;
  if (!key) {
    return { client: null, mode: 'unconfigured' };
  }

  cachedMode = hasRealSecret ? 'service' : 'publishable';
  cachedClient = createClient(url!, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return { client: cachedClient, mode: cachedMode };
}
