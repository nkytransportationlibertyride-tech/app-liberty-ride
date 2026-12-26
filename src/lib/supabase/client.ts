export interface SupabaseConfigStatus {
  configured: boolean;
  urlPresent: boolean;
  anonKeyPresent: boolean;
  dataMode: 'demo' | 'production';
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const url = import.meta.env.VITE_SUPABASE_URL ?? '';
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
  const explicitMode = import.meta.env.VITE_DATA_MODE ?? 'demo';
  const configured = Boolean(url.trim() && anonKey.trim());

  return {
    configured,
    urlPresent: Boolean(url.trim()),
    anonKeyPresent: Boolean(anonKey.trim()),
    dataMode: configured && explicitMode === 'production' ? 'production' : 'demo',
  };
}
