'use client';

import { useEffect, useState } from 'react';
import { ProductForm } from '@/components/product-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';
import type { Product, ProductCategory } from '@/types/database';

export default function ProdukPage() {
  const supabase = createClient();
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: catData } = await supabase.from('product_categories').select('*');
      const { data: prodData } = await supabase.from('products').select(
        '*, product_categories(name)'
      );
      setCategories((catData ?? []) as ProductCategory[]);
      setProducts((prodData ?? []) as unknown as Product[]);
      setLoading(false);
    })();
  }, []);

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Produk</h1>
        <Button onClick={() => setFormOpen((v) => !v)}>
          {formOpen ? 'Tutup Form' : 'Tambah Produk'}
        </Button>
      </div>

      {formOpen && (
        <div className="rounded-lg border bg-card p-4">
          <ProductForm categories={categories} onDone={() => setFormOpen(false)} />
        </div>
      )}

      <div className="rounded-lg border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Daftar Produk</h2>
          <div className="w-64">
            <Input placeholder="Cari nama produk..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        {loading ? (
          <p className="mt-2 text-sm text-muted-foreground">Memuat produk...</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">Nama</th>
                  <th className="p-2">Kategori</th>
                  <th className="p-2">Harga Beli</th>
                  <th className="p-2">Harga Jual</th>
                  <th className="p-2">Margin</th>
                  <th className="p-2">Stok</th>
                  <th className="p-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b">
                    <td className="p-2">{p.name}</td>
                    <td className="p-2">{p.category_id ?? '-'}</td>
                    <td className="p-2">{p.cost_price}</td>
                    <td className="p-2">{p.selling_price}</td>
                    <td className="p-2">
                      {p.selling_price > 0
                        ? `${(((p.selling_price - p.cost_price) / p.selling_price) * 100).toFixed(1)}%`
                        : '-'}
                    </td>
                    <td className="p-2">{p.stock}</td>
                    <td className="p-2">{p.is_active ? 'Aktif' : 'Nonaktif'}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-2 text-center text-muted-foreground">
                      Tidak ada produk.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
