import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, ShieldAlert } from 'lucide-react';
import type { DemoUserSession } from '../../types/domain';
import { DEMO_ACCOUNTS } from '../../lib/demo/seed';
import { getSupabaseConfigStatus } from '../../lib/supabase/client';
import { ROLE_LABELS } from '../../lib/validation/rules';
import {
  LibertyBrandMark,
  buttonPrimaryClass,
  buttonSecondaryClass,
  inputClass,
} from '../ui/Primitives';

type AuthView = 'login' | 'forgot' | 'reset' | 'invite' | 'unauthorized';

export function AuthScreens({
  initialView = 'login',
  onEnterDemo,
}: {
  initialView?: AuthView;
  onEnterDemo: (account: DemoUserSession) => void;
}) {
  const [view, setView] = useState<AuthView>(initialView);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [notice, setNotice] = useState<{ type: 'info' | 'error' | 'success'; text: string } | null>(
    null
  );
  const [imgFailed, setImgFailed] = useState(false);

  const supabaseStatus = getSupabaseConfigStatus();

  const handleProductionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setNotice({ type: 'error', text: 'Enter both your email address and password.' });
      return;
    }
    if (!supabaseStatus.configured) {
      setNotice({
        type: 'info',
        text: 'Production authentication requires Supabase credentials (VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY). Use the Demo Mode Access panel on the right to explore all four portals immediately.',
      });
      return;
    }
    setNotice({
      type: 'info',
      text: 'Supabase credentials detected. Connect your backend auth route to complete production sign-in.',
    });
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FA]">
      {/* Left Executive Visual Panel */}
      <div className="hidden lg:flex lg:w-[44%] xl:w-[42%] relative bg-[#0B172A] text-white overflow-hidden flex-col justify-between p-10">
        {!imgFailed && (
          <img
            src="/src/assets/images/login_executive_arrival_1798249385705.jpg"
            alt="Executive SUV arriving at Northern Kentucky riverfront hotel at twilight"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B172A] via-[#0B172A]/65 to-[#0B172A]/50" />

        <div className="relative z-10 flex items-center gap-3">
          <LibertyBrandMark className="w-9 h-9" />
          <div>
            <p className="text-base font-semibold tracking-tight text-white">Liberty Ride</p>
            <p className="text-xs text-[#E5C98B]">Northern KY Transportation LLC</p>
          </div>
        </div>

        <div className="relative z-10 space-y-4 max-w-md">
          <h1 className="text-3xl font-semibold tracking-tight leading-tight text-white">
            B2B Mobility Operating System
          </h1>
          <p className="text-sm leading-relaxed text-slate-200">
            Centralized booking, manual dispatch, hybrid fleet coordination, and partner portals built for hotels, corporate clients, senior living communities, and travel agencies across Greater Cincinnati and Northern Kentucky.
          </p>
          <div className="pt-4 border-t border-white/15 flex items-center gap-6 text-xs text-slate-300">
            <span>CVG Airport Hub</span>
            <span aria-hidden="true">·</span>
            <span>Covington & Florence</span>
            <span aria-hidden="true">·</span>
            <span>Downtown Cincinnati</span>
          </div>
        </div>
      </div>

      {/* Right Authentication & Demo Launcher */}
      <div className="flex-1 flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-14 overflow-y-auto">
        <div className="w-full max-w-2xl mx-auto">
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <LibertyBrandMark className="w-9 h-9" />
            <div>
              <p className="text-base font-semibold text-[#0B172A]">Liberty Ride</p>
              <p className="text-xs text-slate-500">B2B Mobility Platform</p>
            </div>
          </div>

          {view === 'unauthorized' && (
            <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-4">
              <ShieldAlert className="w-8 h-8 text-red-600" />
              <h2 className="text-xl font-semibold text-[#0B172A]">Unauthorized Access</h2>
              <p className="text-sm text-slate-600">
                Your current role does not have permission to view this portal area. Business clients, drivers, and fleet partners can only access their authorized records.
              </p>
              <button
                type="button"
                onClick={() => setView('login')}
                className={buttonPrimaryClass}
              >
                Return to Sign In
              </button>
            </div>
          )}

          {view === 'forgot' && (
            <div className="bg-white border border-slate-200 rounded-lg p-8 max-w-md space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-[#0B172A]">Forgot password</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Enter your account email to request a Supabase password recovery link.
                </p>
              </div>
              {notice && (
                <div className="px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700">
                  {notice.text}
                </div>
              )}
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  setNotice({
                    type: 'info',
                    text: supabaseStatus.configured
                      ? 'Password reset workflow is ready to connect to Supabase Auth.'
                      : 'Supabase Auth is not connected in Demo Mode. No real recovery email was sent.',
                  });
                }}
              >
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">Work email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className={inputClass}
                  />
                </label>
                <button type="submit" className={`${buttonPrimaryClass} w-full`}>
                  Send recovery link
                </button>
              </form>
              <div className="flex items-center justify-between text-xs text-slate-500 pt-2">
                <button type="button" onClick={() => { setNotice(null); setView('login'); }} className="hover:text-[#2563EB] cursor-pointer">
                  Back to sign in
                </button>
                <button type="button" onClick={() => { setNotice(null); setView('reset'); }} className="hover:text-[#2563EB] cursor-pointer">
                  Preview reset screen
                </button>
              </div>
            </div>
          )}

          {view === 'reset' && (
            <div className="bg-white border border-slate-200 rounded-lg p-8 max-w-md space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-[#0B172A]">Reset password</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Choose a new password for your Liberty Ride account.
                </p>
              </div>
              {notice && (
                <div className="px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700">
                  {notice.text}
                </div>
              )}
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  setNotice({
                    type: 'info',
                    text: 'Supabase Auth is not connected in Demo Mode. Password updates require production credentials.',
                  });
                }}
              >
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">New password</span>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className={inputClass}
                  />
                </label>
                <button type="submit" className={`${buttonPrimaryClass} w-full`}>
                  Update password
                </button>
              </form>
              <button type="button" onClick={() => { setNotice(null); setView('login'); }} className="text-xs text-slate-500 hover:text-[#2563EB] cursor-pointer">
                Back to sign in
              </button>
            </div>
          )}

          {view === 'invite' && (
            <div className="bg-white border border-slate-200 rounded-lg p-8 max-w-md space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-[#0B172A]">Accept invitation</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Enter the invitation token issued by a Liberty Ride administrator or your organization admin.
                </p>
              </div>
              {notice && (
                <div className="px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700">
                  {notice.text}
                </div>
              )}
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  setNotice({
                    type: 'info',
                    text: 'Public self-registration for privileged roles is disabled. In production, tokens are verified server-side via Supabase.',
                  });
                }}
              >
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">Invitation code</span>
                  <input
                    type="text"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="LR-INV-..."
                    className={`${inputClass} font-mono`}
                  />
                </label>
                <button type="submit" className={`${buttonPrimaryClass} w-full`}>
                  Verify invitation
                </button>
              </form>
              <button type="button" onClick={() => { setNotice(null); setView('login'); }} className="text-xs text-slate-500 hover:text-[#2563EB] cursor-pointer">
                Back to sign in
              </button>
            </div>
          )}

          {view === 'login' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* Production Sign In Form */}
              <div className="md:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                <div>
                  <h2 className="text-xl font-semibold text-[#0B172A]">Sign in</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Production access · Supabase Auth
                  </p>
                </div>

                {notice && (
                  <div
                    className={`px-3 py-2.5 text-xs rounded-md border ${
                      notice.type === 'error'
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : 'bg-blue-50 border-blue-200 text-blue-800'
                    }`}
                  >
                    {notice.text}
                  </div>
                )}

                <form className="space-y-4" onSubmit={handleProductionSubmit}>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-700">Email address</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@organization.com"
                      className={inputClass}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-700">Password</span>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className={inputClass}
                    />
                  </label>
                  <button type="submit" className={`${buttonPrimaryClass} w-full`}>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Sign in to account</span>
                  </button>
                </form>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => { setNotice(null); setView('forgot'); }}
                    className="hover:text-[#2563EB] cursor-pointer"
                  >
                    Forgot password?
                  </button>
                  <button
                    type="button"
                    onClick={() => { setNotice(null); setView('invite'); }}
                    className="hover:text-[#2563EB] cursor-pointer"
                  >
                    Accept invitation
                  </button>
                </div>

                <p className="text-[11px] leading-relaxed text-slate-500">
                  Public registration cannot create privileged roles. Driver and fleet partner accounts require Liberty Ride approval.
                </p>
              </div>

              {/* Clearly Separated Demo Access Panel */}
              <div className="md:col-span-6 bg-[#0B172A] text-white border border-slate-800 rounded-lg p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium text-[#E5C98B]">
                      Demo Mode Preview
                    </p>
                    <h3 className="mt-0.5 text-base font-semibold text-white">
                      Explore all four portals
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Isolated fictional data for Northern Kentucky &amp; Greater Cincinnati. Changes persist locally in your browser without touching production systems.
                </p>

                <div className="space-y-1.5">
                  {DEMO_ACCOUNTS.map((acct) => (
                    <button
                      key={acct.userId}
                      type="button"
                      onClick={() => onEnterDemo(acct)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-md bg-white/5 hover:bg-white/12 border border-white/10 text-left transition-colors cursor-pointer group"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {ROLE_LABELS[acct.activeRole]}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {acct.fullName} · {acct.portal.toUpperCase()} portal
                        </p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[#E5C98B] shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#C5A15A]" />
                    Supabase: {supabaseStatus.configured ? 'Configured' : 'Not connected'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setView('unauthorized')}
                    className="hover:text-white cursor-pointer"
                  >
                    Access policy
                  </button>
                </div>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-slate-500">
            app.nkylibertyride.com · Separate from public website www.nkylibertyride.com
          </p>
        </div>
      </div>
    </div>
  );
}
