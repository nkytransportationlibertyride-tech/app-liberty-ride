import { MapPin, Navigation, ExternalLink } from 'lucide-react';

interface MapPreviewCardProps {
  pickupAddress: string;
  dropoffAddress: string;
  pickupDatetimeLabel?: string;
  compact?: boolean;
}

export function buildGoogleMapsDirectionsUrl(pickup: string, dropoff: string) {
  const params = new URLSearchParams({
    api: '1',
    origin: pickup,
    destination: dropoff,
    travelmode: 'driving',
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function MapPreviewCard({
  pickupAddress,
  dropoffAddress,
  pickupDatetimeLabel,
  compact = false,
}: MapPreviewCardProps) {
  const directionsUrl = buildGoogleMapsDirectionsUrl(pickupAddress, dropoffAddress);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className={`relative bg-[#0B172A] ${compact ? 'px-4 py-3.5' : 'px-4 py-4 sm:px-5'}`}>
        {/* Subtle schematic route backdrop — no fake GPS pins or fabricated telemetry */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]"
          viewBox="0 0 400 140"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,105 Q110,95 190,65 T400,32" fill="none" stroke="#60A5FA" strokeWidth="2" strokeDasharray="6 6" />
          <path d="M0,45 Q130,25 220,75 T400,98" fill="none" stroke="#94A3B8" strokeWidth="1" />
          <path d="M80,0 L120,140 M230,0 L205,140 M320,0 L345,140" fill="none" stroke="#64748B" strokeWidth="0.75" />
        </svg>

        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#C5A15A]">
              Route Preview · Northern KY / Cincinnati
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Live embedded maps activate once a Google Maps API key is configured. Use Start Navigation for turn-by-turn routing.
            </p>
          </div>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1D4ED8]"
          >
            <Navigation className="h-4 w-4" />
            <span>Start Navigation</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-80" />
          </a>
        </div>
      </div>

      <div className="divide-y divide-slate-100 px-4 py-2 sm:px-5">
        <div className="flex items-start gap-3 py-2.5">
          <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700">
            <MapPin className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Pickup</span>
              {pickupDatetimeLabel && (
                <span className="font-mono text-xs text-slate-500">{pickupDatetimeLabel}</span>
              )}
            </div>
            <p className="mt-0.5 text-sm font-medium text-slate-900 break-words">{pickupAddress}</p>
          </div>
        </div>

        <div className="flex items-start gap-3 py-2.5">
          <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
            <MapPin className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Dropoff</span>
            <p className="mt-0.5 text-sm font-medium text-slate-900 break-words">{dropoffAddress}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
