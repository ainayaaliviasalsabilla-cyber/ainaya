'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const productSchema = z.object({
  name: z.string().trim().min(1, 'Nama produk wajib diisi').max(150),
  category_id: z.string().uuid().nullable(),
  cost_price: z.number().int().min(0, 'Harga beli minimal 0'),
  selling_price: z.number().int().min(1, 'Harga jual harus lebih dari 0'),
  min_stock: z.number().int().min(0, 'Stok minimum minimal 0').default(5),
  initial_stock: z.number().int().min(0).default(0),
});

export async function createProduct(input: unknown) {
  const data = productSchema.parse(input);
  const supabase = await createClient();

  const { data: product, error } = await supabase
    .from('products')
    .insert({
      name: data.name,
      category_id: data.category_id,
      cost_price: data.cost_price,
      selling_price: data.selling_price,
      min_stock: data.min_stock,
      is_active: true,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  // Stok awal > 0 dicatat lewat mutasi 'initial'
  if (data.initial_stock > 0) {
    const { error: stockError } = await supabase
      .from('stock_movements')
      .insert({
        user_id: product.user_id,
        product_id: product.id,
        type: 'initial',
        qty_change: data.initial_stock,
        note: 'Stok awal',
      });
    if (stockError) return { error: stockError.message };
  }

  revalidatePath('/produk');
  return { product };
}

const updateSchema = z.object({
  name: z.string().trim().min(1, 'Nama produk wajib diisi').max(150),
  category_id: z.string().uuid().nullable(),
  cost_price: z.number().int().min(0, 'Harga beli minimal 0'),
  selling_price: z.number().int().min(1, 'Harga jual harus lebih dari 0'),
  min_stock: z.number().int().min(0, 'Stok minimum minimal 0').default(5),
});

export async function updateProduct(id: string, input: unknown) {
  const parsed = updateSchema.parse(input);
  const supabase = await createClient();
  const { data: product, error } = await supabase
    .from('products')
    .update({
      name: parsed.name,
      category_id: parsed.category_id,
      cost_price: parsed.cost_price,
      selling_price: parsed.selling_price,
      min_stock: parsed.min_stock,
    })
    .eq('id', id)
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath('/produk');
  return { product };
}

export async function toggleProductActive(id: string) {
  const supabase = await createClient();
  const { data: product, error: fetchError } = await supabase
    .from('products')
    .select('is_active')
    .eq('id', id)
    .single();
  if (fetchError) return { error: fetchError.message };

  const { data: updated, error } = await supabase
    .from('products')
    .update({ is_active: !product.is_active })
    .eq('id', id)
    .select()
    .single();
  if (error) return { error: error.message };

  revalidatePath('/produk');
  return { product: updated };
}
