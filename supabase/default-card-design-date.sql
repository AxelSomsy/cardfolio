-- Use the portfolio owner's local date for new cards, and fill only missing historical dates.
alter table public.cards alter column design_date set default ((now() at time zone 'Europe/Paris')::date);
update public.cards
set design_date = (created_at at time zone 'Europe/Paris')::date
where design_date is null and created_at is not null;
