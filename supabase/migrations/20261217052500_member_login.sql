-- The phone number is a login name, not proof of phone ownership.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  contact text := nullif(new.phone,'');
begin
  if new.raw_app_meta_data->>'sangga_login' = 'v1' then
    contact := new.raw_app_meta_data->>'contact';
    if contact is null or contact !~ '^8210[0-9]{8}$'
       or coalesce(btrim(new.raw_user_meta_data->>'name'),'') = '' then
      raise exception 'Invalid profile';
    end if;
  end if;
  insert into public.users(id,name,phone)
  values(new.id, btrim(new.raw_user_meta_data->>'name'), contact);
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create schema if not exists sangga_private;
revoke all on schema sangga_private from public, anon, authenticated;
create table sangga_private.access_limits (
  bucket text primary key,
  expires_at timestamptz not null,
  attempts integer not null
);
alter table sangga_private.access_limits enable row level security;
create index access_limits_expiry on sangga_private.access_limits(expires_at);

-- Only the server may resolve an opaque Supabase identity or consume quota.
create function public.sangga_auth_lookup(contact text, client_ip text, registering boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  k text;
  tries integer;
  identity_email text;
  lookup_id uuid;
begin
  delete from sangga_private.access_limits where expires_at <= now();
  foreach k in array array[
    case when registering then 'signup:' else 'login:' end || md5(client_ip),
    'contact:' || md5(contact)
  ] loop
    insert into sangga_private.access_limits as a(bucket,expires_at,attempts)
    values(k,now()+interval '10 minutes',1)
    on conflict(bucket) do update set attempts=a.attempts+1
    returning attempts into tries;
    if tries > (case when k like 'contact:%' then 12 when registering then 8 else 60 end) then
      return jsonb_build_object('limited',true);
    end if;
  end loop;
  select a.email,a.id into identity_email,lookup_id
  from public.users p join auth.users a on a.id=p.id
  where p.phone=contact and a.raw_app_meta_data->>'sangga_login'='v1';
  return jsonb_build_object('email',identity_email,'id',lookup_id);
end;
$$;
revoke all on function public.sangga_auth_lookup(text,text,boolean) from public,anon,authenticated;
grant execute on function public.sangga_auth_lookup(text,text,boolean) to service_role;
