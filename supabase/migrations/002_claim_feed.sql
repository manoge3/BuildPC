-- Cross-instance reservation. A failed pull also consumes its five-minute slot.
create function public.claim_feed(source_id text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
 if source_id is null or source_id !~ '^feed-[a-z0-9-]{1,80}$' then
  raise exception 'Invalid source';
 end if;
 insert into public.sources (id, updated_at) values(source_id, now())
 on conflict (id) do update set updated_at=excluded.updated_at
 where public.sources.updated_at <= now()-interval '5 minutes';
 return found;
end
$$;
revoke all on function public.claim_feed(text) from public,anon,authenticated;
grant execute on function public.claim_feed(text) to service_role;
