-- An "Icon choice" question type: guests tap an icon (love, star, kiss...); the icon's label is their answer.
-- Only widens the list of allowed question types; no rows change.
alter table public.form_fields drop constraint if exists form_fields_type_check;
alter table public.form_fields add constraint form_fields_type_check check (type in (
  'short', 'long', 'email', 'phone', 'number', 'choice', 'multi', 'dropdown', 'colors', 'icons', 'sizes', 'date',
  'upload', 'button', 'heading', 'text', 'divider', 'image', 'page', 'submit', 'rsvp', 'tickets'));
