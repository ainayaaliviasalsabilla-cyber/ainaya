'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Kategori wajib diisi')
    .max(100, 'Kategori maksimal 100 karakter'),
});

export async function createCategory(name: string) {
  const parsed = categorySchema.parse({ name });
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('product_categories')
    .insert({ name: parsed.name })
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath('/produk');
  return { category: data };
}

export async function updateCategory(id: string, name: string) {
  const parsed = categorySchema.parse({ name });
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('product_categories')
    .update({ name: parsed.name })
    .eq('id', id)
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath('/produk');
  return { category: data };
}

export async function deleteCategory(id: string) {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', id);

  if (error) return { error: error.message };
  if (count && count > 0) {
    return { error: 'Kategori tidak bisa dihapus karena masih digunakan produk.' };
  }

  const { error: delError } = await supabase
    .from('product_categories')
    .delete()
    .eq('id', id);
  if (delError) return { error: delError.message };

  revalidatePath('/produk');
  return { success: true };
}
