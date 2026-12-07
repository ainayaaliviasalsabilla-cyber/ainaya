-- Kartu ringkasan: omset, profit, volume, margin, nilai persediaan
create function report_summary(p_from date, p_to date)
returns table (total_omset bigint, total_profit bigint, volume_transaksi bigint,
               rata_rata_margin numeric, margin_realisasi numeric, nilai_persediaan bigint)
language sql stable security invoker as $$
  with s as (
    select coalesce(sum(total_amount), 0)::bigint as omset,
           coalesce(sum(total_profit), 0)::bigint as profit,
           count(*)::bigint as volume
    from sales
    where (sold_at at time zone 'Asia/Jakarta')::date between p_from and p_to
  ),
  m as (
    select round(avg((selling_price - cost_price) * 100.0 / nullif(selling_price, 0)), 1) as avg_margin,
           coalesce(sum(stock::bigint * cost_price), 0)::bigint as stock_value
    from products where is_active
  )
  select s.omset, s.profit, s.volume,
         coalesce(m.avg_margin, 0),
         case when s.omset = 0 then 0 else round(s.profit * 100.0 / s.omset, 1) end,
         m.stock_value
  from s, m;
$$;

-- Tren volume transaksi per hari (line chart), hari kosong = 0
create function sales_trend(p_from date, p_to date)
returns table (tanggal date, volume bigint)
language sql stable security invoker as $$
  select d::date, count(s.id)::bigint
  from generate_series(p_from, p_to, interval '1 day') d
  left join sales s on (s.sold_at at time zone 'Asia/Jakarta')::date = d::date
  group by d order by d;
$$;

-- Produk paling laku
create function top_products(p_from date, p_to date, p_limit int default 10)
returns table (product_id uuid, product_name text, qty_terjual bigint, omset bigint)
language sql stable security invoker as $$
  select si.product_id, max(si.product_name), sum(si.qty)::bigint, sum(si.subtotal)::bigint
  from sale_items si join sales s on s.id = si.sale_id
  where (s.sold_at at time zone 'Asia/Jakarta')::date between p_from and p_to
  group by si.product_id
  order by sum(si.qty) desc, sum(si.subtotal) desc
  limit p_limit;
$$;

-- Produk aktif yang tidak terjual dalam 7 hari terakhir
create function unsold_last_7_days()
returns table (product_id uuid, product_name text, category text, selling_price bigint, last_sold_at timestamptz)
language sql stable security invoker as $$
  select p.id, p.name, c.name, p.selling_price, max(s.sold_at)
  from products p
  left join product_categories c on c.id = p.category_id
  left join sale_items si on si.product_id = p.id
  left join sales s on s.id = si.sale_id
  where p.is_active
  group by p.id, p.name, c.name, p.selling_price
  having coalesce(max(s.sold_at), '-infinity') < now() - interval '7 days'
  order by max(s.sold_at) asc nulls first;
$$;

grant usage on schema public to authenticated;
grant execute on function report_summary(date, date) to authenticated;
grant execute on function sales_trend(date, date) to authenticated;
grant execute on function top_products(date, date, int) to authenticated;
grant execute on function unsold_last_7_days() to authenticated;
