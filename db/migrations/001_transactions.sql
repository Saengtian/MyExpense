-- Transactions of the family budget app (รายรับรายจ่าย), stored per member or shared.
create table if not exists transactions (
  id text primary key,
  type text not null check (type in ('income', 'expense')),
  amount numeric(14, 2) not null check (amount > 0),
  category_id text not null,
  note text not null default '',
  date text not null check (date ~ '^\d{4}-\d{2}-\d{2}$'),
  created_at timestamptz not null default now(),
  scanned boolean not null default false,
  member_id text,
  shared boolean not null default false
);

create index if not exists transactions_created_at_idx on transactions (created_at desc);
