'use client';

import * as React from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { restockProduct } from '@/actions/stock';

export interface StockProduct {
  id: string;
  name: string;
  stock: number;
  min_stock?: number;
  is_active?: boolean;
}

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface RestockFormProps {
  products: StockProduct[];
}

export function RestockForm({ products }: RestockFormProps) {
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [occurredAt, setOccurredAt] = useState(() => toLocalInput(new Date()));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    const res = await restockProduct(productId, qty, note.trim() || null, occurredAt);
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
        <label className="text-sm font-medium">Jumlah</label>
        <Input
          type="number"
          min={1}
          className="w-28"
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Tanggal-jam</label>
        <Input
          type="datetime-local"
          value={occurredAt}
          onChange={(e) => setOccurredAt(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Catatan</label>
        <Input
          placeholder="Mis. Nama pemasok"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <Button type="submit" disabled={pending || !productId}>
        {pending ? 'Menyimpan...' : 'Barang Masuk'}
      </Button>
      {error && <p className="w-full text-sm text-destructive">{error}</p>}
    </form>
  );
}
