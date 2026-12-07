import { formatRupiah } from '@/lib/format';

export interface LowStockRow {
  product_id: string;
  product_name: string;
  category: string;
  stock: number;
  min_stock: number;
}

export function LowStock({ rows }: { rows: LowStockRow[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Semua stok aman.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="p-2">Produk</th>
            <th className="p-2">Kategori</th>
            <th className="p-2">Stok</th>
            <th className="p-2">Stok Minimum</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.product_id} className="border-b">
              <td className="p-2 font-medium">{r.product_name}</td>
              <td className="p-2">{r.category}</td>
              <td className="p-2 font-semibold">{r.stock}</td>
              <td className="p-2">{r.min_stock}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
