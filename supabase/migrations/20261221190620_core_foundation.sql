-- ============================================================================
-- Migration 001: Core Foundation (White-Label Settings, Profiles/RBAC, Audit Logs)
-- ============================================================================

-- 1. Non-exposed schema for internal security-definer helpers & triggers
create schema if not exists private;
grant usage on schema private to authenticated;

-- 2. Core ENUM types
create type public.user_role as enum (
  'OWNER',
  'SITE_ENGINEER',
  'ACCOUNTANT',
  'PROCUREMENT',
  'CLIENT_VIEWER'
);

create type public.audit_action as enum (
  'CREATE',
  'UPDATE',
  'APPROVE',
  'REJECT',
  'CANCEL',
  'PAY'
);

-- 3. Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 4. Table: public.company_settings (Single-row White-Label configuration)
-- ============================================================================
create table public.company_settings (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  company_name text not null default 'BuildLedger',
  logo_url text,
  primary_color text not null default '#1E3A8A' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  tax_registration_no text,
  commercial_register text,
  default_currency text not null default 'EGP',
  default_vat_rate numeric(5, 2) not null default 14.00 check (default_vat_rate >= 0 and default_vat_rate <= 100),
  default_retention_rate numeric(5, 2) not null default 5.00 check (default_retention_rate >= 0 and default_retention_rate <= 100),
  hide_margins_from_engineers boolean not null default true,
  print_header_text text,
  print_footer_text text,
  license_key text not null default 'DEV-LOCAL-LICENSE',
  updated_at timestamptz not null default now()
);

create trigger company_settings_set_updated_at
  before update on public.company_settings
  for each row
  execute function public.set_updated_at();

-- Seed the initial singleton row for fresh White-Label deployments
insert into public.company_settings (company_name)
values ('BuildLedger')
on conflict (singleton) do nothing;

-- ============================================================================
-- 5. Table: public.profiles (1:1 extension of auth.users with RBAC)
-- ============================================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  role public.user_role not null default 'SITE_ENGINEER',
  max_custody_limit numeric(14, 2) not null default 0 check (max_custody_limit >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_role_idx on public.profiles (role);
create index profiles_is_active_idx on public.profiles (is_active);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- ============================================================================
-- 6. Table: public.audit_logs (Immutable Audit Trail)
-- ============================================================================
create table public.audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  entity_name text not null,
  entity_id uuid not null,
  action public.audit_action not null,
  old_values jsonb,
  new_values jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create index audit_logs_user_id_idx on public.audit_logs (user_id);
create index audit_logs_entity_idx on public.audit_logs (entity_name, entity_id);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);

-- ============================================================================
-- 7. Internal Security & Audit Helper Functions (private schema)
-- ============================================================================

-- Get current authenticated user's role safely (avoids RLS recursion on profiles)
create or replace function private.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.profiles
  where id = (select auth.uid())
  limit 1;
$$;

revoke all on function private.current_user_role() from public, anon;
grant execute on function private.current_user_role() to authenticated;

-- Check if current authenticated user exists and is active
create or replace function private.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and is_active = true
  );
$$;

revoke all on function private.is_active_user() from public, anon;
grant execute on function private.is_active_user() to authenticated;

