import { formatRupiah } from '@/lib/format';

export interface TopProductRow {
  product_id: string;
  product_name: string;
  qty_terjual: number;
  omset: number;
}

export function TopProducts({ rows }: { rows: TopProductRow[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Belum ada penjualan.</p>;
  }
  const maxQty = Math.max(...rows.map((r) => r.qty_terjual), 1);
  return (
    <ol className="space-y-2">
      {rows.map((r, idx) => (
        <li key={r.product_id} className="flex items-center justify-between gap-2 text-sm">
          <span>
            {idx + 1}. {r.product_name} — {r.qty_terjual} item
            <span className="text-muted-foreground"> (skor: {Math.round((r.qty_terjual / maxQty) * 100)})</span>
          </span>
          <span className="font-semibold">{formatRupiah(r.omset)}</span>
        </li>
      ))}
    </ol>
  );
}
