/**
 * Centralized UI Copy & Localization Foundation
 * Default locale: en-US (America/New_York, USD).
 * Prepared for future fr-FR and ar (RTL) language packs.
 */
export type SupportedLocale = 'en-US' | 'fr' | 'ar';

export const LOCALE_META: Record<SupportedLocale, { label: string; dir: 'ltr' | 'rtl' }> = {
  'en-US': { label: 'English (US)', dir: 'ltr' },
  fr: { label: 'Français (Planned)', dir: 'ltr' },
  ar: { label: 'العربية (Planned)', dir: 'rtl' },
};

export const MESSAGES = {
  'en-US': {
    brand: 'Liberty Ride',
    demoMode: 'Demo Mode',
    offlineBanner: 'You are offline — showing saved static view. Changes require connectivity.',
    installApp: 'Install App',
    installIOS: 'Install on iPhone / iPad',
    nav: {
      home: 'Home',
      bookings: 'Bookings',
      dispatch: 'Dispatch',
      fleet: 'Fleet',
      more: 'More',
      newRequest: 'New Request',
      history: 'History',
      account: 'Account',
      myTrips: 'My Trips',
      availability: 'Availability',
      earnings: 'Earnings',
      profile: 'Profile',
      vehicles: 'Vehicles',
      drivers: 'Drivers',
      assignments: 'Assignments',
    },
    booking: {
      submitRequest: 'Submit request',
      saveBooking: 'Save booking',
      next: 'Continue',
      back: 'Back',
    },
  },
} as const;
