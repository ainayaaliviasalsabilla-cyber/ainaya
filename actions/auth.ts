'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export async function signIn(
  prevState: { error?: string; success?: boolean },
  formData: FormData
) {
  const supabase = await createClient();
  const email = (formData.get('email') as string)?.trim();
  const password = (formData.get('password') as string) ?? '';

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message, success: false };
  }

  revalidatePath('/', 'layout');
  return { success: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: 'global' });
}
