create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------- roles ----------
create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read their own roles" on public.user_roles
  for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Admin invitations: written only from the backend, never by app users.
create table public.admin_invites (
  email text primary key,
  created_at timestamptz not null default now(),
  claimed_by uuid,
  claimed_at timestamptz
);
grant all on public.admin_invites to service_role;
alter table public.admin_invites enable row level security;

create or replace function public.claim_admin_invite()
returns boolean language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _email text;
begin
  if _uid is null then return false; end if;
  select lower(u.email) into _email from auth.users u
    where u.id = _uid and u.email_confirmed_at is not null;
  if _email is null then return false; end if;
  update public.admin_invites set claimed_by = _uid, claimed_at = now()
    where lower(email) = _email and claimed_by is null;
  if not found then return false; end if;
  insert into public.user_roles (user_id, role) values (_uid, 'admin')
    on conflict (user_id, role) do nothing;
  return true;
end $$;
revoke execute on function public.claim_admin_invite() from public, anon;
grant execute on function public.claim_admin_invite() to authenticated;

-- ---------- helpers ----------
create or replace function public.norm(_t text)
returns text language sql immutable parallel safe set search_path = '' as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(_t, '')))
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

-- ---------- marketplaces (Explore destinations) ----------
create table public.marketplaces (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 60),
  category text,
  description text not null default '',
  image_url text check (image_url is null or image_url ~ '^(https://|/)\S+$'),
  glow text not null default '#FF641F' check (glow ~ '^#[0-9A-Fa-f]{6}$'),
  cta_label text not null default 'Explorar',
  url text,
  target text not null default 'external' check (target in ('external', 'internal')),
  sort_order integer not null default 0,
  status text not null default 'coming_soon' check (status in ('available', 'coming_soon')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    url is null
    or (target = 'external' and url ~ '^https://\S+$')
    or (target = 'internal' and url ~ '^/[^/\s]\S*$')
  )
);
create index marketplaces_sort_idx on public.marketplaces (sort_order);
grant select on public.marketplaces to anon, authenticated;
grant insert, update, delete on public.marketplaces to authenticated;
grant all on public.marketplaces to service_role;
alter table public.marketplaces enable row level security;
create policy "Anyone reads visible marketplaces" on public.marketplaces
  for select to anon, authenticated using (active);
create policy "Admins manage marketplaces" on public.marketplaces
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create trigger marketplaces_updated before update on public.marketplaces
  for each row execute function public.set_updated_at();

-- ---------- categories ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 60),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "Anyone reads categories" on public.categories
  for select to anon, authenticated using (true);
create policy "Admins manage categories" on public.categories
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create trigger categories_updated before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------- products ----------
create sequence public.product_code_seq;
grant usage on sequence public.product_code_seq to authenticated, service_role;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null check (length(trim(name)) between 1 and 160),
  slug text not null unique,
  short_description text not null default '',
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  kind text not null default 'fisico' check (kind in ('fisico', 'digital', 'curso', 'ebook', 'servico', 'outro')),
  marketplace_id uuid references public.marketplaces(id) on delete set null,
  affiliate_url text check (affiliate_url is null or affiliate_url ~ '^https://\S+$'),
  original_url text check (original_url is null or original_url ~ '^https://\S+$'),
  price numeric(12, 2) check (price is null or price >= 0),
  previous_price numeric(12, 2) check (previous_price is null or previous_price >= 0),
  currency text not null default 'BRL',
  price_updated_at timestamptz,
  image_url text check (image_url is null or image_url ~ '^https://\S+$'),
  gallery text[] not null default '{}',
  video_url text check (video_url is null or video_url ~ '^https://\S+$'),
  features text[] not null default '{}',
  tags text[] not null default '{}',
  keywords text[] not null default '{}',
  synonyms text[] not null default '{}',
  language text not null default 'pt',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  featured boolean not null default false,
  search_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_published_needs_link check (status <> 'published' or affiliate_url is not null)
);
create index products_category_idx on public.products (category_id);
create index products_marketplace_idx on public.products (marketplace_id);
create index products_status_idx on public.products (status, featured desc, created_at desc);
create index products_search_trgm_idx on public.products using gin (search_text extensions.gin_trgm_ops);

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Anyone reads published products" on public.products
  for select to anon, authenticated using (status = 'published');
