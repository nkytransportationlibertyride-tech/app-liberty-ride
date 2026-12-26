import React, { useState } from 'react';
import {
  Bell,
  Building2,
  CalendarDays,
  Car,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  DollarSign,
  FileBarChart2,
  GitBranch,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Route,
  Search,
  Settings,
  ShieldCheck,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  AppNotification,
  DemoUserSession,
  PortalArea,
} from '../../types/domain';
import { DEMO_ACCOUNTS } from '../../lib/demo/seed';
import { formatDateTimeET, ROLE_LABELS } from '../../lib/validation/rules';
import { LibertyBrandMark } from '../ui/Primitives';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function getPortalNavItems(
  portal: PortalArea,
  counts: { unassigned?: number; pendingApps?: number; newInquiries?: number }
): NavItem[] {
  if (portal === 'ops') {
    return [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'bookings', label: 'Bookings', icon: Route },
      { id: 'dispatch', label: 'Dispatch', icon: GitBranch, badge: counts.unassigned || undefined },
      { id: 'calendar', label: 'Calendar', icon: CalendarDays },
      { id: 'drivers', label: 'Drivers', icon: UserCheck },
      { id: 'vehicles', label: 'Vehicles', icon: Car },
      { id: 'partners', label: 'Fleet Partners', icon: ShieldCheck },
      { id: 'organizations', label: 'Business Clients', icon: Building2 },
      { id: 'applications', label: 'Partner Applications', icon: ClipboardCheck, badge: counts.pendingApps || undefined },
      { id: 'pricing', label: 'Pricing', icon: DollarSign },
      { id: 'inquiries', label: 'Inquiries', icon: MessageSquare, badge: counts.newInquiries || undefined },
      { id: 'reports', label: 'Reports', icon: FileBarChart2 },
      { id: 'team', label: 'Team', icon: Users },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];
  }
  if (portal === 'business') {
    return [
      { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'new-booking', label: 'New Request', icon: Plus },
      { id: 'upcoming', label: 'Upcoming Bookings', icon: Route },
      { id: 'history', label: 'Booking History', icon: History },
      { id: 'profile', label: 'Organization', icon: Building2 },
    ];
  }
  if (portal === 'driver') {
    return [
      { id: 'overview', label: 'My Dashboard', icon: LayoutDashboard },
      { id: 'trips', label: 'My Trips', icon: Route },
      { id: 'upcoming', label: 'Upcoming Trips', icon: CalendarDays },
      { id: 'history', label: 'Trip History', icon: History },
      { id: 'availability', label: 'Availability', icon: Clock },
      { id: 'profile', label: 'Profile', icon: User },
    ];
  }
  return [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'vehicles', label: 'My Vehicles', icon: Car },
    { id: 'drivers', label: 'My Drivers', icon: UserCheck },
    { id: 'trips', label: 'Assigned Trips', icon: Route },
    { id: 'history', label: 'Trip History', icon: History },
    { id: 'profile', label: 'Company Profile', icon: Building2 },
  ];
}

const PORTAL_TITLES: Record<PortalArea, string> = {
  ops: 'Operations Console',
  business: 'Business Client Portal',
  driver: 'Driver Portal',
  fleet: 'Fleet Partner Portal',
};

