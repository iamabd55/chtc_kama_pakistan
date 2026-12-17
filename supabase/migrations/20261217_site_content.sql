-- Editable page copy for the public site (Admin > Page Content).
-- Safe to run more than once. Until it is run, the site shows its built-in text.

create table if not exists public.site_content (
    key text primary key,
    value jsonb not null,
    updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content"
    on public.site_content
    for select
    to anon, authenticated
    using (true);

grant select on public.site_content to anon, authenticated;
grant all on public.site_content to service_role;

-- No insert, update or delete policy on purpose: writes go through
-- /api/admin/content, which checks the admin profile and uses the service role.
