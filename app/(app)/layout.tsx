import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { signOut } from '@/actions/auth';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/server';

export default async function AppLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-4">
            <span className="text-lg font-bold">Ainaya Kasir</span>
            <nav className="hidden items-center gap-1 sm:flex">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/kasir">Kasir</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/produk">Produk</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/stok">Stok</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/laporan">Laporan</Link>
              </Button>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground md:inline">
              {user.email}
            </span>
            <form action={signOut}>
              <Button variant="outline" size="sm">
                Keluar
              </Button>
            </form>
          </div>
        </div>
        <nav className="border-t bg-card sm:hidden">
          <div className="flex gap-1 overflow-x-auto px-2 py-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/kasir">Kasir</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/produk">Produk</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/stok">Stok</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/laporan">Laporan</Link>
            </Button>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
