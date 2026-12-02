-- Tenant-isolation, role and audit tests. Run with scripts/test-db.sh.
-- Each check raises an exception on failure, so the run stops at the first broken rule.
\set ON_ERROR_STOP 1
set client_min_messages = warning;

create schema tests;
grant usage on schema tests to anon, authenticated, service_role;

create table tests.ids (k text primary key, v uuid);
grant select, insert on tests.ids to anon, authenticated, service_role;
create table tests.vals (k text primary key, v text);
grant select, insert, update on tests.vals to anon, authenticated, service_role;
create table tests.passed (n serial, label text);
grant insert, select on tests.passed to anon, authenticated, service_role;
grant usage on sequence tests.passed_n_seq to anon, authenticated, service_role;

create function tests.id(k text) returns uuid language sql stable as $$ select v from tests.ids where ids.k = id.k $$;
create function tests.val(k text) returns text language sql stable as $$ select v from tests.vals where vals.k = val.k $$;
create function tests.ok(cond boolean, label text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAILED: %', label; end if;
  insert into tests.passed (label) values (label);
end $$;
create function tests.fails(stmt text, label text) returns void language plpgsql as $$
declare errored boolean := false; msg text;
begin
  begin execute stmt; exception when others then errored := true; msg := sqlerrm; end;
  if not errored then raise exception 'FAILED (no error): % -- %', label, stmt; end if;
  insert into tests.passed (label) values (label || '  [' || left(msg, 70) || ']');
end $$;
create function tests.affects(stmt text, expected int, label text) returns void language plpgsql as $$
declare n int;
begin
  execute stmt; get diagnostics n = row_count;
  if n <> expected then raise exception 'FAILED: % (affected %, expected %)', label, n, expected; end if;
  insert into tests.passed (label) values (label);
end $$;
create function tests.login(who text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', tests.id(who), 'email', who || '@example.com', 'role', 'authenticated')::text, false);
  execute 'set role authenticated';
end $$;
create function tests.anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', false);
  execute 'set role anon';
end $$;
grant execute on all functions in schema tests to anon, authenticated, service_role;

-- ---------------------------------------------------------------- users
insert into auth.users (id, email, raw_user_meta_data) values
  (gen_random_uuid(), 'alice@example.com', '{"full_name":"Alice Owner"}'),
  (gen_random_uuid(), 'bob@example.com',   '{"full_name":"Bob Other"}'),
  (gen_random_uuid(), 'carol@example.com', '{"full_name":"Carol Admin"}'),
  (gen_random_uuid(), 'dan@example.com',   '{"full_name":"Dan Member"}');
insert into tests.ids select split_part(email, '@', 1), id from auth.users;
select tests.ok((select count(*) from public.profiles) = 4, 'profiles are created automatically for new users');
select tests.ok((select full_name from public.profiles where id = tests.id('alice')) = 'Alice Owner', 'profile copies the full name');

-- ---------------------------------------------------------------- businesses
select tests.anon();
select tests.fails($$select public.create_organization('Sneaky', 'sneaky')$$, 'anonymous visitors cannot create a business');
reset role;

select tests.login('alice');
insert into tests.ids select 'orgA', (public.create_organization('Threadtogo', 'threadtogo')).id;
select tests.ok((select count(*) from public.workflow_stages where org_id = tests.id('orgA')) = 6, 'a new business gets the 6 default stages');
select tests.ok((select role from public.organization_members where org_id = tests.id('orgA') and user_id = tests.id('alice')) = 'owner', 'the creator becomes owner');
select tests.fails($$select public.create_organization('Copycat', 'threadtogo')$$, 'business URLs are unique');
select tests.fails($$select public.create_organization('Bad', 'Bad Slug!')$$, 'business URLs are validated');
select tests.fails($$insert into public.organizations (name, slug) values ('Direct', 'direct-insert')$$, 'businesses cannot be inserted directly');
select tests.fails($$update public.organizations set next_job_number = 1 where id = tests.id('orgA')$$, 'order counter cannot be edited from the app');
select tests.affects($$update public.organizations set name = 'Threadtogo Ltd' where id = tests.id('orgA')$$, 1, 'owner can rename the business');
reset role;

select tests.login('bob');
insert into tests.ids select 'orgB', (public.create_organization('Embroitogo', 'embroitogo')).id;
select tests.ok((select count(*) from public.organizations) = 1, 'bob sees only his own business');
select tests.ok((select count(*) from public.workflow_stages) = 6, 'bob sees only his own stages');
select tests.ok((select count(*) from public.organization_members) = 1, 'bob sees only his own team');
select tests.ok((select count(*) from public.profiles) = 1, 'bob sees only his own profile');
select tests.affects($$update public.organizations set name = 'Hacked' where id = tests.id('orgA')$$, 0, 'bob cannot rename another business');
select tests.affects($$delete from public.organizations where id = tests.id('orgA')$$, 0, 'bob cannot delete another business');
select tests.fails($$insert into public.organization_members (org_id, user_id, role) values (tests.id('orgA'), tests.id('bob'), 'owner')$$, 'bob cannot add himself to another business');
with x as (insert into public.forms (org_id, title, slug) values (tests.id('orgB'), 'Bob form', 'bob-form') returning id) insert into tests.ids select 'formB', id from x;
reset role;

-- ---------------------------------------------------------------- forms and fields
select tests.login('alice');
with x as (insert into public.forms (org_id, title, slug, design) values (tests.id('orgA'), 'Food Fest', 'food-fest', '{"v":1,"theme":{"accent":"#E8633A"}}') returning id) insert into tests.ids select 'formA', id from x;
select tests.ok((select created_by from public.forms where id = tests.id('formA')) = tests.id('alice'), 'form records who created it');
select tests.fails($$insert into public.forms (org_id, title, slug) values (tests.id('orgB'), 'Planted', 'planted')$$, 'alice cannot create a form in another business');
select tests.ok((select count(*) from public.forms where id = tests.id('formB')) = 0, 'alice cannot see another business''s form');
select tests.affects($$update public.forms set title = 'Mine now' where id = tests.id('formB')$$, 0, 'alice cannot edit another business''s form');
select tests.fails($$insert into public.form_fields (org_id, form_id, position, type, label) values (tests.id('orgA'), tests.id('formB'), 0, 'short', 'x')$$, 'a field cannot point at another business''s form (composite key)');
select tests.affects($$insert into public.form_fields (org_id, form_id, position, type, label) values (tests.id('orgA'), tests.id('formA'), 90, 'colors', 'Colour')$$, 1, 'a form can have a colour-swatch question');
select tests.affects($$insert into public.form_fields (org_id, form_id, position, type, label) values (tests.id('orgA'), tests.id('formA'), 92, 'icons', 'Vibe')$$, 1, 'a form can have an icon choice question');
delete from public.form_fields where form_id = tests.id('formA') and position = 92;
delete from public.form_fields where form_id = tests.id('formA') and position = 90;
select tests.fails($$insert into public.form_fields (org_id, form_id, position, type, label) values (tests.id('orgA'), tests.id('formA'), 91, 'bogus', 'x')$$, 'unknown question types are still refused');
insert into public.form_fields (org_id, form_id, position, type, label, required) values
  (tests.id('orgA'), tests.id('formA'), 0, 'short', 'Your name', true),
  (tests.id('orgA'), tests.id('formA'), 1, 'submit', '', false);
select tests.fails($$insert into public.form_fields (org_id, form_id, position, type) values (tests.id('orgA'), tests.id('formA'), 2, 'submit')$$, 'a form has only one submit block');
select tests.fails($$insert into public.form_fields (org_id, form_id, position, type) values (tests.id('orgA'), tests.id('formA'), 2, 'script')$$, 'unknown block types are rejected');
select tests.fails($$update public.forms set status = 'live' where id = tests.id('formA')$$, 'a form cannot go live before it is published');
select tests.fails($$update public.forms set published_config = '{}' where id = tests.id('formA')$$, 'the published snapshot cannot be written directly');
select tests.fails($$update public.forms set org_id = tests.id('orgB') where id = tests.id('formA')$$, 'a form cannot be moved to another business');
select tests.ok(public.publish_form(tests.id('formA')) = 1, 'publishing creates version 1');
select tests.ok((select jsonb_array_length(published_config -> 'fields') from public.forms where id = tests.id('formA')) = 2, 'the snapshot holds the saved fields');
update public.forms set status = 'live' where id = tests.id('formA');
update public.form_fields set label = 'Draft change' where form_id = tests.id('formA') and position = 0;
reset role;

select tests.login('bob');
select tests.fails($$select public.publish_form(tests.id('formA'))$$, 'bob cannot publish another business''s form');
reset role;

-- ---------------------------------------------------------------- public reads
select tests.anon();
select tests.ok((select count(*) from public.forms) = 0, 'anonymous visitors cannot read the forms table');
select tests.ok((select count(*) from public.organizations) = 0, 'anonymous visitors cannot read businesses');
select tests.ok((public.get_public_form('threadtogo', 'food-fest') -> 'config' -> 'fields' -> 0 ->> 'label') = 'Your name', 'public form renders the published snapshot, not the draft');
select tests.ok(public.get_public_form('embroitogo', 'bob-form') is null, 'draft forms are not public');
select tests.ok(public.get_public_form('threadtogo', 'nope') is null, 'unknown forms return nothing');
reset role;

-- ---------------------------------------------------------------- invitations and roles
select tests.login('alice');
insert into tests.vals values ('invite', public.create_invitation(tests.id('orgA'), 'Carol@Example.com', 'admin'));
insert into tests.vals values ('invite_dan', public.create_invitation(tests.id('orgA'), 'dan@example.com', 'member'));
select tests.fails($$select public.create_invitation(tests.id('orgA'), 'x@example.com', 'owner')$$, 'nobody can be invited straight in as owner');
select tests.ok((select count(*) from public.organization_invitations where org_id = tests.id('orgA')) = 2, 'owner sees open invitations');
select tests.fails($$select token_hash from public.organization_invitations$$, 'invitation token hashes are not readable');
insert into tests.vals values ('invite_old', public.create_invitation(tests.id('orgA'), 'erin@example.com', 'member'));
insert into tests.vals values ('invite_new', public.create_invitation(tests.id('orgA'), 'erin@example.com', 'admin'));
select tests.ok((select count(*) from public.organization_invitations where email = 'erin@example.com') = 1 and (select role from public.organization_invitations where email = 'erin@example.com') = 'admin', 'inviting the same email again replaces the open invitation');
select tests.ok((select count(*) from public.get_invitation(tests.val('invite_old'))) = 0 and (select count(*) from public.get_invitation(tests.val('invite_new'))) = 1, 'the replaced invitation link stops working');
reset role;

select tests.login('bob');
select tests.fails($$select public.create_invitation(tests.id('orgA'), 'bob2@example.com', 'member')$$, 'outsiders cannot invite people');
select tests.fails($$select public.accept_invitation(tests.val('invite'))$$, 'an invitation only works for the invited email');
reset role;

select tests.login('carol');
select tests.ok((select org_name from public.get_invitation(tests.val('invite'))) = 'Threadtogo Ltd', 'invitee can preview the business name');
select tests.ok(public.accept_invitation(tests.val('invite')) = 'threadtogo', 'carol accepts and joins');
select tests.fails($$select public.accept_invitation(tests.val('invite'))$$, 'an invitation can be used only once');
select tests.ok((select role from public.organization_members where org_id = tests.id('orgA') and user_id = tests.id('carol')) = 'admin', 'carol joined with the invited role');
select tests.ok((select count(*) from public.profiles) = 2, 'carol can now see her teammate''s profile');
select tests.fails($$update public.organization_members set role = 'owner' where org_id = tests.id('orgA') and user_id = tests.id('carol')$$, 'an admin cannot make herself owner');
select tests.fails($$delete from public.organization_members where org_id = tests.id('orgA') and user_id = tests.id('alice')$$, 'an admin cannot remove an owner');
reset role;

select tests.login('dan');
select public.accept_invitation(tests.val('invite_dan'));
select tests.affects($$update public.organization_members set role = 'admin' where org_id = tests.id('orgA') and user_id = tests.id('dan')$$, 0, 'a member cannot promote himself');
select tests.affects($$delete from public.workflow_stages where org_id = tests.id('orgA')$$, 0, 'a member cannot delete stages');
select tests.ok((select count(*) from public.organization_invitations) = 0, 'members cannot see invitations');
reset role;

select tests.login('alice');
select tests.fails($$delete from public.organization_members where org_id = tests.id('orgA') and user_id = tests.id('alice')$$, 'the last owner cannot leave');
select tests.fails($$update public.organization_members set role = 'member' where org_id = tests.id('orgA') and user_id = tests.id('alice')$$, 'the last owner cannot demote herself');
select tests.affects($$update public.organization_members set role = 'owner' where org_id = tests.id('orgA') and user_id = tests.id('carol')$$, 1, 'an owner can make an admin an owner');
select tests.affects($$update public.organization_members set role = 'admin' where org_id = tests.id('orgA') and user_id = tests.id('dan')$$, 1, 'an owner can promote a member to admin');
reset role;
select tests.login('dan');
select tests.fails($$delete from public.organization_members where org_id = tests.id('orgA') and user_id = tests.id('carol')$$, 'an admin cannot remove an owner, even when other owners remain');
reset role;

-- ---------------------------------------------------------------- customers, jobs and audit history
select tests.login('alice');
with x as (insert into public.customers (org_id, name, phone, email, preferred_channel, consent_updates) values (tests.id('orgA'), 'Lena Ortiz', '+15555550142', 'lena@example.com', 'sms', true) returning id) insert into tests.ids select 'custA', id from x;
select tests.fails($$insert into public.customers (org_id, name, phone) values (tests.id('orgA'), 'Bad phone', '555-0142')$$, 'phone numbers must be E.164 (+1...)');
insert into tests.ids select 'stage0', id from public.workflow_stages where org_id = tests.id('orgA') and position = 0;
insert into tests.ids select 'stage2', id from public.workflow_stages where org_id = tests.id('orgA') and position = 2;
insert into tests.ids select 'stageB', id from public.workflow_stages where org_id = tests.id('orgB') and position = 0;
reset role;
-- (stageB was invisible to alice, so fetch it as the database owner)
insert into tests.ids select 'stageB2', id from public.workflow_stages where org_id = tests.id('orgB') and position = 0;
select tests.login('alice');
with x as (insert into public.jobs (org_id, stage_id, form_id, customer_id, title) values (tests.id('orgA'), tests.id('stage0'), tests.id('formA'), tests.id('custA'), '1 × Apron') returning id) insert into tests.ids select 'jobA', id from x;
select tests.ok((select number from public.jobs where id = tests.id('jobA')) = 1001, 'jobs get per-business order numbers starting at 1001');
select tests.ok((select char_length(tracking_token) from public.jobs where id = tests.id('jobA')) = 64, 'jobs get a long random tracking token');
select tests.fails($$insert into public.jobs (org_id, stage_id, title, tracking_token) values (tests.id('orgA'), tests.id('stage0'), 'x', 'chosen-token-chosen-token-chosen-token')$$, 'tracking tokens cannot be chosen by the app');
select tests.fails($$insert into public.jobs (org_id, stage_id, title) values (tests.id('orgA'), tests.id('stageB2'), 'Wrong stage')$$, 'a job cannot use another business''s stage');
select tests.fails($$update public.jobs set assignee_id = tests.id('bob') where id = tests.id('jobA')$$, 'jobs can only be assigned to team members');
update public.jobs set stage_id = tests.id('stage2'), assignee_id = tests.id('dan'), due_date = current_date + 3 where id = tests.id('jobA');
select tests.ok((select count(*) from public.job_events where job_id = tests.id('jobA')) = 4, 'job changes are written to the audit history (created, stage, assignee, due date)');
select tests.ok((select actor_id from public.job_events where job_id = tests.id('jobA') and type = 'stage_changed') = tests.id('alice'), 'the audit history records who made the change');
insert into public.job_events (org_id, job_id, actor_id, type, body) values (tests.id('orgA'), tests.id('jobA'), tests.id('alice'), 'note', 'Customer wants gold thread');
select tests.fails($$insert into public.job_events (org_id, job_id, actor_id, type) values (tests.id('orgA'), tests.id('jobA'), tests.id('alice'), 'stage_changed')$$, 'people cannot fake audit events');
select tests.fails($$insert into public.job_events (org_id, job_id, actor_id, type, body) values (tests.id('orgA'), tests.id('jobA'), tests.id('carol'), 'note', 'x')$$, 'notes cannot be written in someone else''s name');
select tests.fails($$update public.job_events set body = 'edited' where job_id = tests.id('jobA')$$, 'audit history cannot be edited');
select tests.fails($$delete from public.job_events where job_id = tests.id('jobA')$$, 'audit history cannot be deleted');
reset role;

select tests.login('bob');
select tests.ok((select count(*) from public.jobs) = 0, 'bob cannot see another business''s jobs');
select tests.ok((select count(*) from public.customers) = 0, 'bob cannot see another business''s customers');
select tests.ok((select count(*) from public.job_events) = 0, 'bob cannot see another business''s job history');
select tests.affects($$update public.jobs set title = 'x' where id = tests.id('jobA')$$, 0, 'bob cannot edit another business''s job');
reset role;

select tests.anon();
select tests.ok((select count(*) from public.jobs) = 0, 'anonymous visitors cannot read jobs');
insert into tests.vals select 'track', public.get_job_tracking((select tracking_token from public.jobs limit 1))::text;
reset role;
insert into tests.vals select 'token', tracking_token from public.jobs where id = tests.id('jobA');
select tests.anon();
update tests.vals set v = public.get_job_tracking(tests.val('token'))::text where k = 'track';
select tests.ok((tests.val('track')::jsonb ->> 'number')::int = 1001, 'tracking link shows the order');
select tests.ok(tests.val('track') not like '%Lena%' and tests.val('track') not like '%gold thread%' and tests.val('track') not like '%5555550142%', 'tracking shows no customer details or internal notes');
select tests.ok(jsonb_array_length(tests.val('track')::jsonb -> 'stages') = 6, 'tracking shows the stage list');
select tests.ok(public.get_job_tracking('short') is null, 'short tracking tokens are rejected');
reset role;

-- ---------------------------------------------------------------- submissions are server-only
select tests.login('alice');
select tests.fails($$insert into public.form_submissions (org_id, form_id, form_version, answers) values (tests.id('orgA'), tests.id('formA'), 1, '{}')$$, 'browsers cannot write submissions directly');
reset role;
select tests.anon();
select tests.fails($$insert into public.form_submissions (org_id, form_id, form_version, answers) values (tests.id('orgA'), tests.id('formA'), 1, '{}')$$, 'anonymous visitors cannot write submissions directly');
reset role;
set role service_role;
insert into public.form_submissions (org_id, form_id, form_version, answers, customer_id) values (tests.id('orgA'), tests.id('formA'), 1, '{"name":"Lena"}', tests.id('custA'));
reset role;
select tests.login('carol');
select tests.ok((select count(*) from public.form_submissions) = 1, 'team members can read submissions');
reset role;

-- ---------------------------------------------------------------- storage
select tests.login('alice');
select tests.affects(format($$insert into storage.objects (bucket_id, name) values ('form-assets', '%s/forms/banner.png')$$, tests.id('orgA')), 1, 'members can upload artwork to their business folder');
select tests.fails(format($$insert into storage.objects (bucket_id, name) values ('form-assets', '%s/forms/planted.png')$$, tests.id('orgB')), 'members cannot upload into another business''s folder');
select tests.fails($$insert into storage.objects (bucket_id, name) values ('form-assets', 'not-a-uuid/x.png')$$, 'uploads outside a business folder are refused');
select tests.fails(format($$insert into storage.objects (bucket_id, name) values ('submission-uploads', '%s/x.pdf')$$, tests.id('orgA')), 'customer uploads cannot be written from the browser');
select tests.fails(format($$insert into public.files (org_id, bucket, path, kind, mime_type, size_bytes, uploaded_by) values (tests.id('orgA'), 'form-assets', '%s/a.exe', 'artwork', 'application/x-msdownload', 10, tests.id('alice'))$$, tests.id('orgA')), 'file types outside the allowed list are rejected');
select tests.fails(format($$insert into public.files (org_id, bucket, path, kind, mime_type, size_bytes, uploaded_by) values (tests.id('orgA'), 'form-assets', '%s/big.png', 'artwork', 'image/png', 20000000, tests.id('alice'))$$, tests.id('orgA')), 'files over 10 MB are rejected');
select tests.fails(format($$insert into public.files (org_id, bucket, path, kind, mime_type, size_bytes, uploaded_by) values (tests.id('orgA'), 'form-assets', '%s/x.png', 'artwork', 'image/png', 10, tests.id('alice'))$$, tests.id('orgB')), 'file records must live in their business folder');
reset role;
select tests.login('bob');
select tests.ok((select count(*) from storage.objects) = 0, 'bob cannot list another business''s files');
reset role;

-- ---------------------------------------------------------------- profile pictures
select tests.login('alice');
select tests.affects(format($$insert into storage.objects (bucket_id, name) values ('avatars', '%s/%s.webp')$$, tests.id('alice'), gen_random_uuid()), 1, 'people can upload a profile picture to their own folder');
select tests.fails(format($$insert into storage.objects (bucket_id, name) values ('avatars', '%s/%s.webp')$$, tests.id('bob'), gen_random_uuid()), 'people cannot upload into someone else''s picture folder');
select tests.affects(format($$update public.profiles set avatar_path = '%s/%s.webp' where id = '%s'$$, tests.id('alice'), gen_random_uuid(), tests.id('alice')), 1, 'people can set their own profile picture');
select tests.fails(format($$update public.profiles set avatar_path = '%s/%s.webp' where id = '%s'$$, tests.id('bob'), gen_random_uuid(), tests.id('alice')), 'a profile picture must be inside the person''s own folder');
select tests.fails(format($$update public.profiles set avatar_path = '%s/x.svg' where id = '%s'$$, tests.id('alice'), tests.id('alice')), 'profile pictures must be PNG, JPG or WebP');
select tests.affects(format($$update public.profiles set avatar_path = '%s/%s.png' where id = '%s'$$, tests.id('bob'), gen_random_uuid(), tests.id('bob')), 0, 'people cannot change someone else''s profile picture');
update public.profiles set avatar_path = null where id = tests.id('alice');
reset role;
select tests.login('bob');
select tests.ok((select count(*) from storage.objects where bucket_id = 'avatars') = 0, 'people cannot list others'' picture files');
reset role;

-- ---------------------------------------------------------------- saving drafts (form builder)
insert into tests.ids values ('fld1', gen_random_uuid()), ('fld2', gen_random_uuid()), ('fldSub', gen_random_uuid());
select tests.login('dan');
select public.save_form_draft(tests.id('formA'),
  jsonb_build_object('title', 'Food Fest 2026', 'slug', 'food-fest', 'submit_label', 'Place order',
                     'design', '{"v":1,"theme":{"accent":"#E8633A"}}'::jsonb),
  jsonb_build_array(
    jsonb_build_object('id', tests.id('fld1'), 'type', 'short', 'label', 'Name', 'required', true),
    jsonb_build_object('id', tests.id('fld2'), 'type', 'choice', 'label', 'Size', 'options', '["S","M"]'::jsonb),
    jsonb_build_object('id', tests.id('fldSub'), 'type', 'submit')));
select tests.ok((select title from public.forms where id = tests.id('formA')) = 'Food Fest 2026', 'a member can save a draft');
select tests.ok((select string_agg(type, ',' order by position) from public.form_fields where form_id = tests.id('formA')) = 'short,choice,submit', 'saving replaces the fields in order');
select tests.ok((public.get_public_form('threadtogo', 'food-fest') -> 'config' ->> 'title') <> 'Food Fest 2026', 'saving a draft does not change the published form');
select tests.fails($$select public.save_form_draft(tests.id('formA'), '{"title":"x","slug":"food-fest","submit_label":"Go"}', jsonb_build_array(jsonb_build_object('id', tests.id('fld1'), 'type', 'script')))$$, 'unknown block types are rejected');
select tests.ok((select count(*) from public.form_fields where form_id = tests.id('formA')) = 3, 'a rejected save changes nothing');
reset role;
select tests.login('bob');
select tests.fails($$select public.save_form_draft(tests.id('formA'), '{"title":"hacked","slug":"food-fest","submit_label":"Go"}', '[]')$$, 'bob cannot save another business''s form');
select tests.fails(format($$select public.save_form_draft(%L, '{"title":"Bob","slug":"bob-form","submit_label":"Go"}', jsonb_build_array(jsonb_build_object('id', %L, 'type', 'short')))$$, tests.id('formB'), tests.id('fld1')), 'bob cannot take over another form''s field by its id');
reset role;
select tests.ok((select form_id from public.form_fields where id = tests.id('fld1')) = tests.id('formA') and (select label from public.form_fields where id = tests.id('fld1')) = 'Name', 'the other business''s field is untouched');
select tests.login('alice');
select tests.affects(format($$insert into storage.objects (bucket_id, name) values ('form-assets', '%s/forms/x/y.webp')$$, tests.id('orgA')), 1, 'members can upload builder artwork');
reset role;

-- ---------------------------------------------------------------- public submissions (Stage 6)
insert into tests.vals values ('ver', (select published_version::text from public.forms where id = tests.id('formA')));
select tests.ok((public.get_public_form('threadtogo', 'food-fest') ->> 'version')::int = tests.val('ver')::int, 'the public form includes its published version');
select tests.anon();
select tests.fails($$select public.submit_form(gen_random_uuid(), tests.id('formA'), 1, '{}', '{}', false, 'x', null, '[]', null, null, null)$$, 'visitors cannot call submit_form directly');
reset role;
select tests.login('alice');
select tests.fails($$select public.submit_form(gen_random_uuid(), tests.id('formA'), 1, '{}', '{}', false, 'x', null, '[]', null, null, null)$$, 'signed-in users cannot call submit_form directly');
reset role;

set role service_role;
insert into tests.ids values ('sub1', gen_random_uuid());
insert into tests.vals values ('r1', (select public.submit_form(tests.id('sub1'), tests.id('formA'), tests.val('ver')::int,
  '{"name":{"label":"Your name","value":"Lena Ortiz"}}', '{"name":"Lena O.","email":"LENA@example.com","phone":"+15555550142","channel":"sms"}',
  true, 'Food Fest · Lena', '1 × Hoodie', jsonb_build_array(jsonb_build_object('path', tests.id('orgA') || '/subs/a.png', 'mime', 'image/png', 'size', 1200, 'name', 'logo.png')),
  'iphash-1', 'Mozilla/5.0', 'clientkey-000000000001')::text));
reset role;
select tests.ok((tests.val('r1')::jsonb ->> 'number')::int = 1002, 'a submission creates the next numbered job');
select tests.ok(char_length(tests.val('r1')::jsonb ->> 'tracking_token') = 64, 'the customer gets a tracking token');
select tests.ok((select customer_id from public.form_submissions where id = tests.id('sub1')) = tests.id('custA'), 'an existing customer is matched by email (any case)');
select tests.ok((select name from public.customers where id = tests.id('custA')) = 'Lena O.' and (select consent_updates from public.customers where id = tests.id('custA')), 'the customer record is updated with the new name and consent');
select tests.ok((select stage_id from public.jobs where submission_id = tests.id('sub1')) = tests.id('stage0'), 'new jobs start in the first production stage');
select tests.ok((select title || '|' || summary from public.jobs where submission_id = tests.id('sub1')) = 'Food Fest · Lena|1 × Hoodie', 'the job gets a title and summary');
select tests.ok((select count(*) from public.files where submission_id = tests.id('sub1') and bucket = 'submission-uploads') = 1, 'uploaded files are recorded with the submission');
select tests.ok((select count(*) from public.job_events where job_id = (select id from public.jobs where submission_id = tests.id('sub1')) and type = 'created') = 1, 'the new job starts its audit history');

set role service_role;
select tests.ok((public.submit_form(gen_random_uuid(), tests.id('formA'), tests.val('ver')::int, '{}', '{"name":"Lena"}', false, 'x', null, '[]', 'iphash-1', null, 'clientkey-000000000001') ->> 'number')::int = 1002,
  'a repeated click returns the first order instead of creating a second');
select tests.fails(format($$select public.submit_form(gen_random_uuid(), %L, %s, '{}', '{"name":"Old"}', false, 'x', null, '[]', null, null, null)$$, tests.id('formA'), tests.val('ver')::int - 1), 'answers to an older version of the form are refused');
select tests.fails(format($$select public.submit_form(gen_random_uuid(), %L, %s, '{}', '{"name":"Planted"}', false, 'x', null, jsonb_build_array(jsonb_build_object('path', %L, 'mime', 'image/png', 'size', 10, 'name', 'x')), null, null, null)$$,
  tests.id('formA'), tests.val('ver')::int, tests.id('orgB') || '/subs/x.png'), 'files must be in the business''s own folder');
select tests.fails(format($$select public.submit_form(gen_random_uuid(), %L, 0, '{}', '{"name":"x"}', false, 'x', null, '[]', null, null, null)$$, tests.id('formB')), 'draft forms do not take orders');
do $$ begin
  for i in 1..9 loop
    perform public.submit_form(gen_random_uuid(), tests.id('formA'), tests.val('ver')::int, '{}', jsonb_build_object('name', 'Guest ' || i), false, 'x', null, '[]', 'iphash-2', null, null);
  end loop;
end $$;
select tests.ok((select count(*) from public.form_submissions where source_ip_hash = 'iphash-2') = 9, 'ordinary repeat orders from one device are accepted');
select public.submit_form(gen_random_uuid(), tests.id('formA'), tests.val('ver')::int, '{}', '{"name":"Guest 10"}', false, 'x', null, '[]', 'iphash-2', null, null);
select tests.fails(format($$select public.submit_form(gen_random_uuid(), %L, %s, '{}', '{"name":"Guest 11"}', false, 'x', null, '[]', 'iphash-2', null, null)$$, tests.id('formA'), tests.val('ver')::int), 'more than 10 orders from one device in 10 minutes are refused');
reset role;
select tests.login('alice');
update public.forms set status = 'closed' where id = tests.id('formA');
reset role;
set role service_role;
select tests.fails(format($$select public.submit_form(gen_random_uuid(), %L, %s, '{}', '{"name":"Late"}', false, 'x', null, '[]', null, null, null)$$, tests.id('formA'), tests.val('ver')::int), 'closed forms do not take orders');
reset role;
select tests.login('alice');
update public.forms set status = 'live' where id = tests.id('formA');
select tests.ok((select count(*) from public.form_submissions where id = tests.id('sub1')) = 1, 'the business can read its submissions');
reset role;
select tests.login('bob');
select tests.ok((select count(*) from public.form_submissions) = 0 and (select count(*) from public.files) = 0, 'another business cannot read the submissions or files');
reset role;

-- ---------------------------------------------------------------- production board (Stage 7)
insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'finn@example.com', '{"full_name":"Finn Member"}');
insert into tests.ids select 'finn', id from auth.users where email = 'finn@example.com';
select tests.login('alice');
insert into tests.vals values ('invite_finn', public.create_invitation(tests.id('orgA'), 'finn@example.com', 'member'));
reset role;
select tests.login('finn');
select public.accept_invitation(tests.val('invite_finn'));
insert into tests.ids select 'final', id from public.workflow_stages where org_id = tests.id('orgA') and is_final;
select tests.affects($$update public.jobs set stage_id = tests.id('final') where id = tests.id('jobA') and stage_id = tests.id('stage2')$$, 1, 'a member can move a job');
select tests.ok((select completed_at is not null from public.jobs where id = tests.id('jobA')), 'moving a job to a final stage marks it complete');
select tests.affects($$update public.jobs set stage_id = tests.id('stage0') where id = tests.id('jobA') and stage_id = tests.id('stage2')$$, 0, 'a move from an out-of-date stage changes nothing (two people moving one job)');
select tests.affects($$update public.jobs set stage_id = tests.id('stage2') where id = tests.id('jobA') and stage_id = tests.id('final')$$, 1, 'a finished job can be reopened');
select tests.ok((select completed_at is null from public.jobs where id = tests.id('jobA')), 'reopening a job clears its completion time');
update public.jobs set completed_at = now() where id = tests.id('jobA');
select tests.ok((select completed_at is null from public.jobs where id = tests.id('jobA')), 'the completion time cannot be set by hand');
select tests.ok((select count(*) from public.job_events where job_id = tests.id('jobA') and type = 'stage_changed' and actor_id = tests.id('finn')) = 2, 'each move is recorded in the history with who made it');
select tests.affects($$update public.jobs set assignee_id = tests.id('finn'), priority = 2, due_date = current_date + 1 where id = tests.id('jobA')$$, 1, 'a member can assign a job, set its priority and due date');
select tests.fails($$update public.jobs set priority = 7 where id = tests.id('jobA')$$, 'priority must be 0 to 3');
select tests.fails($$update public.jobs set tracking_token = repeat('a', 64) where id = tests.id('jobA')$$, 'tracking links cannot be changed');
select tests.fails($$update public.jobs set number = 1 where id = tests.id('jobA')$$, 'order numbers cannot be changed');
insert into public.job_events (org_id, job_id, actor_id, type, body) values (tests.id('orgA'), tests.id('jobA'), tests.id('finn'), 'note', 'Thread ordered');
select tests.ok((select count(*) from public.job_events where job_id = tests.id('jobA') and type = 'note') = 2, 'a member can add a note');
select tests.affects($$update public.workflow_stages set name = 'Renamed' where org_id = tests.id('orgA')$$, 0, 'a member cannot rename stages');
select tests.fails(format($$select public.reorder_stages(%L, %L::uuid[])$$, tests.id('orgA'), (select array_agg(id order by position desc) from public.workflow_stages where org_id = tests.id('orgA'))), 'a member cannot reorder stages');
reset role;

select tests.login('alice');
insert into tests.vals values ('order', (select string_agg(id::text, ',' order by case when position = 1 then 99 else position end) from public.workflow_stages where org_id = tests.id('orgA')));
select public.reorder_stages(tests.id('orgA'), string_to_array(tests.val('order'), ',')::uuid[]);
select tests.ok((select string_agg(id::text, ',' order by position) from public.workflow_stages where org_id = tests.id('orgA')) = tests.val('order'), 'an owner can reorder stages');
select tests.ok((select string_agg(position::text, ',' order by position) from public.workflow_stages where org_id = tests.id('orgA')) = '0,1,2,3,4,5', 'stage positions stay in a clean sequence');
select tests.fails(format($$select public.reorder_stages(%L, %L::uuid[])$$, tests.id('orgA'), (select (array_agg(id order by position))[1:5] from public.workflow_stages where org_id = tests.id('orgA'))), 'a stage order with a stage missing is refused');
select tests.fails(format($$select public.reorder_stages(%L, %L::uuid[])$$, tests.id('orgA'), (select array_agg(case when position = 3 then tests.id('stageB2') else id end order by position) from public.workflow_stages where org_id = tests.id('orgA'))), 'another business''s stage cannot be slipped into the order');
select tests.fails(format($$select public.reorder_stages(%L, %L::uuid[])$$, tests.id('orgA'), (select array_agg(id order by is_final desc, position) from public.workflow_stages where org_id = tests.id('orgA'))), 'a final stage cannot be put first');
select tests.fails($$update public.workflow_stages set is_final = true where id = tests.id('stage0')$$, 'the first stage cannot be made a final stage');
select tests.fails($$delete from public.workflow_stages where id = tests.id('stage2')$$, 'a stage that still has jobs cannot be deleted');
do $$ begin
  for i in 7..12 loop
    insert into public.workflow_stages (org_id, name, position) values (tests.id('orgA'), 'Extra ' || i, i);
  end loop;
end $$;
select tests.fails($$insert into public.workflow_stages (org_id, name, position) values (tests.id('orgA'), 'Extra 13', 13)$$, 'a business can have up to 12 stages');
select tests.affects($$delete from public.workflow_stages where org_id = tests.id('orgA') and name like 'Extra %'$$, 6, 'empty stages can be deleted');
update public.workflow_stages set is_final = true where id = tests.id('stage2');
select tests.ok((select completed_at is not null from public.jobs where id = tests.id('jobA')), 'jobs complete when their stage is made final');
update public.workflow_stages set is_final = false where id = tests.id('stage2');
select tests.ok((select completed_at is null from public.jobs where id = tests.id('jobA')), 'jobs reopen when their stage stops being final');
reset role;

select tests.login('bob');
select tests.fails(format($$select public.reorder_stages(%L, %L::uuid[])$$, tests.id('orgA'), string_to_array(tests.val('order'), ',')::uuid[]), 'another business cannot reorder these stages');
select tests.affects($$update public.jobs set stage_id = tests.id('stage0') where id = tests.id('jobA')$$, 0, 'another business cannot move these jobs');
select tests.affects($$delete from public.workflow_stages where org_id = tests.id('orgB') and position > 0$$, 5, 'an owner can delete empty stages');
select tests.fails($$delete from public.workflow_stages where org_id = tests.id('orgB')$$, 'a business keeps at least one stage');
insert into public.jobs (org_id, stage_id, title) values (tests.id('orgB'), tests.id('stageB2'), 'Bob''s job');
reset role;

-- ---------------------------------------------------------------- customer text updates (Stage 8)
select tests.login('alice');
insert into tests.ids select 'qc', id from public.workflow_stages where org_id = tests.id('orgA') and name = 'Quality check';
insert into tests.ids select 'ready', id from public.workflow_stages where org_id = tests.id('orgA') and name = 'Ready for collection';
update public.jobs set stage_id = tests.id('stage0') where id = tests.id('jobA');
select tests.ok((select status || ':' || skip_reason from public.messages where job_id = tests.id('jobA') order by created_at desc, id limit 1) = 'skipped:Texting is switched off for this business.', 'no texts are sent until the business switches texting on');
select tests.affects($$update public.organizations set texting_enabled = true where id = tests.id('orgA')$$, 1, 'an owner can switch texting on');
update public.jobs set stage_id = tests.id('stage2') where id = tests.id('jobA');
select tests.ok((select count(*) from public.messages where job_id = tests.id('jobA') and stage_id = tests.id('stage2') and status = 'queued') = 1, 'moving a job to a stage that notifies the customer queues a text');
select tests.ok((select to_address = '+15555550142' and template = (select message_template from public.workflow_stages where id = tests.id('stage2')) and created_by = tests.id('alice')
  from public.messages where job_id = tests.id('jobA') and stage_id = tests.id('stage2') and status = 'queued'), 'the queued text has the customer''s number, the stage''s message and who moved the job');
insert into tests.vals values ('msgs', (select count(*)::text from public.messages where job_id = tests.id('jobA')));
update public.jobs set stage_id = tests.id('qc') where id = tests.id('jobA');
select tests.ok((select count(*)::text from public.messages where job_id = tests.id('jobA')) = tests.val('msgs'), 'stages that don''t notify the customer send nothing');
update public.jobs set stage_id = tests.id('stage2') where id = tests.id('jobA');
select tests.ok((select skip_reason from public.messages where job_id = tests.id('jobA') and stage_id = tests.id('stage2') order by created_at desc, status limit 1) like 'An update for this stage was already sent%', 'moving a job back and forth doesn''t text the customer twice for one stage');
update public.customers set consent_updates = false where id = tests.id('custA');
update public.jobs set stage_id = tests.id('ready') where id = tests.id('jobA');
select tests.ok((select skip_reason from public.messages where job_id = tests.id('jobA') and stage_id = tests.id('ready') order by created_at desc limit 1) = 'The customer didn''t agree to order updates.', 'customers who didn''t agree are never texted');
update public.customers set consent_updates = true, preferred_channel = 'whatsapp' where id = tests.id('custA');
update public.jobs set stage_id = tests.id('stage0') where id = tests.id('jobA');
select tests.ok((select skip_reason from public.messages where job_id = tests.id('jobA') and stage_id = tests.id('stage0') order by created_at desc limit 1) like 'WhatsApp updates%', 'customers who chose WhatsApp aren''t sent a text');
update public.customers set preferred_channel = 'sms' where id = tests.id('custA');
select tests.fails($$insert into public.messages (org_id, to_address, body) values (tests.id('orgA'), '+15555550100', 'spam')$$, 'the app cannot write messages directly');
select tests.fails($$update public.messages set status = 'delivered' where org_id = tests.id('orgA')$$, 'the app cannot change message statuses');
select tests.fails($$delete from public.messages where org_id = tests.id('orgA')$$, 'the message log cannot be deleted');
reset role;

select tests.login('finn');
select tests.ok((select count(*) from public.messages) >= 5, 'team members can read their business''s message log');
select tests.affects($$update public.organizations set texting_enabled = false where id = tests.id('orgA')$$, 0, 'members cannot switch texting off or on');
reset role;
select tests.login('bob');
select tests.ok((select count(*) from public.messages where org_id = tests.id('orgA')) = 0 and (select count(*) from public.messages) = (select count(*) from public.messages where org_id = tests.id('orgB')), 'another business cannot read the message log');
reset role;

set role service_role;
insert into tests.vals values ('webOrder', public.submit_form(gen_random_uuid(), tests.id('formA'), tests.val('ver')::int, '{}',
  '{"name":"Mia Chen","phone":"+15555550199","channel":"sms"}', true, 'Web order', null, '[]', null, null, null)::text);
reset role;
select tests.ok((select m.status = 'queued' and m.to_address = '+15555550199' and m.stage_id = tests.id('stage0')
  from public.messages m join public.jobs j on j.id = m.job_id where j.number = (tests.val('webOrder')::jsonb ->> 'number')::int),
  'a new online order queues its confirmation text');
update public.organizations set texting_enabled = false where id = tests.id('orgA');

-- ---------------------------------------------------------------- email updates and team alerts (Stage 9)
select tests.login('finn');
insert into public.member_alerts (org_id, user_id, new_order_email) values (tests.id('orgA'), tests.id('finn'), false);
select tests.fails($$insert into public.member_alerts (org_id, user_id, new_order_email) values (tests.id('orgA'), tests.id('alice'), false)$$, 'members cannot change someone else''s alert settings');
select tests.affects($$update public.organizations set email_enabled = true where id = tests.id('orgA')$$, 0, 'members cannot switch email on');
reset role;
select tests.login('bob');
select tests.ok((select count(*) from public.member_alerts) = 0, 'other businesses cannot see alert settings');
reset role;
select tests.login('alice');
select tests.affects($$update public.organizations set email_enabled = true, reply_to_email = 'hello@threadtogo.example' where id = tests.id('orgA')$$, 1, 'an owner can switch email on and set the reply-to address');
select tests.fails($$update public.organizations set reply_to_email = 'not an email' where id = tests.id('orgA')$$, 'the reply-to address must be an email');
reset role;

set role service_role;
insert into tests.vals values ('emailOrder', public.submit_form(gen_random_uuid(), tests.id('formA'), tests.val('ver')::int, '{}',
  '{"name":"Nora Diaz","email":"nora@example.com","channel":"email"}', true, 'Email order', null, '[]', null, null, null)::text);
reset role;
insert into tests.ids select 'emailJob', id from public.jobs where number = (tests.val('emailOrder')::jsonb ->> 'number')::int and org_id = tests.id('orgA');
select tests.ok((select count(*) from public.messages where job_id = tests.id('emailJob') and kind = 'confirmation' and channel = 'email' and to_address = 'nora@example.com' and status = 'queued') = 1, 'a new order queues a confirmation email to the customer');
select tests.ok((select count(*) from public.messages where job_id = tests.id('emailJob') and kind = 'stage_update') = 0, 'email customers don''t also get a separate "order received" update');
select tests.ok((select count(*) from public.messages where job_id = tests.id('emailJob') and kind = 'team_alert') = 3, 'team members get a new-order alert');
select tests.ok(not exists (select 1 from public.messages where job_id = tests.id('emailJob') and kind = 'team_alert' and to_address = 'finn@example.com'), 'a member who switched alerts off gets none');
select tests.login('alice');
update public.jobs set stage_id = tests.id('stage2') where id = tests.id('emailJob');
select tests.ok((select channel = 'email' and to_address = 'nora@example.com' and status = 'queued' from public.messages where job_id = tests.id('emailJob') and kind = 'stage_update'), 'customers who chose email get stage updates by email');
reset role;
insert into tests.vals select 'emailToken', tracking_token from public.jobs where id = tests.id('emailJob');
select tests.anon();
select tests.ok((public.get_job_tracking(tests.val('emailToken')) ->> 'updates_on')::boolean, 'the tracking page knows updates are on');
select tests.ok(public.stop_updates(tests.val('emailToken')), 'a customer can stop updates from their tracking link');
select tests.ok(not (public.get_job_tracking(tests.val('emailToken')) ->> 'updates_on')::boolean, 'after stopping, updates are off');
select tests.ok(not public.stop_updates('nope'), 'a made-up tracking link stops nothing');
select tests.ok((select count(*) from public.messages) = 0, 'visitors still cannot read messages');
reset role;
select tests.ok((select status from public.messages where job_id = tests.id('emailJob') and kind = 'stage_update') = 'skipped'
  and (select not consent_updates from public.customers where email = 'nora@example.com'), 'stopping cancels waiting updates and records the choice');
select tests.login('alice');
update public.organizations set email_enabled = false where id = tests.id('orgA');
reset role;
set role service_role;
insert into tests.vals values ('quietOrder', public.submit_form(gen_random_uuid(), tests.id('formA'), tests.val('ver')::int, '{}',
  '{"name":"Omar Reed","email":"omar@example.com","channel":"email"}', true, 'Quiet order', null, '[]', null, null, null)::text);
reset role;
select tests.ok((select count(*) from public.messages m join public.jobs j on j.id = m.job_id where j.number = (tests.val('quietOrder')::jsonb ->> 'number')::int and m.kind in ('confirmation', 'team_alert')) = 0, 'with email switched off, no emails are queued');
select tests.fails($$insert into public.messages (org_id, channel, to_address) values (tests.id('orgA'), 'email', '+15555550100')$$, 'an email message needs an email address');

-- ---------------------------------------------------------------- RSVP mode (Stage 10)
select tests.login('alice');
update public.organizations set email_enabled = true where id = tests.id('orgA');
with x as (insert into public.forms (org_id, title, slug, event_date, settings) values (tests.id('orgA'), 'Launch Party', 'launch-party', current_date + 30,
  '{"mode":"rsvp","rsvp":{"capacity":5,"waitlist":true,"allowChange":true,"reminder":true}}') returning id) insert into tests.ids select 'formR', id from x;
insert into public.form_fields (org_id, form_id, position, type, label, options, required) values
  (tests.id('orgA'), tests.id('formR'), 0, 'rsvp', 'Will you come?', '["Yes","No","Maybe"]', true),
  (tests.id('orgA'), tests.id('formR'), 1, 'submit', '', '[]', false);
select tests.ok(public.publish_form(tests.id('formR')) = 1, 'an RSVP form with an RSVP question can be published');
update public.forms set status = 'live' where id = tests.id('formR');
reset role;
insert into tests.vals values ('rver', '1');

create function tests.rsvp(email text, status text, party int, key text default null) returns jsonb language sql as $$
  select public.submit_rsvp(gen_random_uuid(), tests.id('formR'), 1, '{}', jsonb_build_object('name', split_part(email, '@', 1), 'email', email), status, party, '[]', null, null, key)
$$;
grant execute on function tests.rsvp(text, text, int, text) to service_role;

select tests.anon();
select tests.fails($$select public.submit_rsvp(gen_random_uuid(), tests.id('formR'), 1, '{}', '{}', 'yes', 1, '[]', null, null, null)$$, 'visitors cannot call submit_rsvp directly');
select tests.fails($$select public.update_rsvp(repeat('a', 64), 'no', 0)$$, 'visitors cannot call update_rsvp directly');
reset role;
select tests.login('alice');
select tests.fails($$select public.submit_rsvp(gen_random_uuid(), tests.id('formR'), 1, '{}', '{}', 'yes', 1, '[]', null, null, null)$$, 'signed-in users cannot call submit_rsvp directly');
reset role;

-- personal invitations
select tests.login('alice');
select tests.affects($$insert into public.invitations (org_id, form_id, name, email, party_max) values (tests.id('orgA'), tests.id('formR'), '  Ada Okafor ', 'ADA@Example.com', 2)$$, 1, 'an owner can invite a guest to an RSVP form');
select tests.ok((select name = 'Ada Okafor' and email = 'ada@example.com' and token ~ '^[0-9a-f]{64}$' and send_count = 0 from public.invitations where form_id = tests.id('formR')), 'names and emails are tidied, and each invitation gets a private token');
select tests.fails($$insert into public.invitations (org_id, form_id, name, email) values (tests.id('orgA'), tests.id('formR'), 'Ada again', 'ada@example.com')$$, 'the same email can''t be invited twice to one event');
select tests.fails($$insert into public.invitations (org_id, form_id, name) values (tests.id('orgA'), tests.id('formA'), 'Order guest')$$, 'invitations are only for RSVP forms');
select tests.fails($$insert into public.invitations (org_id, form_id, name, party_max) values (tests.id('orgA'), tests.id('formR'), 'Too many', 99)$$, 'places are limited');
select tests.fails($$insert into public.invitations (org_id, form_id, name, token) values (tests.id('orgA'), tests.id('formR'), 'Chosen token', repeat('a', 64))$$, 'hosts can''t choose a token');
select tests.affects($$update public.invitations set party_max = 3, name = 'Ada and James' where form_id = tests.id('formR')$$, 1, 'an owner can change a guest''s name and places');
select tests.fails($$update public.invitations set send_count = 0, sent_at = now() where form_id = tests.id('formR')$$, 'hosts can''t fake sending');
select tests.fails($$update public.invitations set rsvp_id = null, opened_at = now() where form_id = tests.id('formR')$$, 'hosts can''t mark invitations opened or replied');
select tests.fails($$insert into public.invitations (org_id, form_id, name) values (tests.id('orgB'), tests.id('formR'), 'Wrong business')$$, 'invitations can''t be filed under another business');
reset role;
update public.organization_members set role = 'member' where org_id = tests.id('orgA') and user_id = tests.id('dan');
select tests.login('dan');
select tests.ok((select count(*) from public.invitations) = 1, 'team members can see the invitations');
select tests.fails($$insert into public.invitations (org_id, form_id, name) values (tests.id('orgA'), tests.id('formR'), 'By a member')$$, 'members can''t add invitations');
select tests.affects($$update public.invitations set party_max = 9$$, 0, 'members can''t change invitations');
select tests.affects($$delete from public.invitations$$, 0, 'members can''t remove invitations');
reset role;
update public.organization_members set role = 'admin' where org_id = tests.id('orgA') and user_id = tests.id('dan');
select tests.login('bob');
select tests.ok((select count(*) from public.invitations) = 0, 'another business can''t see the invitations');
select tests.fails($$insert into public.invitations (org_id, form_id, name) values (tests.id('orgB'), tests.id('formR'), 'Sneaky')$$, 'another business can''t invite guests to this form');
select tests.affects($$delete from public.invitations$$, 0, 'another business can''t remove them');
reset role;
select tests.anon();
select tests.fails($$select * from public.invitations$$, 'visitors can''t read invitations');
reset role;
-- the server links the reply; removing the RSVP keeps the invitation
with x as (insert into public.rsvps (org_id, form_id, name, status, party_size) values (tests.id('orgA'), tests.id('formR'), 'Ada and James', 'yes', 2) returning id) insert into tests.ids select 'rsvpInv', id from x;
update public.invitations set rsvp_id = tests.id('rsvpInv') where form_id = tests.id('formR');
select tests.ok((select rsvp_id from public.invitations where form_id = tests.id('formR')) = tests.id('rsvpInv'), 'the server can link a reply to its invitation');
select tests.fails($$insert into public.invitations (org_id, form_id, name, rsvp_id) select org_id, form_id, 'Second', rsvp_id from public.invitations where form_id = tests.id('formR')$$, 'one RSVP belongs to at most one invitation');
select tests.login('alice');
select tests.affects($$delete from public.invitations where form_id = tests.id('formR')$$, 1, 'an owner can remove an invitation');
reset role;
select tests.ok(exists (select 1 from public.rsvps where id = tests.id('rsvpInv')), 'removing an invitation keeps the guest''s RSVP');
delete from public.rsvps where id = tests.id('rsvpInv');
select tests.login('alice');

select tests.fails($$select public.queue_rsvp_reminders()$$, 'signed-in users cannot queue reminders');
reset role;

set role service_role;
insert into tests.vals values ('g1', tests.rsvp('ava@example.com', 'yes', 2, 'rsvpkey-0000000000001')::text);
select tests.ok(char_length(tests.val('g1')::jsonb ->> 'token') = 64 and (tests.val('g1')::jsonb ->> 'status') = 'yes' and not (tests.val('g1')::jsonb ->> 'waitlisted')::boolean, 'a guest can say yes and gets a private link');
select tests.ok((tests.rsvp('ava@example.com', 'yes', 2, 'rsvpkey-0000000000001') ->> 'token') = tests.val('g1')::jsonb ->> 'token', 'a repeated click returns the first reply');
select tests.fails($$select tests.rsvp('AVA@example.com', 'no', 0)$$, 'the same email address cannot reply twice');
select tests.fails(format($$select public.submit_rsvp(gen_random_uuid(), %L, %s, '{}', '{"name":"x"}', 'yes', 1, '[]', null, null, null)$$, tests.id('formA'), tests.val('ver')::int), 'order forms do not take RSVPs');
select tests.fails($$select tests.rsvp('zed@example.com', 'yes', 0)$$, 'a yes needs at least one guest');
select tests.fails($$select tests.rsvp('zed@example.com', 'later', 1)$$, 'only yes, no and maybe are accepted');
insert into tests.vals values ('g2', tests.rsvp('ben@example.com', 'yes', 3)::text);
insert into tests.vals values ('g3', tests.rsvp('cy@example.com', 'yes', 1)::text);
insert into tests.vals values ('g4', tests.rsvp('di@example.com', 'no', 4)::text);
insert into tests.vals values ('g5', tests.rsvp('eve@example.com', 'maybe', 2)::text);
reset role;
select tests.ok(not (tests.val('g2')::jsonb ->> 'waitlisted')::boolean, 'guests fit while there is room (2 + 3 of 5)');
select tests.ok((tests.val('g3')::jsonb ->> 'waitlisted')::boolean, 'when the event is full, a new yes goes on the waitlist');
select tests.ok((tests.val('g4')::jsonb ->> 'party')::int = 0 and not (tests.val('g4')::jsonb ->> 'waitlisted')::boolean, 'a no counts nobody and never waits');
select tests.ok(not (tests.val('g5')::jsonb ->> 'waitlisted')::boolean, 'a maybe doesn''t take a place');
select tests.ok(public.rsvp_headcount(tests.id('formR')) = 5, 'the headcount is the confirmed guests and their parties');
select tests.ok((select count(*) from public.form_submissions where form_id = tests.id('formR')) = 5 and (select count(*) from public.jobs where form_id = tests.id('formR')) = 0, 'RSVPs are stored as submissions but never create production jobs');
select tests.ok((select count(*) from public.messages where kind = 'rsvp_confirmation' and rsvp_id is not null) = 5, 'every guest with an email gets a confirmation email queued');
select tests.ok((select consent_updates from public.customers where email = 'ava@example.com') = false, 'replying doesn''t sign anyone up for texts');

set role service_role;
select tests.ok((public.update_rsvp(tests.val('g2')::jsonb ->> 'token', 'no', 0) ->> 'status') = 'no', 'a guest can cancel from their link');
reset role;
select tests.ok(not (select waitlisted from public.rsvps where token = tests.val('g3')::jsonb ->> 'token'), 'a freed place goes to the first guest on the waitlist');
select tests.ok((select count(*) from public.messages m join public.rsvps r on r.id = m.rsvp_id where r.email = 'cy@example.com' and m.kind = 'rsvp_promoted') = 1, 'the promoted guest gets an email');
set role service_role;
select tests.ok((public.update_rsvp(tests.val('g1')::jsonb ->> 'token', 'yes', 4) ->> 'party')::int = 4, 'a confirmed guest can bring more people while there is room');
select tests.fails(format($$select public.update_rsvp(%L, 'yes', 5)$$, tests.val('g1')::jsonb ->> 'token'), 'a confirmed guest cannot take more places than are free');
select tests.ok(not (public.update_rsvp(tests.val('g1')::jsonb ->> 'token', 'yes', 4) ->> 'waitlisted')::boolean, 'a confirmed guest who fails to grow keeps their place');
select tests.fails($$select public.update_rsvp(repeat('b', 64), 'no', 0)$$, 'a made-up link changes nothing');
select tests.fails($$select public.update_rsvp('short', 'no', 0)$$, 'a malformed link is refused');
insert into tests.vals values ('g6', tests.rsvp('fay@example.com', 'yes', 1)::text);
reset role;
select tests.ok((tests.val('g6')::jsonb ->> 'waitlisted')::boolean, 'the next yes waits when the list is full again');

-- Guest list access
select tests.login('finn');
select tests.ok((select count(*) from public.rsvps where form_id = tests.id('formR')) = 6, 'team members can see the guest list');
select tests.affects(format($$update public.rsvps set checked_in_at = now() where token = %L$$, tests.val('g1')::jsonb ->> 'token'), 1, 'team members can check a guest in at the door');
select tests.fails(format($$update public.rsvps set status = 'no' where token = %L$$, tests.val('g1')::jsonb ->> 'token'), 'team members cannot change a guest''s reply directly');
select tests.affects(format($$delete from public.rsvps where token = %L$$, tests.val('g5')::jsonb ->> 'token'), 0, 'members cannot remove guests');
select tests.fails($$insert into public.rsvps (org_id, form_id, status, party_size) values (tests.id('orgA'), tests.id('formR'), 'yes', 1)$$, 'nobody can add guests except through the form');
reset role;
select tests.login('bob');
select tests.ok((select count(*) from public.rsvps) = 0, 'another business cannot see the guest list');
select tests.affects($$update public.rsvps set checked_in_at = now()$$, 0, 'another business cannot check guests in');
reset role;
select tests.anon();
select tests.fails($$select count(*) from public.rsvps$$, 'visitors have no access to the guest list at all');
reset role;
select tests.login('alice');
select tests.affects(format($$delete from public.rsvps where token = %L$$, tests.val('g3')::jsonb ->> 'token'), 1, 'an owner can remove a guest');
reset role;
select tests.ok(not (select waitlisted from public.rsvps where token = tests.val('g6')::jsonb ->> 'token'), 'removing a confirmed guest lets the next waiting guest in');

-- Limits without a waitlist, deadlines and locked replies
select tests.login('alice');
update public.forms set settings = '{"mode":"rsvp","rsvp":{"capacity":5,"waitlist":false}}' where id = tests.id('formR');
select public.publish_form(tests.id('formR'));
reset role;
set role service_role;
select tests.fails($$select public.submit_rsvp(gen_random_uuid(), tests.id('formR'), 2, '{}', '{"name":"Gus","email":"gus@example.com"}', 'yes', 1, '[]', null, null, null)$$, 'with no waitlist, a full event says so');
select tests.ok((public.submit_rsvp(gen_random_uuid(), tests.id('formR'), 2, '{}', '{"name":"Hal","email":"hal@example.com"}', 'maybe', 1, '[]', null, null, null) ->> 'status') = 'maybe', 'a full event still accepts a maybe');
reset role;
select tests.ok((public.get_public_form('threadtogo', 'launch-party') -> 'rsvp' ->> 'full')::boolean, 'the public form knows the event is full');
select tests.ok(public.get_public_form('threadtogo', 'launch-party') ->> 'timezone' = 'America/New_York', 'the public form includes the business''s time zone');
select tests.ok(public.get_public_form('threadtogo', 'food-fest') -> 'rsvp' is null or jsonb_typeof(public.get_public_form('threadtogo', 'food-fest') -> 'rsvp') = 'null', 'order forms have no RSVP state');

select tests.login('alice');
update public.forms set settings = jsonb_build_object('mode', 'rsvp', 'rsvp', jsonb_build_object('deadline', (current_date - 2)::text, 'allowChange', true)) where id = tests.id('formR');
select public.publish_form(tests.id('formR'));
reset role;
select tests.ok((public.get_public_form('threadtogo', 'launch-party') -> 'rsvp' ->> 'closed')::boolean, 'after the deadline the public form shows RSVPs as closed');
set role service_role;
select tests.fails($$select public.submit_rsvp(gen_random_uuid(), tests.id('formR'), 3, '{}', '{"name":"Ivy","email":"ivy@example.com"}', 'yes', 1, '[]', null, null, null)$$, 'no new replies after the deadline');
select tests.fails(format($$select public.update_rsvp(%L, 'yes', 1)$$, tests.val('g4')::jsonb ->> 'token'), 'after the deadline a no cannot become a yes');
select tests.ok((public.update_rsvp(tests.val('g1')::jsonb ->> 'token', 'yes', 3) ->> 'party')::int = 3, 'after the deadline a guest can still lower their numbers');
select tests.ok((public.update_rsvp(tests.val('g1')::jsonb ->> 'token', 'no', 0) ->> 'status') = 'no', 'after the deadline a guest can still cancel');
reset role;
select tests.login('alice');
update public.forms set settings = '{"mode":"rsvp","rsvp":{"allowChange":false}}' where id = tests.id('formR');
select public.publish_form(tests.id('formR'));
reset role;
set role service_role;
select tests.fails(format($$select public.update_rsvp(%L, 'yes', 1)$$, tests.val('g6')::jsonb ->> 'token'), 'when changes are switched off, the link cannot change the reply');
reset role;

-- Reminders the day before
select tests.login('alice');
update public.forms set event_date = current_date + 1, settings = '{"mode":"rsvp","rsvp":{"reminder":true}}' where id = tests.id('formR');
select public.publish_form(tests.id('formR'));
reset role;
set role service_role;
select tests.ok((select array_agg(x) from public.queue_rsvp_reminders() x) = array[tests.id('orgA')], 'reminders are queued for businesses with an event tomorrow');
select tests.ok((select count(*) from public.queue_rsvp_reminders()) = 0, 'reminders are queued only once');
reset role;
select tests.ok((select count(*) from public.messages where kind = 'rsvp_reminder') = (select count(*) from public.rsvps where form_id = tests.id('formR') and status in ('yes', 'maybe') and not waitlisted and email is not null), 'every guest coming (or maybe) gets one reminder');
select tests.ok(not exists (select 1 from public.messages m join public.rsvps r on r.id = m.rsvp_id where m.kind = 'rsvp_reminder' and r.status = 'no'), 'guests who said no get no reminder');

-- ---------------------------------------------------------------- RSVP texts (Stage 10b)
select tests.login('alice');
update public.organizations set texting_enabled = true, email_enabled = true where id = tests.id('orgA');
update public.forms set event_date = current_date + 1, settings = '{"mode":"rsvp","rsvp":{"texts":true,"reminder":true,"capacity":100,"waitlist":true}}' where id = tests.id('formR');
insert into tests.vals values ('tver', public.publish_form(tests.id('formR'))::text);
reset role;
create function tests.rsvp2(name text, customer jsonb, status text) returns jsonb language sql as $$
  select public.submit_rsvp(gen_random_uuid(), tests.id('formR'), tests.val('tver')::int, '{}', jsonb_build_object('name', name) || customer, status, 1, '[]', null, null, null)
$$;
grant execute on function tests.rsvp2(text, jsonb, text) to service_role;
set role service_role;
insert into tests.vals values ('t1', tests.rsvp2('Tia', '{"email":"tia@example.com","phone":"+15555550171","sms_consent":true}', 'yes')::text);
insert into tests.vals values ('t2', tests.rsvp2('Uma', '{"phone":"+15555550172","sms_consent":false}', 'yes')::text);
insert into tests.vals values ('t3', tests.rsvp2('Vic', '{"email":"vic@example.com","sms_consent":true}', 'maybe')::text);
reset role;
select tests.ok((select sms_consent and sms_consent_at is not null from public.rsvps where token = tests.val('t1')::jsonb ->> 'token'), 'a guest who ticks the box with a mobile number agrees to texts');
select tests.ok((select count(*) from public.messages m join public.rsvps r on r.id = m.rsvp_id where r.token = tests.val('t1')::jsonb ->> 'token' and m.kind = 'rsvp_confirmation') = 2
  and exists (select 1 from public.messages m join public.rsvps r on r.id = m.rsvp_id where r.token = tests.val('t1')::jsonb ->> 'token' and m.channel = 'sms' and m.to_address = '+15555550171'), 'a guest who agreed gets the confirmation by text as well as by email');
select tests.ok(not (select sms_consent from public.rsvps where token = tests.val('t2')::jsonb ->> 'token')
  and not exists (select 1 from public.messages m join public.rsvps r on r.id = m.rsvp_id where r.token = tests.val('t2')::jsonb ->> 'token' and m.channel = 'sms'), 'no texts without ticking the box');
select tests.ok(not (select sms_consent from public.rsvps where token = tests.val('t3')::jsonb ->> 'token'), 'ticking the box without a mobile number doesn''t count');
select tests.fails($$update public.rsvps set sms_consent = true where phone is null$$, 'texting permission always needs a mobile number');
set role service_role;
select tests.ok((select count(*) from public.queue_rsvp_reminders()) = 1, 'reminders are queued for the event tomorrow');
reset role;
select tests.ok((select count(*) from public.messages m join public.rsvps r on r.id = m.rsvp_id where r.token = tests.val('t1')::jsonb ->> 'token' and m.kind = 'rsvp_reminder') = 2, 'the reminder goes by email and by text to a guest who agreed');
select tests.ok((select count(*) from public.messages m join public.rsvps r on r.id = m.rsvp_id where r.token = tests.val('t2')::jsonb ->> 'token' and m.kind = 'rsvp_reminder' and m.channel = 'sms') = 0, 'guests who didn''t agree get no reminder text');
select tests.login('alice');
update public.forms set settings = '{"mode":"rsvp","rsvp":{"texts":false}}' where id = tests.id('formR');
insert into tests.vals values ('tver2', public.publish_form(tests.id('formR'))::text);
reset role;
set role service_role;
insert into tests.vals values ('t4', public.submit_rsvp(gen_random_uuid(), tests.id('formR'), tests.val('tver2')::int, '{}', '{"name":"Wes","phone":"+15555550174","sms_consent":true}', 'yes', 1, '[]', null, null, null)::text);
reset role;
select tests.ok(not (select sms_consent from public.rsvps where token = tests.val('t4')::jsonb ->> 'token'), 'when the form doesn''t offer texts, a planted "agree" is ignored');
select tests.login('finn');
select tests.fails(format($$update public.rsvps set sms_consent = false where token = %L$$, tests.val('t1')::jsonb ->> 'token'), 'team members cannot change a guest''s texting permission');
reset role;

-- ---------------------------------------------------------------- plans and event passes (Stage 9)
select tests.ok((select count(*) from public.org_billing where org_id in (tests.id('orgA'), tests.id('orgB'))) = 2, 'every business gets a plan row automatically');
select tests.ok(public.effective_plan(tests.id('orgB')) = 'none' and not public.billing_enforced(), 'new businesses start with no plan, and limits start switched off');
update public.org_billing set free_plan = true where org_id = tests.id('orgB');
select tests.ok(public.effective_plan(tests.id('orgB')) = 'free', 'businesses from before the change keep the Free plan');
select tests.login('bob');
select tests.ok((select plan from public.org_billing where org_id = tests.id('orgB')) = 'free', 'an owner can see their plan');
select tests.ok((select count(*) from public.org_billing where org_id = tests.id('orgA')) = 0, 'nobody can see another business''s plan');
select tests.fails($$update public.org_billing set plan = 'events', status = 'active' where org_id = tests.id('orgB')$$, 'owners cannot give themselves a plan');
select tests.fails($$update public.org_billing set free_plan = true where org_id = tests.id('orgB')$$, 'owners cannot give themselves the Free plan');
select tests.fails($$update public.org_billing set billing_interval = 'year', last_payment_error = null where org_id = tests.id('orgB')$$, 'owners cannot change their billing period or clear a failed payment');
select tests.ok((select billing_interval from public.org_billing where org_id = tests.id('orgB')) = 'month', 'plans start on monthly billing');
select tests.fails($$insert into public.event_passes (org_id, form_id, tier, status, amount_cents) values (tests.id('orgB'), tests.id('formB'), 'unlimited', 'paid', 0)$$, 'owners cannot create a paid event pass');
select tests.fails($$select * from public.form_pass(tests.id('formB'))$$, 'the pass lookup is server only');
select tests.fails($$select * from public.stripe_events$$, 'the webhook log is server only');
select tests.fails($$select public.effective_plan(tests.id('orgA'))$$, 'nobody can look up another business''s plan');
select tests.fails($$update public.billing_config set enforce = false$$, 'nobody can switch limits off from the app');
reset role;
select tests.anon();
select tests.fails($$select * from public.org_billing$$, 'visitors cannot see plans');
select tests.fails($$select * from public.event_passes$$, 'visitors cannot see passes');
reset role;

select tests.fails($$update public.org_billing set billing_interval = 'weekly' where org_id = tests.id('orgB')$$, 'billing period is month or year only');
select tests.fails($$update public.org_billing set pending_plan = 'pro' where org_id = tests.id('orgB')$$, 'a booked change needs its plan, period and date together');
update public.org_billing set pending_plan = 'pro', pending_interval = 'month', pending_change_at = now() + interval '30 days' where org_id = tests.id('orgB');
select tests.ok((select pending_plan from public.org_billing where org_id = tests.id('orgB')) = 'pro', 'the server can book a change');
update public.org_billing set pending_plan = null, pending_interval = null, pending_change_at = null where org_id = tests.id('orgB');
update public.org_billing set plan = 'starter', status = 'canceled' where org_id = tests.id('orgB');
select tests.ok(public.effective_plan(tests.id('orgB')) = 'free', 'a cancelled subscription falls back to Free');
update public.org_billing set status = 'past_due' where org_id = tests.id('orgB');
select tests.ok(public.effective_plan(tests.id('orgB')) = 'starter', 'a late payment keeps the plan while Stripe retries');
update public.org_billing set plan = 'free', status = 'none' where org_id = tests.id('orgB');

-- limits switched on
update public.billing_config set enforce = true;
with x as (insert into public.forms (org_id, title, slug, published_config) values (tests.id('orgB'), 'Bob two', 'bob-two', '{}') returning id) insert into tests.ids select 'formB2', id from x;
with x as (insert into public.forms (org_id, title, slug, published_config, settings) values (tests.id('orgB'), 'Bob party', 'bob-party', '{}', '{"mode":"rsvp"}') returning id) insert into tests.ids select 'formB3', id from x;
update public.forms set published_config = '{}' where id = tests.id('formB');
select tests.login('bob');
select tests.affects($$update public.forms set status = 'live' where id = tests.id('formB')$$, 1, 'Free: the first form can go live');
select tests.fails($$update public.forms set status = 'live' where id = tests.id('formB2')$$, 'Free: a second live form is blocked');
select tests.affects($$update public.forms set title = 'Bob form (renamed)' where id = tests.id('formB')$$, 1, 'editing a form that is already live is never blocked');
select tests.fails($$select public.create_invitation(tests.id('orgB'), 'pat@example.com', 'member')$$, 'Free: inviting a teammate is blocked');
reset role;
insert into public.event_passes (org_id, form_id, tier, guest_limit, status, amount_cents, paid_at, expires_at)
  values (tests.id('orgB'), tests.id('formB3'), '100', 100, 'paid', 2900, now(), now() + interval '30 days');
select tests.login('bob');
select tests.ok((select count(*) from public.event_passes where form_id = tests.id('formB3')) = 1, 'an owner can see their event pass');
select tests.affects($$update public.forms set status = 'live' where id = tests.id('formB3')$$, 1, 'a form with an event pass can go live on any plan');
select tests.fails($$update public.forms set status = 'live' where id = tests.id('formB2')$$, 'a form with a pass doesn''t free up the plan''s own slot');
reset role;
update public.org_billing set plan = 'starter', status = 'trialing' where org_id = tests.id('orgB');
select tests.login('bob');
select tests.affects($$update public.forms set status = 'live' where id = tests.id('formB2')$$, 1, 'Starter (trial): more forms can go live');
select tests.ok(public.create_invitation(tests.id('orgB'), 'pat@example.com', 'member') is not null, 'Starter: one teammate can be invited');
select tests.ok(public.create_invitation(tests.id('orgB'), 'Pat@example.com', 'admin') is not null, 'resending the same invitation doesn''t count twice');
select tests.fails($$select public.create_invitation(tests.id('orgB'), 'quinn@example.com', 'member')$$, 'Starter: a third person is blocked');
update public.forms set status = 'closed' where id in (tests.id('formB2'), tests.id('formB3'));
reset role;
update public.event_passes set expires_at = now() - interval '1 day' where form_id = tests.id('formB3');
update public.org_billing set plan = 'free', status = 'none' where org_id = tests.id('orgB');
select tests.login('bob');
select tests.fails($$update public.forms set status = 'live' where id = tests.id('formB3')$$, 'an expired pass no longer unlocks the form');
reset role;
-- monthly replies (Free: 50) and pass limits
insert into public.form_submissions (org_id, form_id, form_version, answers, created_at)
  select tests.id('orgB'), tests.id('formB'), 1, '{}', now() from generate_series(1, 50);
select tests.fails($$insert into public.form_submissions (org_id, form_id, form_version, answers) values (tests.id('orgB'), tests.id('formB'), 1, '{}')$$, 'Free: the 51st reply this month is refused');
update public.form_submissions set created_at = public.org_month_start(tests.id('orgB')) - interval '1 day' where form_id = tests.id('formB');
select tests.affects($$insert into public.form_submissions (org_id, form_id, form_version, answers) values (tests.id('orgB'), tests.id('formB'), 1, '{}')$$, 1, 'last month''s replies don''t count');
update public.event_passes set expires_at = now() + interval '30 days', guest_limit = 2 where form_id = tests.id('formB3');
insert into public.form_submissions (org_id, form_id, form_version, answers) select tests.id('orgB'), tests.id('formB3'), 1, '{}' from generate_series(1, 2);
select tests.fails($$insert into public.form_submissions (org_id, form_id, form_version, answers) values (tests.id('orgB'), tests.id('formB3'), 1, '{}')$$, 'an event pass stops at its guest limit');
select tests.ok(public.org_month_replies(tests.id('orgB')) = 1, 'replies to a form with a pass don''t use up the plan''s monthly replies');
select tests.ok(public.texts_left(tests.id('orgB')) = 0, 'Free includes no texts');
update public.org_billing set plan = 'pro', status = 'active' where org_id = tests.id('orgB');
select tests.ok(public.texts_left(tests.id('orgB')) = 1000, 'Pro includes 1,000 texts a month');
select tests.login('bob');
select tests.ok((public.billing_overview(tests.id('orgB')) ->> 'plan') = 'pro' and (public.billing_overview(tests.id('orgB')) ->> 'replies_month')::int = 1
  and jsonb_array_length(public.billing_overview(tests.id('orgB')) -> 'passes') = 1, 'the Billing page shows the plan, usage and passes');
select tests.fails($$select public.billing_overview(tests.id('orgA'))$$, 'nobody can see another business''s usage');
select tests.fails($$select public.texts_left(tests.id('orgB'))$$, 'the text allowance check is server only');
reset role;
update public.org_billing set comped = true, plan = 'events', status = 'none' where org_id = tests.id('orgB');
select tests.ok(public.effective_plan(tests.id('orgB')) = 'events', 'a comped business keeps its plan without paying');
update public.org_billing set comped = false, plan = 'free' where org_id = tests.id('orgB');

-- no plan (businesses created after the change): build free, pay to go live
select tests.ok(public.effective_plan(tests.id('orgA')) = 'none', 'a new business has no plan');
select tests.ok(public.plan_limits('none') = '{"live_forms":0,"members":1,"monthly_replies":0,"monthly_texts":0}'::jsonb, 'no plan: nothing can go live, no team, no replies, no texts');
update public.forms set status = 'closed' where org_id = tests.id('orgA') and status = 'live';
with x as (insert into public.forms (org_id, title, slug, published_config) values (tests.id('orgA'), 'Alice draft', 'alice-draft', '{}') returning id) insert into tests.ids select 'formA9', id from x;
with x as (insert into public.forms (org_id, title, slug, published_config) values (tests.id('orgA'), 'Alice wedding', 'alice-wedding', '{"settings":{"cover":{"on":true,"envelope":{"on":true}}}}') returning id) insert into tests.ids select 'formA10', id from x;
select tests.login('alice');
select tests.affects($$update public.forms set title = 'Alice draft (edited)' where id = tests.id('formA9')$$, 1, 'no plan: forms can still be built and edited');
select tests.fails($$update public.forms set status = 'live' where id = tests.id('formA9')$$, 'no plan: a form cannot go live');
reset role;
insert into public.event_passes (org_id, form_id, tier, guest_limit, text_limit, status, amount_cents, paid_at, expires_at)
  values (tests.id('orgA'), tests.id('formA9'), '100', 100, 2, 'paid', 5900, now() - interval '1 minute', now() + interval '30 days');
select tests.login('alice');
select tests.affects($$update public.forms set status = 'live' where id = tests.id('formA9')$$, 1, 'no plan: a form with an event pass can go live (any kind of form)');
reset role;
update public.forms set settings = '{"cover":{"on":true,"envelope":{"on":true}}}' where id = tests.id('formA9');
select tests.login('alice');
select tests.ok(public.publish_form(tests.id('formA9')) > 0, 'an event pass includes the envelope opening');
select tests.ok((select published_config #>> '{settings,cover,envelope,on}' from public.forms where id = tests.id('formA9')) = 'true', '... and the live form has it');
select tests.fails($$update public.forms set status = 'live' where id = tests.id('formA10')$$, 'no plan: a second form without a pass cannot go live');
reset role;
update public.org_billing set plan = 'starter', status = 'active' where org_id = tests.id('orgA');
select tests.login('alice');
select tests.fails($$update public.forms set status = 'live' where id = tests.id('formA10')$$, 'Starter: the envelope opening needs Pro, Events or a pass');
reset role;
update public.org_billing set plan = 'pro' where org_id = tests.id('orgA');
select tests.login('alice');
select tests.affects($$update public.forms set status = 'live' where id = tests.id('formA10')$$, 1, 'Pro includes the envelope opening');
reset role;
-- texts for a form with a pass come from the pass
select tests.ok(public.texts_left_for(tests.id('orgA'), tests.id('formA9')) = 2, 'a pass has its own text allowance');
select tests.ok(public.texts_left_for(tests.id('orgA'), tests.id('formA10')) = 1000, 'other forms use the plan''s texts');
with x as (insert into public.jobs (org_id, stage_id, form_id, title) values (tests.id('orgA'), tests.id('stage0'), tests.id('formA9'), 'Pass order') returning id) insert into tests.ids select 'jobA9', id from x;
insert into public.messages (org_id, job_id, channel, to_address, kind, status) values (tests.id('orgA'), tests.id('jobA9'), 'sms', '+12025550142', 'stage_update', 'sent');
select tests.ok(public.texts_left_for(tests.id('orgA'), tests.id('formA9')) = 1, 'a text for the event uses the pass''s allowance');
select tests.ok(public.texts_left_for(tests.id('orgA'), tests.id('formA10')) = 1000, '... and not the plan''s');
select tests.login('alice');
select tests.ok((public.billing_overview(tests.id('orgA')) -> 'passes' -> 0 ->> 'texts_used')::int = 1, 'the Billing page shows the pass''s texts');
select tests.fails($$select public.texts_left_for(tests.id('orgA'), tests.id('formA9'))$$, 'the pass text check is server only');
reset role;
delete from public.messages where job_id = tests.id('jobA9');
delete from public.jobs where id = tests.id('jobA9');
update public.forms set status = 'closed' where id in (tests.id('formA9'), tests.id('formA10'));
delete from public.event_passes where form_id = tests.id('formA9');
update public.org_billing set plan = 'free', status = 'none', free_plan = true where org_id = tests.id('orgA');
update public.billing_config set enforce = false;

-- ---------------------------------------------------------------- security hardening (Nov 2026)
select tests.ok(not has_table_privilege('authenticated', 'public.jobs', 'TRUNCATE') and not has_table_privilege('anon', 'public.customers', 'TRUNCATE')
  and not has_table_privilege('authenticated', 'public.org_billing', 'TRIGGER'), 'browser roles cannot truncate or add triggers');
select tests.ok(not exists (select 1 from storage.buckets where id = 'form-assets' and 'image/svg+xml' = any(allowed_mime_types)), 'SVG files are not accepted for form images');
select tests.ok(public.sensitive_field_label('Card number') and public.sensitive_field_label('Your password') and public.sensitive_field_label('PIN')
  and public.sensitive_field_label('Social Security Number') and public.sensitive_field_label('Bank account'), 'questions asking for secrets are recognised');
select tests.ok(not public.sensitive_field_label('Enamel pin colour') and not public.sensitive_field_label('Pin badge') and not public.sensitive_field_label('Event date')
  and not public.sensitive_field_label('Name on the bag'), 'ordinary questions are fine');
select tests.login('alice');
insert into public.form_fields (form_id, org_id, type, label, position) values (tests.id('formA'), tests.id('orgA'), 'short', 'Credit card number', 99);
select tests.fails($$select public.publish_form(tests.id('formA'))$$, 'a form asking for a card number cannot be published');
delete from public.form_fields where form_id = tests.id('formA') and label = 'Credit card number';
select tests.ok(public.publish_form(tests.id('formA')) > 0, 'it publishes once the question is removed');
reset role;
insert into public.messages (org_id, channel, to_address, kind, status) values (tests.id('orgA'), 'sms', '+447700900123', 'confirmation', 'queued');
select tests.ok((select status from public.messages where to_address = '+447700900123') = 'skipped', 'texts to numbers outside the US and Canada are skipped');
insert into public.messages (org_id, channel, to_address, kind, status) select tests.id('orgA'), 'email', 'victim@example.com', 'confirmation', 'queued' from generate_series(1, 5);
select tests.ok((select count(*) from public.messages where to_address = 'victim@example.com' and status = 'queued') = 3
  and (select count(*) from public.messages where to_address = 'victim@example.com' and status = 'skipped') = 2, 'one person gets at most 3 confirmations a day');
insert into public.messages (org_id, channel, to_address, kind, status) values (tests.id('orgA'), 'email', 'staff@example.com', 'team_alert', 'queued'), (tests.id('orgA'), 'email', 'staff@example.com', 'team_alert', 'queued'),
  (tests.id('orgA'), 'email', 'staff@example.com', 'team_alert', 'queued'), (tests.id('orgA'), 'email', 'staff@example.com', 'team_alert', 'queued');
select tests.ok((select count(*) from public.messages where to_address = 'staff@example.com' and status = 'queued') = 4, 'team alerts are not capped');
delete from public.messages where to_address in ('+447700900123', 'victim@example.com', 'staff@example.com');
select tests.login('bob');
insert into tests.ids select 'free2', (public.create_organization('Second', 'second-free')).id;
insert into tests.ids select 'free3', (public.create_organization('Third', 'third-free')).id;
select tests.fails($$select public.create_organization('Fourth', 'fourth-free')$$, 'an account can have at most 3 businesses without a paid plan');
reset role;
delete from public.organizations where id in (tests.id('free2'), tests.id('free3'));

-- ---------------------------------------------------------------- Stage 10: payment accounts
insert into public.payment_accounts (org_id, provider, account_id, status, charges_enabled) values (tests.id('orgA'), 'stripe', 'acct_TESTA123', 'active', true);
insert into public.payment_secrets (org_id, provider, access_token_enc) values (tests.id('orgB'), 'square', 'v1.x.y.z');
select tests.fails($$insert into public.payment_accounts (org_id, provider, account_id) values (tests.id('orgB'), 'stripe', 'acct_TESTA123')$$, 'one Stripe account cannot be connected to two businesses');
select tests.login('alice');
select tests.ok((select count(*) from public.payment_accounts) = 1 and (select account_id from public.payment_accounts) = 'acct_TESTA123', 'members see their own business''s payment account');
select tests.fails($$update public.payment_accounts set charges_enabled = true, account_id = 'acct_EVIL' where org_id = tests.id('orgA')$$, 'members cannot change the payment account (no pointing sales at another account)');
select tests.fails($$insert into public.payment_accounts (org_id, provider, account_id) values (tests.id('orgA'), 'stripe', 'acct_EVIL2')$$, 'members cannot add a payment account themselves');
select tests.fails($$select * from public.payment_secrets$$, 'Square tokens can never be read from the browser');
select tests.fails($$select * from public.payment_oauth_states$$, 'sign-in states can never be read from the browser');
select tests.fails($$select public.payments_ready(tests.id('orgA'))$$, 'the readiness check is server-only');
select tests.fails($$update public.org_billing set payments_allowed = true where org_id = tests.id('orgA')$$, 'a business cannot switch payments on for itself');
select tests.login('bob');
select tests.ok((select count(*) from public.payment_accounts) = 0, 'other businesses cannot see the payment account');
reset role;
select tests.ok(not public.payments_ready(tests.id('orgA')), 'a connected account is not enough: payments must also be switched on');
update public.org_billing set payments_allowed = true where org_id = tests.id('orgA');
select tests.ok(public.payments_ready(tests.id('orgA')), 'switched on and active means ready');
update public.payment_accounts set status = 'restricted' where org_id = tests.id('orgA');
select tests.ok(not public.payments_ready(tests.id('orgA')), 'a restricted account is not ready');
delete from public.payment_accounts; delete from public.payment_secrets; update public.org_billing set payments_allowed = false;

-- ---------------------------------------------------------------- Stage 10: prices and tickets need a ready payment account to publish
insert into public.payment_accounts (org_id, provider, account_id, status, charges_enabled) values (tests.id('orgA'), 'stripe', 'acct_TESTA456', 'active', true);
select tests.login('alice');
insert into public.form_fields (form_id, org_id, type, label, options, config, position) values
  (tests.id('formA'), tests.id('orgA'), 'choice', 'Add a shirt?', '["No", "Shirt"]', '{"prices": ["1800", 0]}', 97);
select tests.ok(public.publish_form(tests.id('formA')) > 0, 'prices written as text are not prices (the app ignores them too), so the form publishes');
update public.form_fields set config = '{"prices": [0, 1800]}' where form_id = tests.id('formA') and label = 'Add a shirt?';
select tests.fails($$select public.publish_form(tests.id('formA'))$$, 'a form with prices cannot be published until payments are switched on');
update public.form_fields set config = '{"prices": [0, 0.5]}' where form_id = tests.id('formA') and label = 'Add a shirt?';
select tests.fails($$select public.publish_form(tests.id('formA'))$$, 'any price above zero counts, even one the app would ignore');
delete from public.form_fields where form_id = tests.id('formA') and label = 'Add a shirt?';
insert into public.form_fields (form_id, org_id, type, label, options, config, position) values
  (tests.id('formA'), tests.id('orgA'), 'tickets', 'Tickets', '["General"]', '{"tickets": [{"id": "tt_general1", "price": 0}]}', 97);
select tests.fails($$select public.publish_form(tests.id('formA'))$$, 'a form with a Tickets question cannot be published until payments are switched on, even with free tickets');
reset role;
update public.org_billing set payments_allowed = true where org_id = tests.id('orgA');
select tests.login('alice');
select tests.ok(public.publish_form(tests.id('formA')) > 0, 'with payments on and an approved account, the ticket form publishes');
select tests.ok((select published_config #>> '{fields}' from public.forms where id = tests.id('formA')) like '%tt_general1%', 'ticket types are part of the published form');
select tests.fails($$update public.org_billing set payments_allowed = false where org_id = tests.id('orgA')$$, 'a business cannot change its own payments switch');
reset role;
update public.payment_accounts set status = 'restricted', charges_enabled = false where org_id = tests.id('orgA');
select tests.login('alice');
select tests.fails($$select public.publish_form(tests.id('formA'))$$, 'a restricted payment account stops paid forms from being published again');
reset role;
select tests.fails($$insert into public.form_fields (form_id, org_id, type, label, position) values (tests.id('formA'), tests.id('orgA'), 'raffle', 'x', 98)$$, 'only known question types can be saved');
delete from public.form_fields where form_id = tests.id('formA') and type = 'tickets';
delete from public.payment_accounts; update public.org_billing set payments_allowed = false;

-- ---------------------------------------------------------------- Stage 10: checkout, holds and payment confirmation
insert into public.payment_accounts (org_id, provider, account_id, status, charges_enabled) values (tests.id('orgA'), 'stripe', 'acct_TESTC789', 'active', true);
update public.org_billing set payments_allowed = true where org_id = tests.id('orgA');
select tests.login('alice');
with x as (insert into public.forms (org_id, title, slug) values (tests.id('orgA'), 'Gala', 'gala-tix') returning id) insert into tests.ids select 'formT', id from x;
insert into public.form_fields (org_id, form_id, position, type, label, options, config) values
  (tests.id('orgA'), tests.id('formT'), 0, 'tickets', 'Tickets', '["General", "VIP"]',
   '{"tickets": [{"id": "tt_general1", "price": 2500, "qty": 3}, {"id": "tt_vip000001", "price": 6000}]}'),
  (tests.id('orgA'), tests.id('formT'), 1, 'submit', '', '[]', '{}');
select public.publish_form(tests.id('formT'));
update public.forms set status = 'live' where id = tests.id('formT');
reset role;
create function tests.checkout(p_id uuid, p_lines jsonb, p_sub integer, p_fee integer, p_total integer, p_key text default null, p_account_form text default 'formT')
returns jsonb language sql as $$
  select public.start_checkout(p_id, tests.id(p_account_form), (select published_version from public.forms where id = tests.id(p_account_form)), '{}'::jsonb,
    '{"name": "Ada", "email": "ada@example.com", "channel": "email"}'::jsonb, false, 'Gala · Ada', 'Paid $51.50', '[]'::jsonb, null, null, p_key,
    p_lines, p_sub, p_fee, p_total, 'guest', 31);
$$;
insert into tests.ids values ('po1', gen_random_uuid()), ('po2', gen_random_uuid()), ('po3', gen_random_uuid()), ('po4', gen_random_uuid());

select tests.anon();
select tests.fails($$select public.start_checkout(gen_random_uuid(), gen_random_uuid(), 1, '{}', '{}', false, 'x', null, '[]', null, null, null, '[]', 0, 0, 0, 'guest', 30)$$, 'visitors cannot start a checkout directly');
reset role;
select tests.login('alice');
select tests.fails($$select public.confirm_paid_order(gen_random_uuid(), 100, 'usd', 'acct_x', 'pi_x')$$, 'signed-in users cannot confirm a payment');
select tests.fails($$select public.tickets_left(gen_random_uuid())$$, 'ticket counts are read through the public form, not directly');
reset role;

select tests.ok((tests.checkout(tests.id('po1'), '[{"ticket": "tt_general1", "qty": 2, "unit": 2500, "amount": 5000}]', 5000, 150, 5150, 'key-po1-aaaaaaaaaaaa') ->> 'status') = 'pending', 'a checkout holds the tickets as a pending paid order');
select tests.ok((select provider = 'stripe' and account_id = 'acct_TESTC789' and hold_expires_at between now() + interval '30 minutes' and now() + interval '32 minutes'
  from public.paid_orders where id = tests.id('po1')), 'it is on the business''s own account, held for about 30 minutes');
select tests.ok(public.tickets_left(tests.id('formT')) = '{"tt_general1": 1}', 'held tickets count as taken');
select tests.ok((public.get_public_form((select slug from public.organizations where id = tests.id('orgA')), 'gala-tix') -> 'tickets_left') = '{"tt_general1": 1}', 'the public form shows how many are left');
select tests.fails($$select tests.checkout(tests.id('po2'), '[{"ticket": "tt_general1", "qty": 2, "unit": 2500, "amount": 5000}]', 5000, 150, 5150)$$, 'no overselling: a second buyer can''t take held tickets');
select tests.fails($$select tests.checkout(tests.id('po2'), '[{"ticket": "tt_vip000001", "qty": 1, "unit": 6000, "amount": 6000}]', 6000, 120, 1)$$, 'a total that doesn''t add up is refused');
select tests.fails($$select tests.checkout(tests.id('po2'), '[{"ticket": "tt_vip000001", "qty": 1, "unit": 6000, "amount": 1}]', 1, 0, 1)$$, 'a line whose amount isn''t price × quantity is refused');
select tests.fails($$select tests.checkout(tests.id('po2'), '[{"ticket": "tt_vip000001", "qty": 1.5, "unit": 6000, "amount": 9000}]', 9000, 0, 9000)$$, 'fractional quantities are refused');
select tests.ok((tests.checkout(tests.id('po2'), '[{"ticket": "tt_general1", "qty": 2, "unit": 2500, "amount": 5000}]', 5000, 150, 5150, 'key-po1-aaaaaaaaaaaa') ->> 'repeat')::boolean
  and (select count(*) from public.paid_orders) = 1, 'a double tap returns the open checkout instead of holding more tickets');

update public.paid_orders set hold_expires_at = now() - interval '1 minute' where id = tests.id('po1');
select tests.ok(public.tickets_left(tests.id('formT')) = '{"tt_general1": 3}', 'a lapsed hold releases the tickets');
select tests.ok((tests.checkout(tests.id('po2'), '[{"ticket": "tt_general1", "qty": 3, "unit": 2500, "amount": 7500}]', 7500, 225, 7725) ->> 'status') = 'pending', 'someone else can then buy them');
select tests.ok((public.confirm_paid_order(tests.id('po1'), 5150, 'usd', 'acct_TESTC789', 'pi_late') ->> 'status') = 'refund', 'a payment that arrives after its tickets were resold must be refunded');
select tests.ok((select status from public.paid_orders where id = tests.id('po1')) = 'refund_due', 'and the order is marked for a full refund');
select tests.ok((public.confirm_paid_order(tests.id('po2'), 7725, 'usd', 'acct_EVIL', 'pi_evil') ->> 'status') = 'review', 'a payment on another account is flagged for review');
select tests.ok(not exists (select 1 from public.form_submissions where id = tests.id('po2')), 'a payment on another account does not confirm the order');
select tests.ok((tests.checkout(tests.id('po3'), '[{"ticket": "tt_vip000001", "qty": 1, "unit": 6000, "amount": 6000}]', 6000, 120, 6120) ->> 'status') = 'pending', 'unlimited ticket types sell without a cap');
select tests.ok((public.confirm_paid_order(tests.id('po3'), 6000, 'usd', 'acct_TESTC789', 'pi_short') ->> 'status') = 'review', 'a payment for less than the total does not confirm the order');
select tests.ok((tests.checkout(tests.id('po4'), '[{"ticket": "tt_vip000001", "qty": 2, "unit": 6000, "amount": 12000}]', 12000, 240, 12240) ->> 'status') = 'pending', 'another checkout');
insert into tests.vals values ('c1', public.confirm_paid_order(tests.id('po4'), 12240, 'USD', 'acct_TESTC789', 'pi_good')::text);
select tests.ok((tests.val('c1')::jsonb ->> 'status') = 'paid' and (tests.val('c1')::jsonb ->> 'number') is not null, 'a matching payment confirms the order and gives it an order number');
select tests.ok(exists (select 1 from public.jobs j join public.form_submissions s on s.id = j.submission_id
  where s.id = tests.id('po4') and j.form_id = tests.id('formT') and j.summary like 'Paid%'), 'it becomes a real order on the production board, marked Paid');
select tests.ok((select status = 'paid' and paid_at is not null and payment_ref = 'pi_good' and submission_id = tests.id('po4') from public.paid_orders where id = tests.id('po4')), 'the paid order records the payment');
select tests.ok((select c.email from public.customers c join public.form_submissions s on s.customer_id = c.id where s.id = tests.id('po4')) = 'ada@example.com', 'the buyer is saved as a customer');
select tests.ok((public.confirm_paid_order(tests.id('po4'), 12240, 'usd', 'acct_TESTC789', 'pi_good') ->> 'repeat')::boolean, 'confirming the same payment again is recognised as a repeat');
select tests.ok((select count(*) from public.jobs where submission_id = tests.id('po4')) = 1, 'the same payment confirmed twice makes one order');

select tests.login('alice');
select tests.ok((select count(*) from public.paid_orders) = 4, 'members see their business''s paid orders');
select tests.fails($$update public.paid_orders set status = 'paid', total_cents = 1 where id = tests.id('po2')$$, 'members cannot mark an order paid or change its amount');
select tests.fails($$insert into public.paid_orders (org_id, form_id, form_version, provider, account_id, subtotal_cents, fee_cents, total_cents, fee_payer, lines, answers, title, hold_expires_at)
  values (tests.id('orgA'), tests.id('formT'), 1, 'stripe', 'acct_x', 0, 0, 0, 'guest', '[{}]', '{}', 'x', now())$$, 'members cannot create paid orders');
update public.forms set settings = jsonb_set(settings, '{mode}', '"rsvp"') where id = tests.id('formT');
select tests.fails($$select public.publish_form(tests.id('formT'))$$, 'an RSVP form with tickets cannot be published');
update public.forms set settings = jsonb_set(settings, '{mode}', '"order"') where id = tests.id('formT');
select tests.login('bob');
select tests.ok((select count(*) from public.paid_orders) = 0, 'other businesses cannot see the paid orders');
reset role;
update public.forms set status = 'closed' where id = tests.id('formT');
select tests.fails($$select tests.checkout(gen_random_uuid(), '[{"ticket": "tt_vip000001", "qty": 1, "unit": 6000, "amount": 6000}]', 6000, 120, 6120)$$, 'a closed form takes no new checkouts');
update public.payment_accounts set status = 'restricted', charges_enabled = false where org_id = tests.id('orgA');
update public.forms set status = 'live' where id = tests.id('formT');
select tests.fails($$select tests.checkout(gen_random_uuid(), '[{"ticket": "tt_vip000001", "qty": 1, "unit": 6000, "amount": 6000}]', 6000, 120, 6120)$$, 'no checkouts once the payment account is restricted');
delete from public.payment_accounts; update public.org_billing set payments_allowed = false;

-- ---------------------------------------------------------------- security log is server-only
insert into public.security_events (kind, ip_hash, detail) values ('rate_limit.hit', 'abcdef0123456789abcdef0123456789', 'signin-ip');
select tests.anon();
select tests.fails($$select count(*) from public.security_events$$, 'visitors cannot read the security log');
select tests.fails($$insert into public.security_events (kind) values ('auth.signin_failed')$$, 'visitors cannot write to the security log');
reset role;
select tests.login('alice');
select tests.fails($$select count(*) from public.security_events$$, 'business members cannot read the security log');
select tests.fails($$delete from public.security_events$$, 'business members cannot erase the security log');
reset role;
select tests.fails($$insert into public.security_events (kind, ip_hash) values ('rate_limit.hit', '203.0.113.9')$$, 'raw IP addresses cannot be stored, only hashes');

-- ---------------------------------------------------------------- terms acceptances: server-written, owner-readable
insert into public.terms_acceptances (user_id, org_id, version, context) values (tests.id('alice'), tests.id('orgA'), '2026-11-21', 'onboarding');
insert into public.terms_acceptances (user_id, version, context) values (tests.id('bob'), '2026-11-21', 'update');
select tests.login('alice');
select tests.ok((select count(*) from public.terms_acceptances) = 1, 'people see only their own terms acceptances');
select tests.fails($$insert into public.terms_acceptances (user_id, version, context) values (tests.id('alice'), '2026-11-21', 'update')$$, 'people cannot record acceptances themselves');
select tests.fails($$update public.terms_acceptances set version = '2020-01-01'$$, 'people cannot alter their acceptance record');
reset role;
select tests.anon();
select tests.fails($$select count(*) from public.terms_acceptances$$, 'visitors cannot read terms acceptances');
reset role;

-- ---------------------------------------------------------------- deleting a business (with a job in it)
select tests.login('bob');
select tests.affects($$delete from public.organizations where id = tests.id('orgB')$$, 1, 'an owner can delete their business');
reset role;
select tests.ok((select count(*) from public.forms where org_id = tests.id('orgB')) = 0 and (select count(*) from public.organization_members where org_id = tests.id('orgB')) = 0, 'deleting a business removes its data');

select count(*) as checks_passed from tests.passed;
