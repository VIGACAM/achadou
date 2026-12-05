-- ---------- hardening ----------
revoke execute on function public.products_prepare() from public, anon, authenticated;
revoke execute on function public.search_synonyms_prepare() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- ---------- audit log ----------
create table public.admin_audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  actor_email text,
  action text not null,
  entity text not null,
  entity_id text,
  summary text not null default ''
);
create index admin_audit_log_at_idx on public.admin_audit_log (at desc);
grant select on public.admin_audit_log to authenticated;
grant all on public.admin_audit_log to service_role;
alter table public.admin_audit_log enable row level security;
create policy "Admins read audit log" on public.admin_audit_log
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

create or replace function public.audit_row()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  _row jsonb;
begin
  if tg_op = 'DELETE' then _row := to_jsonb(old); else _row := to_jsonb(new); end if;
  insert into public.admin_audit_log (actor, actor_email, action, entity, entity_id, summary)
  values (
    auth.uid(),
    nullif(auth.jwt() ->> 'email', ''),
    lower(tg_op),
    tg_table_name,
    coalesce(_row ->> 'id', _row ->> 'email', _row ->> 'key'),
    left(coalesce(_row ->> 'name', _row ->> 'email', _row ->> 'role', _row ->> 'title', ''), 160)
  );
  return null;
end $$;
revoke execute on function public.audit_row() from public, anon, authenticated;

create trigger products_audit after insert or update or delete on public.products
  for each row execute function public.audit_row();
create trigger marketplaces_audit after insert or update or delete on public.marketplaces
  for each row execute function public.audit_row();
create trigger categories_audit after insert or update or delete on public.categories
  for each row execute function public.audit_row();
create trigger search_synonyms_audit after insert or update or delete on public.search_synonyms
  for each row execute function public.audit_row();
create trigger admin_invites_audit after insert or update or delete on public.admin_invites
  for each row execute function public.audit_row();
create trigger user_roles_audit after insert or update or delete on public.user_roles
  for each row execute function public.audit_row();

-- ---------- collections ----------
create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 80),
  description text not null default '' check (length(description) <= 400),
  image_url text check (image_url is null or image_url ~ '^(https://|/api/media/)\S+$'),
  mode text not null default 'manual' check (mode in ('manual', 'auto')),
  rule_price_max numeric(12, 2) check (rule_price_max is null or rule_price_max > 0),
  rule_kind text check (rule_kind is null or rule_kind in ('fisico', 'digital', 'curso', 'ebook', 'servico', 'outro')),
  rule_category_id uuid references public.categories(id) on delete set null,
  rule_marketplace_id uuid references public.marketplaces(id) on delete set null,
  rule_tag text check (rule_tag is null or length(rule_tag) <= 60),
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index collections_status_idx on public.collections (status, sort_order);
create index collections_rule_category_idx on public.collections (rule_category_id);
create index collections_rule_marketplace_idx on public.collections (rule_marketplace_id);
grant select on public.collections to anon, authenticated;
grant insert, update, delete on public.collections to authenticated;
grant all on public.collections to service_role;
alter table public.collections enable row level security;
create policy "Anyone reads published collections" on public.collections
  for select to anon, authenticated using (status = 'published');
create policy "Admins manage collections" on public.collections
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create trigger collections_updated before update on public.collections
  for each row execute function public.set_updated_at();
create trigger collections_audit after insert or update or delete on public.collections
  for each row execute function public.audit_row();

