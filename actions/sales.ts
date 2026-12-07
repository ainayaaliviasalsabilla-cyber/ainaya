'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const itemSchema = z.object({
  product_id: z.string().uuid(),
  qty: z.number().int().min(1),
});

const processSaleSchema = z.object({
  customer_name: z.string().trim().min(1, 'Nama pembeli wajib diisi'),
  customer_phone: z.string().trim().nullable().default(null),
  items: z.array(itemSchema).min(1, 'Keranjang kosong'),
  amount_paid: z.number().int().min(0, 'Uang pembayaran minimal 0'),
});

export type ProcessSaleResult = { error?: string; saleId?: string };

export async function processSale(input: unknown): Promise<ProcessSaleResult> {
  const data = processSaleSchema.parse(input);
  const supabase = await createClient();

  const { data: sale, error } = await supabase.rpc('process_sale', {
    p_customer_name: data.customer_name,
    p_customer_phone: data.customer_phone,
    p_items: data.items,
    p_amount_paid: data.amount_paid,
  });

  if (error) return { error: error.message };
  if (!sale) return { error: 'Transaksi gagal diproses.' };

  return { saleId: sale };
}
