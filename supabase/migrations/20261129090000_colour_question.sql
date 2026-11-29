-- A "Colour swatches" question type: customers pick one colour, and the colour is their answer.
-- Only widens the list of allowed question types; no rows change.
alter table public.form_fields drop constraint if exists form_fields_type_check;
alter table public.form_fields add constraint form_fields_type_check check (type in (
  'short', 'long', 'email', 'phone', 'number', 'choice', 'multi', 'dropdown', 'colors', 'sizes', 'date',
  'upload', 'button', 'heading', 'text', 'divider', 'image', 'page', 'submit', 'rsvp', 'tickets'));