create table public.collection_products (
  collection_id uuid not null references public.collections(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  sort_order integer not null default 0,
  primary key (collection_id, product_id)
);
create index collection_products_product_idx on public.collection_products (product_id);
grant select on public.collection_products to anon, authenticated;
grant insert, update, delete on public.collection_products to authenticated;
grant all on public.collection_products to service_role;
alter table public.collection_products enable row level security;
create policy "Anyone reads items of published collections" on public.collection_products
  for select to anon, authenticated
  using (exists (select 1 from public.collections c where c.id = collection_id and c.status = 'published'));
create policy "Admins manage collection items" on public.collection_products
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create or replace function public.collection_product_ids(_slug text, _limit integer default 24)
returns table (id uuid, pos bigint)
language sql stable security invoker set search_path = public as $$
  select p.id, row_number() over (order by coalesce(cp.sort_order, 0), p.featured desc, p.created_at desc)
  from public.collections c
  join public.products p on p.status = 'published'
  left join public.collection_products cp on cp.collection_id = c.id and cp.product_id = p.id
  where c.slug = _slug and c.status = 'published'
    and (
      (c.mode = 'manual' and cp.product_id is not null)
      or (
        c.mode = 'auto'
        and (c.rule_price_max is not null or c.rule_kind is not null or c.rule_category_id is not null
             or c.rule_marketplace_id is not null or c.rule_tag is not null)
        and (c.rule_price_max is null or (p.price is not null and p.price <= c.rule_price_max))
        and (c.rule_kind is null or p.kind = c.rule_kind)
        and (c.rule_category_id is null or p.category_id = c.rule_category_id)
        and (c.rule_marketplace_id is null or p.marketplace_id = c.rule_marketplace_id)
        and (c.rule_tag is null or exists (
          select 1 from unnest(p.tags || p.keywords) t where public.norm(t) = public.norm(c.rule_tag)))
      )
    )
  order by 2
  limit least(greatest(_limit, 1), 60)
$$;
revoke execute on function public.collection_product_ids(text, integer) from public;
grant execute on function public.collection_product_ids(text, integer) to anon, authenticated, service_role;

-- ---------- showcase sections ----------
create table public.discovery_sections (
  key text primary key check (key in ('featured', 'popular', 'collections')),
  title text not null check (length(trim(title)) between 1 and 60),
  enabled boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
grant select on public.discovery_sections to anon, authenticated;
grant update on public.discovery_sections to authenticated;
grant all on public.discovery_sections to service_role;
alter table public.discovery_sections enable row level security;
create policy "Anyone reads sections" on public.discovery_sections
  for select to anon, authenticated using (true);
create policy "Admins update sections" on public.discovery_sections
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create trigger discovery_sections_updated before update on public.discovery_sections
  for each row execute function public.set_updated_at();
insert into public.discovery_sections (key, title, enabled, sort_order) values
  ('featured', 'Em destaque', true, 1),
  ('popular', 'Mais acessados', true, 2),
  ('collections', 'Coleções', true, 3);

-- ---------- related products ----------
create or replace function public.related_product_ids(_slug text, _limit integer default 8)
returns table (id uuid, score real)
language sql stable security invoker set search_path = public, extensions as $$
  with base as (
    select * from public.products where slug = _slug and status = 'published'
  ), scored as (
    select p.id, p.featured, p.created_at, (
      case when p.category_id is not null and p.category_id = b.category_id then 3 else 0 end
      + 1.5 * cardinality(array(
          select public.norm(x) from unnest(p.tags || p.keywords) x
          intersect
          select public.norm(y) from unnest(b.tags || b.keywords) y))
      + case when p.kind = b.kind then 1 else 0 end
      + case when p.marketplace_id is not null and p.marketplace_id = b.marketplace_id then 0.5 else 0 end
      + case when p.price is not null and b.price is not null and b.price > 0
               and p.price between b.price * 0.5 and b.price * 1.5 then 1 else 0 end
      + 4 * similarity(p.search_text, b.search_text)
    )::real as score
    from public.products p cross join base b
    where p.status = 'published' and p.id <> b.id
  )
  select s.id, s.score from scored s
  where s.score >= 1.5
  order by s.score desc, s.featured desc, s.created_at desc
  limit least(greatest(_limit, 1), 24)
$$;
revoke execute on function public.related_product_ids(text, integer) from public;
grant execute on function public.related_product_ids(text, integer) to anon, authenticated, service_role;

-- ---------- analytics events ----------
create table public.analytics_events (
  id uuid primary key,
  name text not null check (name in (
    'page_view', 'hero_view', 'hero_cta_click', 'explore_view', 'marketplace_click',
    'search_query', 'search_no_results', 'search_result_click', 'filter_applied',
    'product_view', 'product_click', 'product_share', 'video_play',
    'recommendation_view', 'recommendation_click', 'outbound_click')),
  at timestamptz not null default now(),
  session_id uuid,
  path text not null default '' check (length(path) <= 200),
  product_id uuid references public.products(id) on delete set null,
  marketplace text check (marketplace is null or length(marketplace) <= 80),
  query text check (query is null or length(query) <= 120),
  results integer check (results is null or results >= 0),
  source text not null default 'desconhecido' check (source in (
    'instagram', 'tiktok', 'whatsapp', 'google', 'direto', 'outros', 'desconhecido')),
  utm_source text check (utm_source is null or length(utm_source) <= 80),
  utm_medium text check (utm_medium is null or length(utm_medium) <= 80),
  utm_campaign text check (utm_campaign is null or length(utm_campaign) <= 80),
  device text not null default 'unknown' check (device in ('mobile', 'tablet', 'desktop', 'unknown')),
  detail text check (detail is null or length(detail) <= 80)
);
create index analytics_events_at_idx on public.analytics_events (at);
create index analytics_events_name_at_idx on public.analytics_events (name, at);
create index analytics_events_product_idx on public.analytics_events (product_id);
grant select on public.analytics_events to authenticated;
grant all on public.analytics_events to service_role;
alter table public.analytics_events enable row level security;
create policy "Admins read events" on public.analytics_events
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Only the ids of published products leave this function; the events themselves stay private.
create or replace function public.popular_product_ids(_days integer default 7, _limit integer default 12)
returns table (id uuid, hits bigint)
language sql stable security definer set search_path = public as $$
  select p.id, count(*) as hits
  from public.analytics_events e
  join public.products p on p.id = e.product_id and p.status = 'published'
  where e.name in ('outbound_click', 'product_view')
    and e.at > now() - make_interval(days => least(greatest(_days, 1), 90))
  group by p.id
  order by hits desc, p.id
  limit least(greatest(_limit, 1), 24)
$$;
revoke execute on function public.popular_product_ids(integer, integer) from public;
grant execute on function public.popular_product_ids(integer, integer) to anon, authenticated, service_role;

-- Runs as the caller: the admin-only policy on analytics_events decides what it can count.
create or replace function public.analytics_report(
  _from timestamptz, _to timestamptz, _source text default null, _device text default null)
returns jsonb
language sql stable security invoker set search_path = public as $$
  with e as (
    select * from public.analytics_events
    where at >= _from and at < _to
      and (_source is null or source = _source)
      and (_device is null or device = _device)
  )
  select jsonb_build_object(
    'totals', coalesce((select jsonb_object_agg(t.name, t.n)
      from (select name, count(*) n from e group by name) t), '{}'::jsonb),
    'sessions', (select count(distinct session_id) from e),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('day', t.day, 'views', t.views, 'clicks', t.clicks) order by t.day)
      from (select to_char(at at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') as day,
                   count(*) filter (where name = 'page_view') as views,
                   count(*) filter (where name = 'outbound_click') as clicks
            from e group by 1) t), '[]'::jsonb),
    'products', coalesce((select jsonb_agg(to_jsonb(t) order by t.clicks desc, t.views desc)
      from (select p.name, p.code,
                   count(*) filter (where e.name = 'product_view') as views,
                   count(*) filter (where e.name = 'outbound_click') as clicks,
                   count(*) filter (where e.name = 'product_share') as shares
            from e join public.products p on p.id = e.product_id
            group by p.id, p.name, p.code
            order by 4 desc, 3 desc limit 25) t), '[]'::jsonb),
    'marketplaces', coalesce((select jsonb_agg(to_jsonb(t) order by t.clicks desc)
      from (select marketplace as name, count(*) as clicks from e
            where marketplace is not null and name in ('outbound_click', 'marketplace_click')
            group by 1 order by 2 desc limit 15) t), '[]'::jsonb),
    'queries', coalesce((select jsonb_agg(to_jsonb(t) order by t.searches desc)
      from (select query as term, count(*) as searches, round(avg(results))::int as results from e
            where name = 'search_query' and query is not null
            group by 1 order by 2 desc limit 25) t), '[]'::jsonb),
    'no_results', coalesce((select jsonb_agg(to_jsonb(t) order by t.searches desc)
      from (select query as term, count(*) as searches from e
            where name = 'search_no_results' and query is not null
            group by 1 order by 2 desc limit 25) t), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(to_jsonb(t) order by t.views desc)
      from (select source as name, count(*) as views from e where name = 'page_view'
            group by 1) t), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(to_jsonb(t) order by t.views desc)
      from (select device as name, count(*) as views from e where name = 'page_view'
            group by 1) t), '[]'::jsonb),
    'campaigns', coalesce((select jsonb_agg(to_jsonb(t) order by t.views desc)
      from (select utm_source as source, coalesce(utm_campaign, '') as campaign, count(*) as views from e
            where name = 'page_view' and utm_source is not null
            group by 1, 2 order by 3 desc limit 15) t), '[]'::jsonb),
    'funnel', jsonb_build_object(
      'entered', (select count(distinct session_id) from e where name = 'page_view'),
      'hero', (select count(distinct session_id) from e where name = 'hero_view'),
      'browse', (select count(distinct session_id) from e
                 where name in ('explore_view', 'search_query') or (name = 'page_view' and path like '/explorar%')),
      'product', (select count(distinct session_id) from e where name = 'product_view'),
      'outbound', (select count(distinct session_id) from e where name = 'outbound_click'))
  )
$$;
revoke execute on function public.analytics_report(timestamptz, timestamptz, text, text) from public, anon;
grant execute on function public.analytics_report(timestamptz, timestamptz, text, text) to authenticated, service_role;