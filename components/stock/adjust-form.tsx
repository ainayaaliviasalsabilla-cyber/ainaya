'use client';

import * as React from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { adjustStock } from '@/actions/stock';

export interface StockProduct {
  id: string;
  name: string;
  stock: number;
  min_stock?: number;
  is_active?: boolean;
}

interface AdjustFormProps {
  products: StockProduct[];
}

export function AdjustForm({ products }: AdjustFormProps) {
  const [productId, setProductId] = useState('');
  const [newStock, setNewStock] = useState(0);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    const res = await adjustStock(productId, newStock, note.trim());
    setPending(false);
    if (res.error) {
      setError(res.error);
      return;
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
      <div className="space-y-2">
        <label className="text-sm font-medium">Produk</label>
        <select
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm sm:w-64"
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          required
        >
          <option value="">Pilih produk...</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} (stok: {p.stock})
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Stok Sebenarnya</label>
        <Input
          type="number"
          min={0}
          className="w-28"
          value={newStock}
          onChange={(e) => setNewStock(Number(e.target.value))}
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Alasan</label>
        <Input
          placeholder="Mis. Rusak, hilang, salah hitung"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          required
        />
      </div>
      <Button type="submit" disabled={pending || !productId || !note.trim()}>
        {pending ? 'Menyimpan...' : 'Penyesuaian Stok'}
      </Button>
      {error && <p className="w-full text-sm text-destructive">{error}</p>}
    </form>
  );
}
