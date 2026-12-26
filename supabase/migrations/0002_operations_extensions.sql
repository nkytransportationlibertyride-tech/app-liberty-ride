-- 0002_operations_extensions.sql
-- Pricing rules, notifications, invitations, and strict Row Level Security policies.

create table if not exists public.pricing_rules (
  id uuid primary key default gen_random_uuid(),
  vehicle_category text not null unique check (vehicle_category in ('sedan', 'suv', 'minivan', 'passenger_van')),
  label text not null,
  base_fare_cents integer not null check (base_fare_cents >= 0),
  per_mile_cents integer not null check (per_mile_cents >= 0),
  hourly_rate_cents integer not null check (hourly_rate_cents >= 0),
  airport_transfer_flat_cents integer not null check (airport_transfer_flat_cents >= 0),
  additional_stop_cents integer not null default 2000,
  waiting_minute_cents integer not null default 125,
  partner_payout_percent integer not null default 70 check (partner_payout_percent between 0 and 100),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  category text not null,
  target_profile_id uuid references public.profiles (id) on delete cascade,
  target_organization_id uuid references public.organizations (id) on delete cascade,
  related_booking_id uuid references public.bookings (id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null check (role in ('business_admin', 'business_booker', 'business_viewer', 'fleet_partner_admin', 'dispatcher', 'operations_manager')),
  token_hash text not null,
  invited_by uuid references public.profiles (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- Security helper functions
create or replace function public.is_platform_staff()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and is_active = true
      and platform_role in ('super_admin', 'operations_manager', 'dispatcher')
  );
$$;

create or replace function public.is_org_member(target_org uuid)
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = target_org
      and profile_id = auth.uid()
      and status = 'active'
  );
$$;

-- Enable RLS on all exposed application tables
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.drivers enable row level security;
alter table public.vehicles enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_locations enable row level security;
alter table public.dispatch_offers enable row level security;
alter table public.booking_assignments enable row level security;
alter table public.booking_status_history enable row level security;
alter table public.partner_applications enable row level security;
alter table public.customer_inquiries enable row level security;
alter table public.pricing_rules enable row level security;
alter table public.notifications enable row level security;
alter table public.organization_invitations enable row level security;

-- Profiles: users read own profile; cannot modify platform_role via client update
create policy "profiles_select_self_or_staff" on public.profiles
  for select using (id = auth.uid() or public.is_platform_staff());

create policy "profiles_update_safe_fields" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and platform_role = (select p.platform_role from public.profiles p where p.id = auth.uid()));

-- Organizations: members read own org; staff manage all
create policy "orgs_select" on public.organizations
  for select using (public.is_platform_staff() or public.is_org_member(id));

create policy "orgs_staff_write" on public.organizations
  for all using (public.is_platform_staff()) with check (public.is_platform_staff());

-- Bookings: business members see own org; drivers see assigned trips; staff see all
create policy "bookings_select" on public.bookings
  for select using (
    public.is_platform_staff()
    or public.is_org_member(organization_id)
    or exists (
      select 1 from public.drivers d
      where d.id = bookings.assigned_driver_id and d.profile_id = auth.uid()
    )
  );

create policy "bookings_business_insert_requested" on public.bookings
  for insert with check (
    public.is_platform_staff()
    or (
      public.is_org_member(organization_id)
      and status = 'requested'
      and assigned_driver_id is null
      and assigned_vehicle_id is null
      and quoted_price_cents is null
    )
  );

create policy "bookings_staff_update" on public.bookings
  for update using (public.is_platform_staff()) with check (public.is_platform_staff());

-- Drivers & Vehicles: partners can submit as pending only; cannot self-approve
create policy "drivers_select" on public.drivers
  for select using (public.is_platform_staff() or profile_id = auth.uid() or public.is_org_member(organization_id));

create policy "drivers_partner_insert_pending" on public.drivers
  for insert with check (
    public.is_platform_staff()
    or (public.is_org_member(organization_id) and status = 'pending' and license_verification = 'pending' and background_check = 'pending')
  );

create policy "vehicles_select" on public.vehicles
  for select using (public.is_platform_staff() or public.is_org_member(organization_id));

create policy "vehicles_partner_insert_pending" on public.vehicles
  for insert with check (
    public.is_platform_staff()
    or (public.is_org_member(organization_id) and status = 'pending' and insurance_verification = 'pending')
  );

-- Partner applications & inquiries: staff only for review
create policy "applications_staff_all" on public.partner_applications
  for all using (public.is_platform_staff()) with check (public.is_platform_staff());

create policy "inquiries_staff_all" on public.customer_inquiries
  for all using (public.is_platform_staff()) with check (public.is_platform_staff());

create policy "pricing_read_authenticated" on public.pricing_rules
  for select using (auth.uid() is not null);

create policy "pricing_staff_write" on public.pricing_rules
  for all using (public.is_platform_staff()) with check (public.is_platform_staff());

create policy "history_select" on public.booking_status_history
  for select using (
    public.is_platform_staff()
    or exists (
      select 1 from public.bookings b
      where b.id = booking_status_history.booking_id
        and (public.is_org_member(b.organization_id) or exists (select 1 from public.drivers d where d.id = b.assigned_driver_id and d.profile_id = auth.uid()))
    )
  );
