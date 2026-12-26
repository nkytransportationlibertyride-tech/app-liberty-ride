import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../lib/pwa/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-950"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700" />
      <span>You are offline. Showing cached app shell — live updates will resume when reconnected.</span>
    </div>
  );
}
