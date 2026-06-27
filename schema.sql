-- ============================================================
-- PROPERTY KARE — Database Schema
-- Run this once in Supabase: Dashboard → SQL Editor → New Query
-- Paste this whole file in and click "Run"
-- ============================================================

-- LISTINGS TABLE
-- Stores every property listing shown on the website
create table listings (
  id bigint generated always as identity primary key,
  office text not null check (office in ('Bahadurabad', 'Korangi', 'Mehran Town', 'Korangi Creek', 'Landhi', 'Port Qasim')),
  listing_type text not null check (listing_type in ('Sale', 'Rent', 'Lease')),
  title text not null,
  price text,
  beds text,
  baths text,
  size text,
  area text,
  description text,
  photo_url_1 text,
  photo_url_2 text,
  photo_url_3 text,
  status text not null default 'Active' check (status in ('Active', 'Sold', 'Rented', 'Leased')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- INQUIRIES TABLE
-- Stores every contact form submission from the website
create table inquiries (
  id bigint generated always as identity primary key,
  name text not null,
  phone text not null,
  interest text,
  message text,
  status text not null default 'New' check (status in ('New', 'Contacted', 'Closed')),
  created_at timestamptz not null default now()
);

-- ADMIN USER TABLE
-- Stores your login (just one row, for you)
create table admin_users (
  id bigint generated always as identity primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- Keep updated_at fresh on listings automatically
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger listings_updated_at
before update on listings
for each row execute function set_updated_at();

-- Enable Row Level Security (Supabase requires this; we'll allow
-- public read access to listings since the website needs to display them,
-- but writes only happen through our backend using the service key)
alter table listings enable row level security;
alter table inquiries enable row level security;
alter table admin_users enable row level security;

create policy "Public can read active listings"
  on listings for select
  using (true);

-- No public insert/update/delete policies are created on purpose.
-- All writes go through the backend server using the Supabase
-- service_role key, which bypasses RLS safely on the server side only.

