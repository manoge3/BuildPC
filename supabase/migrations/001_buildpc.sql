create table public.plans(
 owner uuid primary key references auth.users(id) on delete cascade default auth.uid(),
 version int not null default 1,
 data jsonb not null check(jsonb_typeof(data->'lists')='array' and octet_length(data::text)<500000),
 changed_at timestamptz not null default now()
);
alter table public.plans enable row level security;
revoke all on public.plans from public,anon,authenticated;
grant select,insert,update,delete on public.plans to authenticated;
create policy private_plans on public.plans for all to authenticated using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
create table public.sources(id text primary key,source_url text,updated_at timestamptz default now());
create table public.batches(id text primary key,source text references public.sources,received timestamptz default now(),items int);
create index batches_time on public.batches(source,received desc);
create table public.products(id text primary key,category text not null,brand text not null,model text not null);
create index products_cat on public.products(category,brand);
create table public.variants(id text primary key, product_id text not null references public.products,sku text not null,details jsonb not null);
create index variants_model on public.variants(product_id);
create index variants_sku on public.variants(sku);
create table public.stores(name text primary key);
create table public.sellers(id text primary key,store text references public.stores,name text);
create index sellers_store on public.sellers(store);
create table public.offers(id text primary key,variant_id text not null references public.variants,seller_id text not null references public.sellers,details jsonb not null, last_at timestamptz not null);
create index offers_product on public.offers(variant_id);
create index offers_seller on public.offers(seller_id);
create table public.observations(offer_id text references public.offers,at timestamptz not null,point jsonb not null,batch text references public.batches,primary key(offer_id,at));
create index obs_batch on public.observations(batch);
create table public.benchmarks(id text primary key,scenario jsonb not null,source text not null,measured date not null);
create table public.market_events(id text primary key,name text not null,starts date not null,source text not null,kind text not null);
do $$
declare t text;
begin
 foreach t in array array['sources','batches','products','variants','stores','sellers','offers','observations','benchmarks','market_events'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 if t not in ('sources','batches') then
 execute format('grant select on public.%I to anon,authenticated',t);
 execute format('create policy catalog_read on public.%I for select to anon,authenticated using (true)',t);
 end if;
 end loop;
end $$;
create function public.ingest(src text, run_id text, payload jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare p jsonb; o jsonb; v jsonb; prod text; vendor text; added int:=0;
begin
 insert into public.sources(id) values(src) on conflict do nothing;
 insert into public.batches(id,source,items) values(run_id,src,jsonb_array_length(payload)) on conflict do nothing;
 if not found then return 0; end if;
 for p in select value from jsonb_array_elements(payload) loop
 prod:=jsonb_build_array(p->>'cat',p->>'brand',p->>'model')::text;
 insert into public.products values(prod,p->>'cat',p->>'brand',p->>'model') on conflict do nothing;
 insert into public.variants values(p->>'id',prod,p->>'sku',p-'offers') on conflict do nothing;
 if not exists(select from public.variants where id=p->>'id' and details=p-'offers') then raise exception 'Variant requires review'; end if;
 for o in select value from jsonb_array_elements(p->'offers') loop
 vendor:=jsonb_build_array(o->>'store',o->>'seller')::text;
 insert into public.stores values(o->>'store') on conflict do nothing;
 insert into public.sellers values(vendor,o->>'store',o->>'seller') on conflict do nothing;
 insert into public.offers values(o->>'id',p->>'id',vendor,o-'points',(o->'points'->-1->>'at')::timestamptz)
 on conflict(id) do update set details=excluded.details,last_at=excluded.last_at where excluded.last_at>public.offers.last_at;
 if not exists(select from public.offers where id=o->>'id' and variant_id=p->>'id' and seller_id=vendor) then raise exception 'Offer requires review'; end if;
 for v in select value from jsonb_array_elements(o->'points') loop
 insert into public.observations values(o->>'id',(v->>'at')::timestamptz,v,run_id) on conflict do nothing;
 if found then added:=added+1;
 elsif not exists(select from public.observations where offer_id=o->>'id' and at=(v->>'at')::timestamptz and point=v) then raise exception 'Conflicting observation';end if;
 end loop;
 end loop;
 end loop;
 return added;
end $$;
revoke all on function public.ingest(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.ingest(text,text,jsonb) to service_role;
create view public.catalog with (security_invoker=true) as
 select v.id,v.details || jsonb_build_object('offers',jsonb_agg(o.details || jsonb_build_object('points',
 (select jsonb_agg(x.point order by x.at) from public.observations x where x.offer_id=o.id and (x.at>=now()-interval '366 days' or x.at=o.last_at))) order by o.id)) as item
 from public.variants v join public.offers o on o.variant_id=v.id group by v.id;
grant select on public.catalog to anon,authenticated,service_role;
