-- Penyesuaian stok (stok opname): terima jumlah fisik, catat selisihnya
create function adjust_stock(p_product_id uuid, p_new_stock int, p_note text)
returns int language plpgsql security invoker as $$
declare
  v_cur   int;
  v_delta int;
begin
  if p_new_stock < 0 then raise exception 'Stok tidak boleh negatif'; end if;
  if nullif(trim(p_note), '') is null then raise exception 'Alasan penyesuaian wajib diisi'; end if;

  select stock into v_cur from products
  where id = p_product_id and user_id = auth.uid() for update;
  if not found then raise exception 'Produk tidak ditemukan'; end if;

  v_delta := p_new_stock - v_cur;
  if v_delta = 0 then return v_cur; end if;

  insert into stock_movements (user_id, product_id, type, qty_change, note)
  values (auth.uid(), p_product_id, 'adjustment', v_delta, trim(p_note));
  return p_new_stock;
end $$;

-- Produk menipis dan habis (stok <= stok minimum)
create function low_stock()
returns table (product_id uuid, product_name text, category text, stock int, min_stock int)
language sql stable security invoker as $$
  select p.id, p.name, c.name, p.stock, p.min_stock
  from products p
  left join product_categories c on c.id = p.category_id
  where p.is_active and p.stock <= p.min_stock
  order by p.stock asc, p.name;
$$;

grant usage on schema public to authenticated;
grant execute on function adjust_stock(uuid, int, text) to authenticated;
grant execute on function low_stock() to authenticated;
