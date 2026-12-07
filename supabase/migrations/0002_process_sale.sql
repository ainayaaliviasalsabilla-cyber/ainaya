-- Proses transaksi (atomik): dipanggil dari Server Action lewat supabase.rpc('process_sale', {...})
-- Harga selalu dibaca dari tabel products di server. Stok diperiksa dengan penguncian baris
-- (mencegah dua kasir menjual stok yang sama), lalu dikurangi otomatis lewat trigger sale_item_to_movement.

-- p_items contoh: [{"product_id": "<uuid>", "qty": 2}, {"product_id": "<uuid>", "qty": 1}]
create function process_sale(
  p_customer_name  text,
  p_customer_phone text,
  p_items          jsonb,
  p_amount_paid    bigint
) returns uuid
language plpgsql security invoker as $$
declare
  v_user    uuid := auth.uid();
  v_sale    uuid;
  v_cust    uuid;
  v_total   bigint;
  v_cost    bigint;
  v_invoice text;
  v_n_req   int;
  v_n_dist  int;
  v_n_ok    int;
  v_short   text;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang kosong';
  end if;

  select count(*), count(distinct product_id) into v_n_req, v_n_dist
  from jsonb_to_recordset(p_items) as i(product_id uuid, qty int);
  if v_n_req <> v_n_dist then
    raise exception 'Produk yang sama muncul lebih dari sekali di keranjang';
  end if;

  -- kunci baris produk: kasir lain menunggu sampai transaksi ini selesai
  perform 1 from products pr
  where pr.user_id = v_user
    and pr.id in (select (x ->> 'product_id')::uuid from jsonb_array_elements(p_items) x)
  for update;

  select count(*), sum(pr.selling_price * i.qty), sum(pr.cost_price * i.qty)
    into v_n_ok, v_total, v_cost
  from jsonb_to_recordset(p_items) as i(product_id uuid, qty int)
  join products pr on pr.id = i.product_id and pr.user_id = v_user and pr.is_active
  where i.qty > 0;

  if v_n_ok <> v_n_req then
    raise exception 'Ada produk tidak valid atau jumlah tidak sah';
  end if;

  -- cek kecukupan stok
  select string_agg(pr.name || ' (sisa ' || pr.stock || ')', ', ') into v_short
  from jsonb_to_recordset(p_items) as i(product_id uuid, qty int)
  join products pr on pr.id = i.product_id
  where pr.stock < i.qty;
  if v_short is not null then
    raise exception 'Stok tidak cukup: %', v_short;
  end if;

  if p_amount_paid < v_total then
    raise exception 'Uang pembeli kurang dari total harga';
  end if;

  if nullif(trim(p_customer_phone), '') is not null then
    insert into customers (user_id, name, phone)
    values (v_user, p_customer_name, trim(p_customer_phone))
    on conflict (user_id, phone) do update set name = excluded.name
    returning id into v_cust;
  end if;

  v_invoice := 'INV-' || to_char(now() at time zone 'Asia/Jakarta', 'YYYYMMDD')
               || '-' || lpad(nextval('invoice_seq')::text, 5, '0');

  insert into sales (user_id, customer_id, invoice_no, customer_name, customer_phone,
                     total_amount, total_cost, total_profit, amount_paid, change_amount)
  values (v_user, v_cust, v_invoice, p_customer_name, nullif(trim(p_customer_phone), ''),
          v_total, v_cost, v_total - v_cost, p_amount_paid, p_amount_paid - v_total)
  returning id into v_sale;

  -- insert item memicu trigger sale_item_to_movement (stok berkurang + mutasi tercatat)
  insert into sale_items (sale_id, product_id, product_name, qty, unit_cost, unit_price)
  select v_sale, pr.id, pr.name, i.qty, pr.cost_price, pr.selling_price
  from jsonb_to_recordset(p_items) as i(product_id uuid, qty int)
  join products pr on pr.id = i.product_id;

  return v_sale;
end $$;

grant execute on function process_sale(text, text, jsonb, bigint) to authenticated;
