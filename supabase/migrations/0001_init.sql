create extension if not exists pgcrypto;

-- Kategori produk
create table product_categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

-- Produk
create table products (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  category_id   uuid references product_categories(id) on delete restrict,
  name          text not null,
  cost_price    bigint not null default 0 check (cost_price >= 0),     -- harga beli
  selling_price bigint not null check (selling_price > 0),             -- harga jual
  stock         integer not null default 0 check (stock >= 0),          -- stok saat ini (diubah trigger)
  min_stock     integer not null default 5 check (min_stock >= 0),      -- batas peringatan stok menipis
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, name)
);
create index on products (user_id, is_active);
create index on products (category_id);

-- Pembeli
create table customers (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  phone      text,
  created_at timestamptz not null default now(),
  unique (user_id, phone)
);

-- Nomor invoice
create sequence invoice_seq;

-- Header transaksi
create table sales (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  customer_id    uuid references customers(id) on delete set null,
  invoice_no     text not null,
  customer_name  text not null,          -- salinan saat transaksi
  customer_phone text,                   -- salinan saat transaksi
  total_amount   bigint not null default 0,   -- omset transaksi
  total_cost     bigint not null default 0,   -- total harga beli
  total_profit   bigint not null default 0,   -- total_amount - total_cost
  amount_paid    bigint not null default 0,   -- uang dari pembeli
  change_amount  bigint not null default 0,   -- kembalian
  sold_at        timestamptz not null default now(),
  created_at     timestamptz not null default now(),
  unique (user_id, invoice_no),
  check (amount_paid >= total_amount)
);
create index on sales (user_id, sold_at desc);

-- Rincian item
create table sale_items (
  id           uuid primary key default gen_random_uuid(),
  sale_id      uuid not null references sales(id) on delete cascade,
  product_id   uuid not null references products(id) on delete restrict,
  product_name text not null,                         -- salinan saat transaksi
  qty          integer not null check (qty > 0),
  unit_cost    bigint not null check (unit_cost >= 0),  -- salinan harga beli
  unit_price   bigint not null check (unit_price > 0),  -- salinan harga jual
  subtotal     bigint generated always as (qty * unit_price) stored,
  profit       bigint generated always as (qty * (unit_price - unit_cost)) stored
);
create index on sale_items (sale_id);
create index on sale_items (product_id);

-- Buku besar stok: semua perubahan stok tercatat di sini
create type stock_movement_type as enum ('initial', 'restock', 'sale', 'adjustment');

create table stock_movements (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  product_id  uuid not null references products(id) on delete restrict,
  type        stock_movement_type not null,
  qty_change  integer not null check (qty_change <> 0),   -- positif = masuk, negatif = keluar
  stock_after integer not null default 0,                 -- diisi otomatis oleh trigger
  sale_id     uuid references sales(id) on delete set null,
  note        text check (char_length(note) <= 255),
  created_at  timestamptz not null default now(),         -- waktu kejadian mutasi
  check (type <> 'sale' or qty_change < 0),
  check (type not in ('initial', 'restock') or qty_change > 0)
);
create index on stock_movements (user_id, created_at desc);
create index on stock_movements (product_id, created_at desc);

-- Satu-satunya jalur mengubah stok: terapkan mutasi ke products.stock
create function apply_stock_movement() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update products set stock = stock + new.qty_change
  where id = new.product_id and user_id = new.user_id
  returning stock into new.stock_after;
  if not found then raise exception 'Produk tidak ditemukan'; end if;
  return new;
end $$;
create trigger trg_apply_stock before insert on stock_movements
  for each row execute function apply_stock_movement();

-- Tolak perubahan stok langsung dari klien (produk baru selalu mulai 0)
create function guard_product_stock() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.stock := 0;
  elsif new.stock <> old.stock and pg_trigger_depth() = 1 then
    raise exception 'Stok hanya bisa diubah lewat mutasi stok';
  end if;
  return new;
end $$;
create trigger trg_guard_stock before insert or update on products
  for each row execute function guard_product_stock();

-- Setiap item terjual otomatis menjadi mutasi stok keluar
create function sale_item_to_movement() returns trigger language plpgsql as $$
begin
  insert into stock_movements (user_id, product_id, type, qty_change, sale_id, note, created_at)
  select s.user_id, new.product_id, 'sale', -new.qty, new.sale_id, s.invoice_no, s.sold_at
  from sales s where s.id = new.sale_id;
  return new;
end $$;
create trigger trg_sale_item_stock after insert on sale_items
  for each row execute function sale_item_to_movement();

-- updated_at otomatis
create function set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now(); return new;
end $$;
create trigger trg_products_upd before update on products
  for each row execute function set_updated_at();

-- Row Level Security
alter table product_categories enable row level security;
alter table products           enable row level security;
alter table customers          enable row level security;
alter table sales              enable row level security;
alter table sale_items         enable row level security;
alter table stock_movements    enable row level security;

create policy cat_own  on product_categories for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy prod_own on products for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy cust_own on customers for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy sales_own on sales for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy items_own on sale_items for all to authenticated
  using (exists (select 1 from sales s where s.id = sale_id and s.user_id = auth.uid()))
  with check (exists (select 1 from sales s where s.id = sale_id and s.user_id = auth.uid()));

-- Riwayat stok: boleh dibaca dan ditambah, tidak boleh diubah atau dihapus
create policy stock_read on stock_movements for select to authenticated
  using (user_id = auth.uid());
create policy stock_insert on stock_movements for insert to authenticated
  with check (user_id = auth.uid()
    and exists (select 1 from products p where p.id = product_id and p.user_id = auth.uid()));