create policy "Admins manage products" on public.products
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create or replace function public.products_prepare()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.code is null or trim(new.code) = '' then
    new.code := 'ACH-' || lpad(nextval('public.product_code_seq')::text, 4, '0');
  end if;
  new.code := upper(trim(new.code));
  if new.slug is null or trim(new.slug) = '' then
    new.slug := trim(both '-' from regexp_replace(public.norm(new.name), '[^a-z0-9]+', '-', 'g'))
      || '-' || lower(new.code);
  end if;
  if tg_op = 'INSERT' then
    if new.price is not null then new.price_updated_at := now(); end if;
  else
    if new.price is distinct from old.price or new.previous_price is distinct from old.previous_price then
      new.price_updated_at := now();
    end if;
    new.updated_at := now();
  end if;
  new.search_text := public.norm(concat_ws(' ',
    new.name, new.code, new.short_description, new.description,
    array_to_string(new.tags, ' '), array_to_string(new.keywords, ' '),
    array_to_string(new.synonyms, ' '), array_to_string(new.features, ' ')));
  return new;
end $$;
create trigger products_prepare before insert or update on public.products
  for each row execute function public.products_prepare();

-- ---------- search synonyms ----------
create table public.search_synonyms (
  id uuid primary key default gen_random_uuid(),
  terms text[] not null check (cardinality(terms) >= 2),
  norm_terms text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index search_synonyms_terms_idx on public.search_synonyms using gin (norm_terms);
grant select on public.search_synonyms to anon, authenticated;
grant insert, update, delete on public.search_synonyms to authenticated;
grant all on public.search_synonyms to service_role;
alter table public.search_synonyms enable row level security;
create policy "Anyone reads synonyms" on public.search_synonyms
  for select to anon, authenticated using (true);
create policy "Admins manage synonyms" on public.search_synonyms
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create or replace function public.search_synonyms_prepare()
returns trigger language plpgsql set search_path = public as $$
begin
  new.norm_terms := array(
    select distinct regexp_replace(public.norm(x), '[^a-z0-9]+', '', 'g') from unnest(new.terms) x
  );
  new.updated_at := now();
  return new;
end $$;
create trigger search_synonyms_prepare before insert or update on public.search_synonyms
  for each row execute function public.search_synonyms_prepare();

-- ---------- search ----------
create or replace function public.search_products(
  _q text default '',
  _marketplace text default null,
  _category text default null,
  _kind text default null,
  _price_max numeric default null,
  _limit integer default 24,
  _offset integer default 0
)
returns table (
  id uuid, code text, name text, slug text, short_description text, description text, kind text,
  affiliate_url text, price numeric, previous_price numeric, currency text, image_url text,
  gallery text[], video_url text, features text[], tags text[], featured boolean,
  created_at timestamptz, marketplace_slug text, marketplace_name text,
  category_slug text, category_name text, score real, total bigint
)
language sql stable set search_path = public, extensions as $$
  with nq as (
    select regexp_replace(public.norm(left(coalesce(_q, ''), 200)), '(^|\s)e-(\w)', '\1e\2', 'g') as q
  ),
  tokens as (
    select distinct t
    from nq, regexp_split_to_table(regexp_replace(nq.q, '[^a-z0-9]+', ' ', 'g'), '\s+') t
    where length(t) >= 2
      and t <> all (array['as','os','um','uma','uns','umas','de','do','da','dos','das','em','no','na',
        'nos','nas','para','pra','por','com','sem','ou','que','eu','me','meu','minha','meus','minhas',
        'quero','queria','preciso','procuro','busco','algo','algum','alguma','ate','sobre','usar','ter',
        'mais','muito','bem','ao','aos','the','of','for','produto','produtos','reais','real'])
      and t !~ '^[0-9]+$'
  ),
  ntok as (select count(*)::int as n from tokens),
  alts as (
    select t.t as token, t.t as alt from tokens t
    union
    select t.t, regexp_replace(public.norm(s), '[%_\\]', '', 'g')
    from tokens t
    join public.search_synonyms g on t.t = any (g.norm_terms)
    cross join lateral unnest(g.terms) s
  ),
  base as (
    select p.*, m.slug as m_slug, m.name as m_name, c.slug as c_slug, c.name as c_name,
      p.search_text || ' ' || public.norm(coalesce(c.name, '')) || ' ' || public.norm(coalesce(m.name, '')) as hay,
      public.norm(p.name) as nname
    from public.products p
    left join public.marketplaces m on m.id = p.marketplace_id
    left join public.categories c on c.id = p.category_id
    where p.status = 'published'
      and (_marketplace is null or m.slug = _marketplace)
      and (_category is null or c.slug = _category)
      and (_kind is null or p.kind = _kind)
      and (_price_max is null or (p.price is not null and p.price <= _price_max))
  ),
  tok as (
    select b.id, a.token,
      max(greatest(
        case when b.hay like '%' || a.alt || '%' then 1.0 else 0.0 end,
        case when length(a.alt) >= 4 then word_similarity(a.alt, b.hay)::numeric else 0.0 end
      )) as s,
      max(case when b.nname like '%' || a.alt || '%' then 1.0 else 0.0 end) as in_name
    from base b cross join alts a
    group by b.id, a.token
  ),
  scored as (
    select b.id,
      count(*) filter (where tok.s >= 0.5) as matched,
      coalesce(sum(tok.s) filter (where tok.s >= 0.5), 0) as cover,
      coalesce(sum(tok.in_name), 0) as name_hits
    from base b left join tok on tok.id = b.id
    group by b.id
  ),
  ranked as (
    select b.*, 
      (case when ntok.n = 0 then 0
        else (s.cover / ntok.n) * 0.6 + (s.name_hits / ntok.n) * 0.3
          + case when public.norm(b.code) = (select trim(q) from nq) then 1 else 0 end
      end)::real as score
    from base b join scored s on s.id = b.id cross join ntok
    where ntok.n = 0
      or s.matched >= ceil(ntok.n / 2.0)
      or public.norm(b.code) = (select trim(q) from nq)
  )
  select r.id, r.code, r.name, r.slug, r.short_description, r.description, r.kind,
    r.affiliate_url, r.price, r.previous_price, r.currency, r.image_url, r.gallery, r.video_url,
    r.features, r.tags, r.featured, r.created_at, r.m_slug, r.m_name, r.c_slug, r.c_name,
    r.score, count(*) over () as total
  from ranked r
  order by r.score desc, r.featured desc, r.created_at desc
  limit least(greatest(coalesce(_limit, 24), 1), 120)
  offset greatest(coalesce(_offset, 0), 0)
$$;
grant execute on function public.search_products(text, text, text, text, numeric, integer, integer) to anon, authenticated, service_role;

-- ---------- storage: product media (admins write, public bucket serves) ----------
create policy "Admins read product media" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-media' and public.has_role(auth.uid(), 'admin'));
create policy "Admins upload product media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-media' and public.has_role(auth.uid(), 'admin'));
create policy "Admins update product media" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-media' and public.has_role(auth.uid(), 'admin'))
  with check (bucket_id = 'product-media' and public.has_role(auth.uid(), 'admin'));
create policy "Admins delete product media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-media' and public.has_role(auth.uid(), 'admin'));

-- ---------- seed ----------
insert into public.marketplaces (slug, name, category, description, image_url, glow, cta_label, url, target, sort_order, status, active) values
  ('shopee', 'Shopee', null, 'Produtos, utilidades e descobertas.', '/__l5e/assets-v1/555bedba-af09-4f9d-9820-3fe9ee4def5a/explore-shopee.webp', '#FF641F', 'Explorar Shopee', null, 'external', 1, 'available', true),
  ('hotmart', 'Hotmart', 'Cursos', 'Conhecimento, habilidades e renda extra.', '/__l5e/assets-v1/f21db7a2-8aa2-4391-8abf-44e8c7ef7146/explore-hotmart.webp', '#FF641F', 'Explorar cursos', null, 'external', 2, 'available', true),
  ('mercado-livre', 'Mercado Livre', null, 'Produtos de diferentes categorias.', '/__l5e/assets-v1/d31bb5a3-3eed-4268-a56c-8c24ae2d793a/explore-mercadolivre.webp', '#FF641F', 'Explorar Mercado Livre', null, 'external', 3, 'coming_soon', true),
  ('tiktok-shop', 'TikTok Shop', null, 'Tendências, novidades e achados virais.', '/__l5e/assets-v1/c9c669bc-a694-4fa7-af59-cdd5a11cc91b/explore-tiktokshop.webp', '#FF641F', 'Explorar TikTok Shop', null, 'external', 4, 'coming_soon', true),
  ('achadou', 'Achadou', null, 'Encontre os melhores produtos em um só lugar.', '/__l5e/assets-v1/320435f6-8c64-4f1a-93b8-322c0ba2f5e9/explore-achadou.webp', '#00E5FF', 'Abrir a vitrine', '/explorar', 'internal', 5, 'available', true);

insert into public.search_synonyms (terms) values
  (array['fone', 'headset', 'headphone']),
  (array['celular', 'smartphone', 'telefone']),
  (array['tênis', 'sneaker']),
  (array['e-book', 'ebook', 'livro digital']),
  (array['curso', 'treinamento', 'formação']);