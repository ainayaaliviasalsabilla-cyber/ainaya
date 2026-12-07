import { formatDate, formatRupiah } from '@/lib/format';

export interface UnsoldRow {
  product_id: string;
  product_name: string;
  category: string | null;
  selling_price: number;
  last_sold_at: string | null;
}

export function UnsoldProducts({ rows }: { rows: UnsoldRow[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Semua produk laku.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="p-2">Produk</th>
            <th className="p-2">Kategori</th>
            <th className="p-2">Harga Jual</th>
            <th className="p-2">Terakhir Terjual</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.product_id} className="border-b">
              <td className="p-2 font-medium">{r.product_name}</td>
              <td className="p-2">{r.category ?? '-'}</td>
              <td className="p-2">{formatRupiah(r.selling_price)}</td>
              <td className="p-2">
                {r.last_sold_at ? formatDate(r.last_sold_at) : 'Belum pernah'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
