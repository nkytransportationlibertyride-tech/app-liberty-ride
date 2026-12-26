import { getSupabaseConfigStatus } from '../supabase/client';

/**
 * Production Supabase Repository Adapter.
 *
 * When VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, and VITE_DATA_MODE=production
 * are configured, replace demoRepository calls with authenticated Supabase
 * queries and server-side API / RPC calls obeying Row Level Security.
 *
 * Never execute privileged operations (approval, role assignment, conflict-free
 * dispatch locking) without server-side validation.
 */
export function assertProductionSupabaseConfigured(): { ok: boolean; message: string } {
  const status = getSupabaseConfigStatus();
  if (!status.configured) {
    return {
      ok: false,
      message:
        'Supabase is not configured in this environment. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable production authentication and database sync.',
    };
  }
  return {
    ok: true,
    message: 'Supabase environment variables detected. Production mode ready for connection.',
  };
}
