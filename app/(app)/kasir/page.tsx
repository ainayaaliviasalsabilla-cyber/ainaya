'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { processSale } from '@/actions/sales';
import { MoneyInput } from '@/components/money-input';
import { Button } from '@/components/ui/button';
import { formatRupiah, formatDateTime } from '@/lib/format';
import type { Product, Sale } from '@/types/database';

interface CartItem {
  product: Product;
  qty: number;
}

const QUICK_AMOUNTS = [
  { value: 0, label: 'Uang Pas' },
  { value: 50000, label: 'Rp 50.000,-' },
  { value: 100000, label: 'Rp 100.000,-' },
];

export default function KasirPage() {
  const supabase = createClient();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [amountPaid, setAmountPaid] = useState(0);
  const [receipt, setReceipt] = useState<Sale | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('products').select('*').eq('is_active', true);
      setProducts((data as Product[]) ?? []);
      setLoading(false);
    })();
  }, []);

  const visibleProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, search]);

  const cartItems = useMemo(() => Object.values(cart), [cart]);
  const totalItems = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.qty, 0),
    [cartItems]
  );
  const totalPrice = useMemo(
    () =>
      cartItems.reduce(
        (sum, i) => sum + i.qty * Number(i.product.selling_price),
        0
      ),
    [cartItems]
  );
  const change = amountPaid - totalPrice;

  const addToCart = (product: Product) => {
    const existing = cart[product.id];
    const currentQty = existing?.qty ?? 0;
    const nextQty = currentQty + 1;
    if (product.stock < nextQty) {
      setNotice(`Stok tersisa ${product.stock} untuk ${product.name}`);
      return;
    }
    setNotice(null);
    setCart({
      ...cart,
      [product.id]: { product, qty: nextQty },
    });
  };

  const decQty = (productId: string) => {
    const item = cart[productId];
    if (!item) return;
    if (item.qty - 1 <= 0) {
      const next = { ...cart };
      delete next[productId];
      setCart(next);
      return;
    }
    setCart({ ...cart, [productId]: { ...item, qty: item.qty - 1 } });
  };

  const incQty = (productId: string) => {
    const item = cart[productId];
    if (!item) return;
    if (item.qty + 1 > item.product.stock) {
      setNotice(`Stok tersisa ${item.product.stock} untuk ${item.product.name}`);
      return;
    }
    setCart({ ...cart, [productId]: { ...item, qty: item.qty + 1 } });
  };

  const clearCart = () => {
    setCart({});
    setAmountPaid(0);
    setCustomerName('');
    setCustomerPhone('');
  };

  const handleProcess = async () => {
    setError(null);
    if (cartItems.length === 0) return;
    if (amountPaid < totalPrice) {
      setError('Uang pembeli kurang dari total harga.');
      return;
    }
    const res = await processSale({
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim() || null,
      items: cartItems.map((i) => ({
        product_id: i.product.id,
        qty: i.qty,
      })),
      amount_paid: amountPaid,
    });
    if (res.error) {
      setError(res.error);
      return;
    }
    const { data: sale } = await supabase
      .from('sales')
      .select('*')
      .eq('id', res.saleId)
      .single();
    setReceipt(sale as Sale);
    clearCart();
  };

  if (receipt) {
    return (
      <div className="mx-auto max-w-md space-y-6">
        <div className="rounded-lg border bg-card p-6">
          <h1 className="text-xl font-bold">Transaksi Sukses</h1>
          <p className="text-sm text-muted-foreground">Invoice: {receipt.invoice_no}</p>
          <p className="text-sm text-muted-foreground">
            Waktu: {formatDateTime(receipt.sold_at)}
          </p>
          {receipt.customer_name && (
            <p className="text-sm text-muted-foreground">
              Pelanggan: {receipt.customer_name}
            </p>
          )}
          <div className="mt-4 space-y-2 text-sm">
            <p>Omset: {formatRupiah(receipt.total_amount)}</p>
            <p>Profit: {formatRupiah(receipt.total_profit)}</p>
            <p>
              Dibayar: {formatRupiah(receipt.amount_paid)} · Kembalian:{' '}
              {formatRupiah(receipt.change_amount)}
            </p>
          </div>
          <div className="mt-6 flex gap-2">
            <Button className="flex-1" onClick={() => window.print()}>
              Cetak
            </Button>
            <Button
              className="flex-1"
              variant="outline"
              onClick={() => setReceipt(null)}
            >
              Transaksi Baru
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Kolom kiri: data pembeli + produk */}
      <div className="space-y-4">
        <div className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold">Data Pembeli</h2>
          <div className="mt-3 space-y-2">
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="Nama pembeli"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="No. HP (08xx... / +628xx...)"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold">Pencarian Produk</h2>
          <input
            className="mt-3 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            placeholder="Cari nama produk..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold">Produk</h2>
          {loading ? (
            <p className="mt-2 text-sm text-muted-foreground">Memuat produk...</p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {visibleProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={p.stock <= 0}
                  onClick={() => addToCart(p)}
                  className="rounded-lg border p-3 text-left disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <p className="text-sm font-medium">{p.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatRupiah(Number(p.selling_price))}
                  </p>
                  <p className="text-xs text-muted-foreground">Stok: {p.stock}</p>
                  {p.stock <= 0 && (
                    <p className="text-xs font-semibold text-destructive">Habis</p>
                  )}
                </button>
              ))}
              {visibleProducts.length === 0 && (
                <p className="text-sm text-muted-foreground">Tidak ada produk.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Kolom kanan: keranjang + pembayaran */}
      <div className="space-y-4">
        <div className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold">Keranjang</h2>
          {cartItems.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Keranjang kosong.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {cartItems.map((i) => (
                <li key={i.product.id} className="flex items-center justify-between gap-2 text-sm">
                  <div>
                    <p>{i.product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatRupiah(Number(i.product.selling_price))} × {i.qty}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => decQty(i.product.id)}>
                      -
                    </Button>
                    <span>{i.qty}</span>
                    <Button variant="outline" size="sm" onClick={() => incQty(i.product.id)}>
                      +
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 border-t pt-2 text-sm">
            <p>Total produk: {totalItems}</p>
            <p className="text-lg font-bold">Total: {formatRupiah(totalPrice)}</p>
          </div>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold">Pembayaran</h2>
          <div className="mt-3 space-y-2">
            <MoneyInput
              value={amountPaid ? String(amountPaid) : ''}
              onValueChange={setAmountPaid}
              placeholder="0"
            />
            <div className="flex gap-2">
              {QUICK_AMOUNTS.map((q) => (
                <Button
                  key={q.value}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAmountPaid(q.value)}
                >
                  {q.label}
                </Button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Kembalian: {formatRupiah(Math.max(change, 0))}
            </p>
          </div>
          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
          {notice && <p className="mt-2 text-sm text-destructive">{notice}</p>}
          <Button
            className="mt-4 w-full"
            disabled={cartItems.length === 0 || amountPaid < totalPrice}
            onClick={handleProcess}
          >
            Proses Transaksi
          </Button>
        </div>
      </div>
    </div>
  );
}
