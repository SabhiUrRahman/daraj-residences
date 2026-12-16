-- Daraj by Ufuq: content and leads for the concept site (Supabase / Postgres).
-- Run once in the SQL editor of the project. Safe to read top to bottom:
--   1. tables, 2. who may do what (grants + row level security), 3. triggers, 4. realtime, 5. starting data.
-- The browser only ever holds the public (publishable) key. Everything below decides what that key can do.

-- 1. Tables ---------------------------------------------------------------

create table public.residences (
  id          text primary key,                    -- 1br, 2br, 3br, duplex, penthouse
  sort        int  not null,
  name        text not null check (char_length(name) between 1 and 40),
  levels      text not null check (char_length(levels) between 1 and 20),      -- L12–L24
  level_max   int  not null check (level_max between 1 and 62),               -- top level of the type in the night scan
  area        text not null check (char_length(area) between 1 and 30),
  beds        text not null check (char_length(beds) between 1 and 20),
  view        text not null check (char_length(view) between 1 and 40),
  price       text not null check (char_length(price) between 1 and 20),      -- AED 2.4M or On request
  zone_text   text not null check (char_length(zone_text) between 1 and 60),  -- "the garden residences."
  status      text not null default 'available' check (status in ('available', 'few_left', 'sold_out')),
  updated_at  timestamptz not null default now()
);

create table public.site (
  id            int  primary key default 1 check (id = 1),                    -- one row only
  hero_price    text not null check (char_length(hero_price) between 1 and 24),
  from_price    text not null check (from_price ~ '^AED [0-9]+(\.[0-9])?M$'),  -- AED 2.4M
  payment_plan  text not null check (payment_plan ~ '^[0-9]{1,2} / [0-9]{1,2} / [0-9]{1,2}$'),
  handover      text not null check (char_length(handover) between 1 and 20),
  badge         text not null check (char_length(badge) between 1 and 40),
  updated_at    timestamptz not null default now()
);

create table public.amenities (
  id          int  primary key,
  sort        int  not null,
  name        text not null check (char_length(name) between 1 and 40),
  level       text not null check (char_length(level) between 1 and 6),
  caption     text not null check (char_length(caption) between 1 and 90),
  updated_at  timestamptz not null default now()
);

create table public.leads (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  kind        text not null check (kind in ('viewing', 'brochure')),
  name        text check (char_length(name) <= 80),
  phone       text check (char_length(phone) <= 30),
  email       text check (char_length(email) <= 120),
  residence   text check (char_length(residence) <= 40),
  status      text not null default 'new' check (status in ('new', 'contacted')),
  constraint viewing_has_name  check (kind <> 'viewing'  or char_length(btrim(coalesce(name, ''))) > 0),
  constraint brochure_has_email check (kind <> 'brochure' or email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
);

create table public.admins (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  added_at  timestamptz not null default now()
);

-- 2. Who may do what ------------------------------------------------------

-- true only for a signed-in user listed in admins
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.residences enable row level security;
alter table public.site        enable row level security;
alter table public.amenities   enable row level security;
alter table public.leads       enable row level security;
alter table public.admins      enable row level security;

-- the site reads the content; only admins change it
grant select on public.residences, public.site, public.amenities to anon, authenticated;
grant update (name, levels, area, price, status, updated_at) on public.residences to authenticated;
grant update (hero_price, from_price, payment_plan, handover, badge, updated_at) on public.site to authenticated;
grant update (name, level, caption, updated_at) on public.amenities to authenticated;

create policy "Anyone can read residences" on public.residences for select to anon, authenticated using (true);
create policy "Anyone can read site details" on public.site for select to anon, authenticated using (true);
create policy "Anyone can read amenities" on public.amenities for select to anon, authenticated using (true);
create policy "Admins edit residences" on public.residences for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins edit site details" on public.site for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins edit amenities" on public.amenities for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- visitors can send a request (only these columns) but can never read one back; admins read them and mark them contacted
grant insert (kind, name, phone, email, residence) on public.leads to anon, authenticated;
grant select on public.leads to authenticated;
grant update (status) on public.leads to authenticated;

create policy "Anyone can send a request" on public.leads for insert to anon, authenticated with check (status = 'new');
create policy "Admins read requests" on public.leads for select to authenticated using (public.is_admin());
create policy "Admins update requests" on public.leads for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- a signed-in user can only see whether they themselves are an admin
grant select on public.admins to authenticated;
create policy "Users see their own admin row" on public.admins for select to authenticated using (user_id = (select auth.uid()));

-- 3. Triggers -------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;

create trigger residences_touch before update on public.residences for each row execute function public.touch_updated_at();
create trigger site_touch       before update on public.site       for each row execute function public.touch_updated_at();
create trigger amenities_touch  before update on public.amenities  for each row execute function public.touch_updated_at();

-- a simple brake on spam: at most 20 requests a minute for the whole site
create or replace function public.leads_rate_limit()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.leads where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Too many requests right now. Please try again in a minute.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.leads_rate_limit() from public;
create trigger leads_rate_limit before insert on public.leads for each row execute function public.leads_rate_limit();

-- 4. Realtime: the site and the admin hear changes as they happen ----------

alter publication supabase_realtime add table public.residences, public.site, public.amenities, public.leads;

-- 5. Starting data (what the static page shows today) ---------------------

insert into public.residences (id, sort, name, levels, level_max, area, beds, view, price, zone_text, status) values
  ('1br',       1, '1 Bedroom',     'L12–L24', 24, '78–96 m²',      '1',        'Garden and Creek',  'AED 2.4M',   'the garden residences.', 'available'),
  ('2br',       2, '2 Bedroom',     'L18–L40', 33, '118–142 m²',    '2',        'Creek',             'AED 3.9M',   'the Creek residences.',  'available'),
  ('3br',       3, '3 Bedroom',     'L30–L52', 52, '198–226 m²',    '3 + maid', 'Creek and skyline', 'AED 7.9M',   'the sky residences.',    'available'),
  ('duplex',    4, 'Duplex',        'L54–L55', 55, '260–290 m²',    '4',        'Skyline',           'AED 11.5M',  'the duplexes.',          'available'),
  ('penthouse', 5, 'Sky Penthouse', 'L56–L58', 62, '410 m² + pool', '4 + pool', 'Full skyline',      'On request', 'the penthouses.',        'available');

insert into public.site (id, hero_price, from_price, payment_plan, handover, badge) values
  (1, 'AED 7,900,000', 'AED 2.4M', '20 / 40 / 40', 'Q4 2029', 'Phase 1 · now selling');

insert into public.amenities (id, sort, name, level, caption) values
  (0, 1, 'Infinity sky pool', 'L61', '244 m above the Creek · open sunrise to midnight · residents only'),
  (1, 2, 'Residents’ majlis', 'L61', 'Low seating around the fire, open to the night sky'),
  (2, 3, 'Spa and hammam',    'L05', 'Steam, stone and a cold plunge on Level 5'),
  (3, 4, 'Podium garden',     'L04', 'Palms, lawns and shaded paths on Level 4'),
  (4, 5, 'Private cinema',    'L03', 'Twelve seats, booked from the residents’ app'),
  (5, 6, 'Creek-side marina', 'L00', 'Berths for day boats at the foot of the tower');

-- After the admin user exists (Authentication > Users > Add user), make them an admin:
--   insert into public.admins (user_id) select id from auth.users where email = '<their email>';
