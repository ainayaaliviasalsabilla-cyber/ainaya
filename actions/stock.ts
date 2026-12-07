'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export async function restockProduct(
  productId: string,
  qty: number,
  note: string | null,
  occurredAt: string | null
) {
  const supabase = await createClient();
  const { error } = await supabase.from('stock_movements').insert({
    user_id: (
      await supabase.auth.getUser()
    ).data.user?.id ?? '',
    product_id: productId,
    type: 'restock',
    qty_change: qty,
    note: note || 'Barang masuk',
    created_at: occurredAt ? new Date(occurredAt) : new Date(),
  });
  if (error) return { error: error.message };

  revalidatePath('/stok');
  return { success: true };
}

export async function adjustStock(
  productId: string,
  newStock: number,
  note: string
) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('adjust_stock', {
    p_product_id: productId,
    p_new_stock: newStock,
    p_note: note,
  });
  if (error) return { error: error.message };

  revalidatePath('/stok');
  return { success: true };
}
