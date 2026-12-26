-- supabase/seed.sql
-- Seed default USD pricing rules and Liberty Ride internal organization (idempotent)

insert into public.organizations (name, type, status, contact_person, email, phone, billing_address, website, internal_notes)
values (
  'Liberty Ride Operations',
  'internal',
  'active',
  'Operations Team',
  'ops@nkylibertyride.com',
  '(859) 555-0190',
  'Northern Kentucky / Greater Cincinnati Hub',
  'https://www.nkylibertyride.com',
  'Internal company-operated fleet and dispatch hub.'
)
on conflict do nothing;

insert into public.pricing_rules (
  vehicle_category, label, base_fare_cents, per_mile_cents, hourly_rate_cents,
  airport_transfer_flat_cents, additional_stop_cents, waiting_minute_cents, partner_payout_percent
)
values
  ('sedan', 'Executive Sedan', 7500, 325, 9500, 9800, 2000, 125, 72),
  ('suv', 'Luxury SUV', 9500, 385, 12000, 12800, 2500, 150, 72),
  ('minivan', 'Accessible Minivan', 8800, 350, 10500, 11800, 2000, 125, 74),
  ('passenger_van', 'Executive Passenger Van', 14500, 495, 16500, 21500, 3500, 200, 70)
on conflict (vehicle_category) do nothing;
