create table public.florida_gp_vendor_applications (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 event_selection text not null default 'Florida Grand Prix' check (event_selection in ('Florida Grand Prix','New Age Runners Invitationals','Both events')),
 business_name text not null check (length(trim(business_name)) between 2 and 160),
 contact_name text not null check (length(trim(contact_name)) between 2 and 120),
 email text not null check (length(email) between 5 and 254 and email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
 phone text not null check (length(trim(phone)) between 7 and 40),
 category text not null check (category in ('Hot food / meals','BBQ / grilled food','Frozen treats / ice','Fresh fruit / healthy snacks','Beverages','Desserts / baked goods','Other food')),
 setup text not null check (setup in ('Food truck','Trailer','Tent / booth','Cart','Other')),
 footprint text not null check (length(trim(footprint)) between 1 and 160),
 menu text not null check (length(trim(menu)) between 5 and 2000),
 utilities text not null check (utilities in ('Self-contained','Electricity requested','Water requested','Electricity and water requested','Other / unsure')),
 permits text not null check (permits in ('Ready to provide','In progress','Need clarification')),
 insurance text not null check (insurance in ('Ready to provide','In progress','Need clarification')),
 notes text not null default '' check (length(notes) <= 1000),
 accepted boolean not null check (accepted is true),
 status text not null default 'Pending review' check (status in ('Pending review','Approved','Waitlisted','Declined'))
);
create unique index florida_gp_vendor_business_email_unique on public.florida_gp_vendor_applications (lower(trim(business_name)),lower(trim(email)));
alter table public.florida_gp_vendor_applications enable row level security;
revoke all on table public.florida_gp_vendor_applications from public, anon, authenticated;
grant insert (event_selection,business_name,contact_name,email,phone,category,setup,footprint,menu,utilities,permits,insurance,notes,accepted) on public.florida_gp_vendor_applications to anon, authenticated;
create policy florida_gp_vendor_submit on public.florida_gp_vendor_applications for insert to anon, authenticated with check (accepted is true and status = 'Pending review');
grant all on public.florida_gp_vendor_applications to service_role;