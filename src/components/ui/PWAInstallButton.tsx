import { useState } from 'react';
import { Download, Share, PlusSquare, CheckCircle2, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../../lib/pwa/usePWAInstall';
import { Modal, buttonPrimaryClass, buttonSecondaryClass } from './Primitives';

interface PWAInstallButtonProps {
  variant?: 'default' | 'compact' | 'card';
  className?: string;
}

export function PWAInstallButton({ variant = 'default', className = '' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className={`flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900 ${className}`}>
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Installed as a standalone app on this device.</span>
        </div>
      );
    }
    return null;
  }

  if (!isInstallable && !isIOS) {
    if (variant === 'card') {
      return (
        <div className={`rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 ${className}`}>
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <p className="text-sm font-medium text-slate-900">Install Liberty Ride App</p>
              <p className="mt-0.5 text-xs text-slate-600">
                Open this app in Chrome, Edge, or Safari on your phone and choose &ldquo;Add to Home Screen&rdquo; for full-screen mobile access.
              </p>
            </div>
          </div>
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <div className={`flex flex-col gap-3 rounded-lg border border-blue-200 bg-blue-50/60 p-4 sm:flex-row sm:items-center sm:justify-between ${className}`}>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B172A] text-white">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Install Liberty Ride</p>
              <p className="text-xs text-slate-600">
                Add to your home screen for fast, full-screen dispatch and trip access.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClick}
            className={`${buttonPrimaryClass} shrink-0`}
          >
            <Download className="h-4 w-4" />
            Install app
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className={`${buttonSecondaryClass} ${variant === 'compact' ? 'w-full justify-center' : ''} ${className}`}
        >
          <Download className="h-4 w-4 text-blue-600" />
          <span>Install app</span>
        </button>
      )}

      {showIOSGuide && (
        <Modal
          title="Install on iPhone or iPad"
          subtitle="Add Liberty Ride to your Home Screen in two taps."
          onClose={() => setShowIOSGuide(false)}
          size="sm"
          footer={
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className={`${buttonPrimaryClass} w-full sm:w-auto`}
            >
              Got it
            </button>
          }
        >
          <ol className="space-y-4 text-sm text-slate-700">
            <li className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono text-xs font-semibold text-slate-800">
                1
              </span>
              <div className="pt-0.5">
                Tap the <strong className="font-semibold text-slate-900">Share</strong> button{' '}
                <Share className="inline h-4 w-4 align-text-bottom text-blue-600" /> in Safari&rsquo;s toolbar.
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono text-xs font-semibold text-slate-800">
                2
              </span>
              <div className="pt-0.5">
                Scroll down and select{' '}
                <strong className="font-semibold text-slate-900">Add to Home Screen</strong>{' '}
                <PlusSquare className="inline h-4 w-4 align-text-bottom text-slate-700" />.
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono text-xs font-semibold text-slate-800">
                3
              </span>
              <div className="pt-0.5">
                Tap <strong className="font-semibold text-slate-900">Add</strong> in the top-right corner to launch Liberty Ride full screen.
              </div>
            </li>
          </ol>
        </Modal>
      )}
    </>
  );
}
