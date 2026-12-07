'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from '@/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function LoginPage() {
  const router = useRouter();
  const [state, action, pending] = useActionState(signIn, {
    error: undefined,
    success: false,
  });

  useEffect(() => {
    if (state?.success) {
      router.push('/kasir');
      router.refresh();
    }
  }, [state, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-lg border bg-card p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Ainaya Kasir</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Masuk untuk melanjutkan ke halaman kasir.
        </p>

        <form action={action} className="mt-6 space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="email@kasir.test"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••••"
            />
          </div>

          {state?.error && (
            <p className="text-sm text-destructive">{state.error}</p>
          )}

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? 'Masuk...' : 'Masuk'}
          </Button>
        </form>
      </div>
    </main>
  );
}