export function AppShell({
  session,
  activeView,
  navItems,
  notifications,
  dataMode,
  globalSearch,
  onGlobalSearchChange,
  onNavigate,
  onSwitchDemoRole,
  onMarkAllNotificationsRead,
  onOpenNotificationBooking,
  onSignOut,
  onQuickCreateBooking,
  children,
}: {
  session: DemoUserSession;
  activeView: string;
  navItems: NavItem[];
  notifications: AppNotification[];
  dataMode: 'demo' | 'production';
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  onNavigate: (viewId: string) => void;
  onSwitchDemoRole: (account: DemoUserSession) => void;
  onMarkAllNotificationsRead: () => void;
  onOpenNotificationBooking: (bookingId: string) => void;
  onSignOut: () => void;
  onQuickCreateBooking?: () => void;
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const visibleNotifs = notifications.filter(
    (n) =>
      n.targetPortal === 'all' ||
      n.targetPortal === session.portal &&
        (session.portal !== 'business' || !n.targetOrgId || n.targetOrgId === session.organizationId) &&
        (session.portal !== 'fleet' || !n.targetOrgId || n.targetOrgId === session.organizationId) &&
        (session.portal !== 'driver' || !n.targetDriverId || n.targetDriverId === session.driverId)
  );
  const unreadCount = visibleNotifs.filter((n) => !n.read).length;

  const activeLabel = navItems.find((i) => i.id === activeView)?.label ?? 'Dashboard';

  const handleSelectNav = (id: string) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-[#1F2937]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0B172A]/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#0B172A] text-slate-200 border-r border-slate-800/80 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'
        } ${sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[252px]'}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => handleSelectNav('overview')}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
          >
            <LibertyBrandMark className="w-8 h-8 shrink-0" />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-sm font-semibold tracking-tight text-white truncate whitespace-nowrap">
                  Liberty Ride
                </p>
                <p className="text-[11px] text-[#C5A15A] truncate whitespace-nowrap">
                  {PORTAL_TITLES[session.portal]}
                </p>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="p-1.5 text-slate-400 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-0.5" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/8'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}
                </span>
                {!sidebarCollapsed && item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                      active ? 'bg-white/20 text-white' : 'bg-[#C5A15A]/20 text-[#E5C98B]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 shrink-0 space-y-2">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex w-full items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-slate-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {!sidebarCollapsed && <span>Collapse sidebar</span>}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 rounded-md text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0 text-sm">
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap">
                {PORTAL_TITLES[session.portal]}
              </span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-semibold text-[#0B172A] truncate whitespace-nowrap">
                {activeLabel}
              </span>
            </div>
            {dataMode === 'demo' && (
              <span className="hidden md:inline-flex items-center px-2 py-0.5 text-[11px] font-medium bg-[#F7F1E3] text-[#7D5E1E] border border-[#E4D3AE] rounded whitespace-nowrap shrink-0">
                Demo Mode
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {(session.portal === 'ops' || session.portal === 'business') && (
              <div className="relative hidden md:block w-56 lg:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => onGlobalSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && globalSearch.trim()) {
                      onNavigate(session.portal === 'ops' ? 'bookings' : 'upcoming');
                    }
                  }}
                  placeholder="Search bookings, guests..."
                  aria-label="Search bookings"
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-[#2563EB] transition-colors"
                />
              </div>
            )}

            {onQuickCreateBooking && (
              <button
                type="button"
                onClick={onQuickCreateBooking}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#2563EB] rounded-md hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Booking</span>
              </button>
            )}

            {/* Notifications popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative p-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 text-[10px] font-mono font-semibold bg-[#2563EB] text-white rounded-full flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                    <p className="text-sm font-semibold text-[#0B172A]">Notifications</p>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllNotificationsRead}
                        className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {visibleNotifs.length === 0 ? (
                      <p className="px-4 py-6 text-xs text-slate-500 text-center">
                        No notifications for this portal.
                      </p>
                    ) : (
                      visibleNotifs.slice(0, 12).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (n.relatedBookingId) {
                              onOpenNotificationBooking(n.relatedBookingId);
                            }
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                            !n.read ? 'bg-blue-50/40' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[#0B172A]">{n.title}</p>
                            {!n.read && (
                              <span className="text-[10px] font-medium text-[#2563EB] shrink-0">
                                New
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                          <p className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">
                            {formatDateTimeET(n.createdAt)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500">
                    In-app notifications only · Email/SMS/Vapi disabled in Demo Mode
                  </div>
                </div>
              )}
            </div>

            {/* Profile & Demo Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="Open user menu and demo role switcher"
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <span className="w-8 h-8 rounded-md bg-[#0B172A] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {session.avatarInitials}
                </span>
                <span className="hidden xl:block text-left min-w-0">
                  <span className="block text-xs font-semibold text-[#0B172A] leading-tight truncate max-w-[140px]">
                    {session.fullName}
                  </span>
                  <span className="block text-[11px] text-slate-500 leading-tight truncate max-w-[140px]">
                    {ROLE_LABELS[session.activeRole]}
                  </span>
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-200">
                    <p className="text-sm font-semibold text-[#0B172A]">{session.fullName}</p>
                    <p className="text-xs text-slate-500 truncate">{session.email}</p>
                    <p className="mt-1 text-[11px] font-medium text-[#2563EB]">
                      {ROLE_LABELS[session.activeRole]}
                    </p>
                  </div>

                  {dataMode === 'demo' && (
                    <div className="py-2 border-b border-slate-200">
                      <p className="px-4 pb-1.5 text-[11px] font-semibold text-slate-500">
                        Demo Mode Role Switcher
                      </p>
                      <div className="max-h-60 overflow-y-auto">
                        {DEMO_ACCOUNTS.map((acct) => {
                          const isCurrent = acct.userId === session.userId;
                          return (
                            <button
                              key={acct.userId}
                              type="button"
                              onClick={() => {
                                onSwitchDemoRole(acct);
                                setProfileOpen(false);
                              }}
                              className={`w-full text-left px-4 py-2 text-xs transition-colors flex items-center justify-between cursor-pointer ${
                                isCurrent
                                  ? 'bg-blue-50 text-[#2563EB] font-semibold'
                                  : 'text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <span className="truncate">
                                {acct.fullName} · {ROLE_LABELS[acct.activeRole]}
                              </span>
                              {isCurrent && <span className="text-[10px]">Active</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onSignOut();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Demo Indicator */}
        {dataMode === 'demo' && (
          <div className="md:hidden px-4 py-1.5 bg-[#F7F1E3] border-b border-[#E4D3AE] text-[11px] text-[#7D5E1E] flex items-center justify-between">
            <span>Demo Mode · Fictional Northern KY data</span>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="font-semibold underline cursor-pointer"
            >
              Switch role
            </button>
          </div>
        )}

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
