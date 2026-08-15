-- ============================================
-- JALANKAN SELURUH FILE INI DI SUPABASE SQL EDITOR
-- ============================================

-- Tabel menu
create table if not exists menu (
  id uuid default gen_random_uuid() primary key,
  cat text not null,
  name text not null,
  note text,
  price integer not null,
  created_at timestamptz default now()
);

-- Tabel transaksi
create table if not exists transactions (
  id text primary key,
  date timestamptz default now(),
  items jsonb not null,
  total integer not null,
  method text not null,
  cash integer,
  change integer
);

-- Izinkan akses baca/tulis (untuk penggunaan internal kasir, tanpa login)
alter table menu enable row level security;
alter table transactions enable row level security;

create policy "allow all on menu" on menu for all using (true) with check (true);
create policy "allow all on transactions" on transactions for all using (true) with check (true);

-- Isi menu awal sesuai menu Uncle Hwa
insert into menu (cat, name, note, price) values
  ('Coffee and Milk Base', 'Uncle Signature', 'spesial kopi susu', 15000),
  ('Coffee and Milk Base', 'Cappucino', null, 15000),
  ('Coffee and Milk Base', 'Latte', null, 15000),
  ('Coffee and Milk Base', 'Mochacino', null, 15000),
  ('Coffee and Milk Base', 'Aren Latte', null, 16000),
  ('Coffee and Milk Base', 'Caramel Latte', null, 16000),
  ('Coffee and Milk Base', 'Vanilla Latte', null, 16000),
  ('Coffee and Milk Base', 'Americano', null, 13000),
  ('Non-Coffee', 'Teh Tarik', null, 13000),
  ('Non-Coffee', 'Taro', null, 15000),
  ('Non-Coffee', 'Matcha', null, 15000),
  ('Non-Coffee', 'Chocolate', null, 15000),
  ('Teman Ngopi', 'French Fries', null, 10000),
  ('Teman Ngopi', 'Risol Mayo', 'isi 2 pcs', 12000),
  ('Teman Ngopi', 'Roti Panggang Coklat', null, 10000),
  ('Teman Ngopi', 'Roti Panggang Srikaya', null, 10000),
  ('Teman Ngopi', 'Roti Panggang Blueberry', null, 10000),
  ('Teman Ngopi', 'Roti Panggang Stroberry', null, 10000);
