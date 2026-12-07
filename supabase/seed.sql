-- 1) Pengguna demo
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) values (
  '00000000-0000-0000-0000-000000000000',
  'a0000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'demo@kasir.test',
  crypt('Demo12345!', gen_salt('bf')), now(),
  jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
  jsonb_build_object('full_name', 'Pemilik Toko Demo'),
  now(), now(), '', '', '', ''
) on conflict (id) do nothing;

insert into auth.identities (
  id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) values (
  gen_random_uuid(),
  'a0000000-0000-4000-8000-000000000001',
  'a0000000-0000-4000-8000-000000000001',
  jsonb_build_object('sub', 'a0000000-0000-4000-8000-000000000001', 'email', 'demo@kasir.test'),
  'email', now(), now(), now()
) on conflict do nothing;

-- 2) Kategori produk
insert into product_categories (id, user_id, name) values
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Makanan'),
  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'Minuman'),
  ('c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'Kebutuhan Rumah'),
  ('c0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'Perawatan Diri')
on conflict do nothing;

-- 3) Produk (harga beli, harga jual, stok minimum). Stok diisi lewat mutasi, bukan kolom langsung.
insert into products (user_id, category_id, name, cost_price, selling_price, min_stock) values
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Indomie Goreng',          2800,  3500, 20),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Roti Tawar Sari Roti',   13000, 16000, 10),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Telur Ayam 1 Kg',        26000, 30000, 10),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Beras Premium 5 Kg',    68000, 78000,  5),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 'Aqua 600 ml',            2500,  4000, 24),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 'Kopi Kapal Api Sachet',  1200,  2000, 30),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 'Teh Botol Sosro',        4500,  6000, 12),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 'Susu UHT Ultra 250 ml',  5000,  6500, 12),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000003', 'Minyak Goreng 1 L',     17000, 20000, 10),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000003', 'Gula Pasir 1 Kg',       15000, 18000, 10),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000003', 'Deterjen Rinso 800 g',  17000, 21000,  6),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000004', 'Sabun Mandi Lifebuoy',   3500,  5000, 12),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000004', 'Pasta Gigi Pepsodent',   8000, 11000,  8),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000004', 'Shampo Clear Sachet',    1000,  1500, 30)
on conflict do nothing;

-- 3b) Stok awal 150 unit per produk, dicatat 31 hari lalu (sebelum transaksi pertama)
insert into stock_movements (user_id, product_id, type, qty_change, note, created_at)
select user_id, id, 'initial', 150, 'Stok awal', now() - interval '31 days'
from products
where user_id = 'a0000000-0000-4000-8000-000000000001';

-- 4) Contoh pembeli
insert into customers (user_id, name, phone) values
  ('a0000000-0000-4000-8000-000000000001', 'Budi Santoso', '081234567801'),
  ('a0000000-0000-4000-8000-000000000001', 'Siti Aminah',  '081234567802'),
  ('a0000000-0000-4000-8000-000000000001', 'Agus Pratama', '081234567803')
on conflict do nothing;

-- 5) Transaksi 30 hari terakhir (2 sampai 5 transaksi per hari), dari yang terlama ke terbaru
do $$
declare
  v_user  uuid := 'a0000000-0000-4000-8000-000000000001';
  d       int;
  n       int;
  v_sale  uuid;
  v_ts    timestamptz;
  v_cust  customers%rowtype;
  p       record;
  v_qty   int;
begin
  for d in reverse 29..0 loop
    for n in 1..(2 + (d % 4)) loop
      v_ts := ((date_trunc('day', now() at time zone 'Asia/Jakarta') - make_interval(days => d))
               + make_interval(hours => 8 + n * 2, mins => (n * 13) % 60)) at time zone 'Asia/Jakarta';
      continue when v_ts > now();

      select * into v_cust from customers where user_id = v_user order by random() limit 1;

      insert into sales (user_id, customer_id, invoice_no, customer_name, customer_phone, sold_at)
      values (v_user, v_cust.id,
              'INV-' || to_char(v_ts at time zone 'Asia/Jakarta', 'YYYYMMDD') || '-' || lpad(nextval('invoice_seq')::text, 5, '0'),
              v_cust.name, v_cust.phone, v_ts)
      returning id into v_sale;

      for p in
        select * from products
        where user_id = v_user
          and (d >= 7 or name not in ('Teh Botol Sosro', 'Sabun Mandi Lifebuoy'))
        order by random()
        limit 1 + (n % 3)
      loop
        v_qty := 1 + floor(random() * 3)::int;
        insert into sale_items (sale_id, product_id, product_name, qty, unit_cost, unit_price)
        values (v_sale, p.id, p.name, v_qty, p.cost_price, p.selling_price);
      end loop;

      update sales s set
        total_amount  = x.sub,
        total_cost    = x.cost,
        total_profit  = x.sub - x.cost,
        amount_paid   = ceil(x.sub / 5000.0)::bigint * 5000,
        change_amount = ceil(x.sub / 5000.0)::bigint * 5000 - x.sub
      from (select sum(subtotal) as sub, sum(qty * unit_cost) as cost
            from sale_items where sale_id = v_sale) x
      where s.id = v_sale;
    end loop;
  end loop;
end $$;

-- 6) Barang masuk dan penyesuaian, supaya peringatan stok bisa diuji
insert into stock_movements (user_id, product_id, type, qty_change, note)
select user_id, id, 'restock', 100, 'Barang masuk dari pemasok'
from products
where user_id = 'a0000000-0000-4000-8000-000000000001' and name = 'Indomie Goreng';

insert into stock_movements (user_id, product_id, type, qty_change, note)
select p.user_id, p.id, 'adjustment', v.target - p.stock, 'Penyesuaian stok (data demo)'
from products p
join (values ('Telur Ayam 1 Kg', 4), ('Roti Tawar Sari Roti', 0), ('Minyak Goreng 1 L', 9)) as v(name, target)
  on v.name = p.name
where p.user_id = 'a0000000-0000-4000-8000-000000000001';
