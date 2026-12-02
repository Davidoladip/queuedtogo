-- Personal invitations for RSVP forms.
--
-- A host adds named guests to an RSVP form; each gets a private link (/f/<business>/<form>?i=<token>) that opens the
-- invitation with their name on the envelope, the RSVP filled in for them and their own seat limit. The host can
-- email it from QueuedToGo or copy the link. Forms can be invite-only (checked by the server before saving an RSVP).
--
-- Who can do what: every team member can see the invitations; owners and admins add, edit and remove them, and
-- send them (sending runs on the server). Columns the server manages (token, sending, opened, reply) can't be
-- written by signed-in users. New table only; nothing existing changes.

create table public.invitations (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations (id) on delete cascade,
  form_id        uuid not null,
  name           text not null check (char_length(btrim(name)) between 1 and 120),
  email          text check (email is null or (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  party_max      smallint not null default 1 check (party_max between 1 and 50),
  token          text not null unique
                 default encode(sha256((gen_random_uuid()::text || gen_random_uuid()::text)::bytea), 'hex')
                 check (token ~ '^[0-9a-f]{64}$'),
  rsvp_id        uuid,
  sent_at        timestamptz,
  last_sent_at   timestamptz,
  send_count     smallint not null default 0 check (send_count between 0 and 20),
  opened_at      timestamptz,
  email_opt_out  boolean not null default false,
  created_by     uuid default auth.uid() references auth.users (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (id, org_id),
  foreign key (form_id, org_id) references public.forms (id, org_id) on delete cascade,
  foreign key (rsvp_id, org_id) references public.rsvps (id, org_id) on delete set null (rsvp_id)
);
comment on table public.invitations is 'Personal invitations to an RSVP form: one private link per invited guest (or household).';
create index invitations_form_idx on public.invitations (form_id, created_at);
create index invitations_org_idx on public.invitations (org_id);
create unique index invitations_form_email_idx on public.invitations (form_id, lower(email)) where email is not null;
create unique index invitations_rsvp_idx on public.invitations (rsvp_id) where rsvp_id is not null;

create trigger invitations_updated_at before update on public.invitations for each row execute function public.set_updated_at();
create trigger invitations_org_fixed before update on public.invitations for each row execute function public.prevent_org_change();

/** Invitations stay on their form, only go on RSVP forms, and a form has at most 2,000. */
create or replace function public.invitations_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.form_id <> old.form_id then
    raise exception 'An invitation can''t move to another form.' using errcode = 'P0001';
  end if;
  if tg_op = 'INSERT' then
    if (select coalesce(f.settings ->> 'mode', '') from public.forms f where f.id = new.form_id) <> 'rsvp' then
      raise exception 'Personal invitations are for RSVP forms. Switch the form to RSVP in its settings first.' using errcode = 'P0001';
    end if;
    if (select count(*) from public.invitations i where i.form_id = new.form_id) >= 2000 then
      raise exception 'A form can have up to 2,000 invitations.' using errcode = 'P0001';
    end if;
  end if;
  new.name := btrim(new.name);
  new.email := nullif(lower(btrim(new.email)), '');
  return new;
end;
$$;
revoke execute on function public.invitations_guard() from public, anon, authenticated;
create trigger invitations_guard before insert or update on public.invitations for each row execute function public.invitations_guard();

alter table public.invitations enable row level security;
create policy "Members can view their business's invitations" on public.invitations
  for select to authenticated using ((select public.is_org_member(org_id)));
create policy "Owners and admins can add invitations" on public.invitations
  for insert to authenticated with check ((select public.has_org_role(org_id, array['owner', 'admin']::public.org_role[])));
create policy "Owners and admins can edit invitations" on public.invitations
  for update to authenticated using ((select public.has_org_role(org_id, array['owner', 'admin']::public.org_role[])))
  with check ((select public.has_org_role(org_id, array['owner', 'admin']::public.org_role[])));
create policy "Owners and admins can remove invitations" on public.invitations
  for delete to authenticated using ((select public.has_org_role(org_id, array['owner', 'admin']::public.org_role[])));
revoke all on public.invitations from anon;
revoke insert, update, delete, truncate, references, trigger on public.invitations from authenticated;
grant select, delete on public.invitations to authenticated;
grant insert (org_id, form_id, name, email, party_max) on public.invitations to authenticated;
grant update (name, email, party_max) on public.invitations to authenticated;