-- Reusable internal audit logger (called only by triggers / trusted RPCs)
create or replace function private.write_audit_log(
  p_entity_name text,
  p_entity_id uuid,
  p_action public.audit_action,
  p_old_values jsonb default null,
  p_new_values jsonb default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  -- Only record user_id if the user already has a profile row
  select p.id
  into v_user_id
  from public.profiles p
  where p.id = (select auth.uid());

  insert into public.audit_logs (
    user_id,
    entity_name,
    entity_id,
    action,
    old_values,
    new_values
  )
  values (
    v_user_id,
    p_entity_name,
    p_entity_id,
    p_action,
    p_old_values,
    p_new_values
  );
end;
$$;

revoke all on function private.write_audit_log(text, uuid, public.audit_action, jsonb, jsonb) from public, anon, authenticated;

-- Prevent any UPDATE or DELETE on audit_logs (enforces immutability at DB level)
create or replace function private.prevent_audit_log_mutation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'audit_logs is immutable and cannot be modified or deleted';
end;
$$;

create trigger audit_logs_immutable_guard
  before update or delete on public.audit_logs
  for each row
  execute function private.prevent_audit_log_mutation();

-- Prevent non-owners from escalating their own role, active status, or custody limit
create or replace function private.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Allow superuser / SQL editor / service_role operations (where auth.uid() is null)
  if (select auth.uid()) is null then
    return new;
  end if;

  if private.current_user_role() is distinct from 'OWNER' then
    if new.role is distinct from old.role
      or new.is_active is distinct from old.is_active
      or new.max_custody_limit is distinct from old.max_custody_limit
      or new.email is distinct from old.email
    then
      raise exception 'Only OWNER can modify role, active status, custody limit, or email';
    end if;
  end if;

  return new;
end;
$$;

create trigger profiles_protect_privileged_fields
  before update on public.profiles
  for each row
  execute function private.protect_profile_privileged_fields();

-- Automatically audit changes to company_settings and profiles
create or replace function private.audit_table_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.write_audit_log(tg_table_name, new.id, 'CREATE', null, to_jsonb(new));
    return new;
  elsif tg_op = 'UPDATE' then
    perform private.write_audit_log(tg_table_name, new.id, 'UPDATE', to_jsonb(old), to_jsonb(new));
    return new;
  end if;
  return null;
end;
$$;

create trigger company_settings_audit_trigger
  after update on public.company_settings
  for each row
  execute function private.audit_table_changes();

create trigger profiles_audit_trigger
  after insert or update on public.profiles
  for each row
  execute function private.audit_table_changes();

-- Automatically create a profile row whenever a new auth.users record is created
-- Security note: role is read ONLY from raw_app_meta_data (admin-controlled), NEVER raw_user_meta_data.
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.user_role := 'SITE_ENGINEER';
  v_raw_role text;
  v_full_name text;
begin
  v_raw_role := upper(coalesce(new.raw_app_meta_data ->> 'role', ''));
  if v_raw_role in ('OWNER', 'SITE_ENGINEER', 'ACCOUNTANT', 'PROCUREMENT', 'CLIENT_VIEWER') then
    v_role := v_raw_role::public.user_role;
  end if;

  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(new.email, '@', 1)
  );

  insert into public.profiles (id, full_name, email, phone, role)
  values (new.id, v_full_name, new.email, new.phone, v_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_auth_user();

-- ============================================================================
-- 8. Row-Level Security (RLS) & Least-Privilege Grants
-- ============================================================================

-- Harden audit_logs privileges (no client UPDATE or DELETE)
revoke update, delete, insert on public.audit_logs from anon, authenticated;
revoke insert, delete on public.company_settings from anon, authenticated;
revoke insert, delete on public.profiles from anon, authenticated;

-- Enable RLS on all public tables
alter table public.company_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.audit_logs enable row level security;

-- company_settings policies
-- Note: Logo/company name are needed on the login screen as well; expose non-sensitive branding via a view later or allow active users here.
create policy "company_settings_select_active_users"
  on public.company_settings
  for select
  to authenticated
  using ((select private.is_active_user()));

create policy "company_settings_update_owner_only"
  on public.company_settings
  for update
  to authenticated
  using (
    (select private.is_active_user())
    and (select private.current_user_role()) = 'OWNER'
  )
  with check (
    (select private.is_active_user())
    and (select private.current_user_role()) = 'OWNER'
  );

-- profiles policies
create policy "profiles_select_own_or_management"
  on public.profiles
  for select
  to authenticated
  using (
    (select private.is_active_user())
    and (
      (select auth.uid()) = id
      or (select private.current_user_role()) in ('OWNER', 'ACCOUNTANT', 'PROCUREMENT')
    )
  );

create policy "profiles_update_own_or_owner"
  on public.profiles
  for update
  to authenticated
  using (
    (select private.is_active_user())
    and (
      (select auth.uid()) = id
      or (select private.current_user_role()) = 'OWNER'
    )
  )
  with check (
    (select private.is_active_user())
    and (
      (select auth.uid()) = id
      or (select private.current_user_role()) = 'OWNER'
    )
  );

-- audit_logs policies (OWNER read-only; writes happen exclusively via triggers/RPCs)
create policy "audit_logs_select_owner_only"
  on public.audit_logs
  for select
  to authenticated
  using (
    (select private.is_active_user())
    and (select private.current_user_role()) = 'OWNER'
  );

-- ============================================================================
-- 9. Storage Bucket: company-assets (Company logo & print branding)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'company-assets',
  'company-assets',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
on conflict (id) do nothing;

create policy "company_assets_public_read"
  on storage.objects
  for select
  to public
  using (bucket_id = 'company-assets');

create policy "company_assets_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'company-assets'
    and (select private.is_active_user())
    and (select private.current_user_role()) = 'OWNER'
  );

create policy "company_assets_owner_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'company-assets'
    and (select private.is_active_user())
    and (select private.current_user_role()) = 'OWNER'
  )
  with check (
    bucket_id = 'company-assets'
    and (select private.is_active_user())
    and (select private.current_user_role()) = 'OWNER'
  );

create policy "company_assets_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'company-assets'
    and (select private.is_active_user())
    and (select private.current_user_role()) = 'OWNER'
  );
