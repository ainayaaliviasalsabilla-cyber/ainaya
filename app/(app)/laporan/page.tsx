import { formatInTimeZone } from 'date-fns-tz';
import { formatRupiah, formatPercent } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { LowStock } from '@/components/report/low-stock';
import { TopProducts } from '@/components/report/top-products';
import { TrendLine } from '@/components/report/trend-line';
import { UnsoldProducts } from '@/components/report/unsold-products';

interface SummaryRow {
  total_omset: number;
  total_profit: number;
  volume_transaksi: number;
  rata_rata_margin: number;
  margin_realisasi: number;
  nilai_persediaan: number;
}

interface TrendPoint {
  tanggal: string;
  volume: number;
}

interface TopProductRow {
  product_id: string;
  product_name: string;
  qty_terjual: number;
  omset: number;
}

interface UnsoldRow {
  product_id: string;
  product_name: string;
  category: string | null;
  selling_price: number;
  last_sold_at: string | null;
}

interface LowStockRow {
  product_id: string;
  product_name: string;
  category: string;
  stock: number;
  min_stock: number;
}

export default async function LaporanPage() {
  const supabase = await createClient();

  const todayStr = formatInTimeZone(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
  const from = new Date(`${todayStr}T00:00:00+07:00`);
  const pFrom = formatInTimeZone(new Date(from.getTime() - 29 * 24 * 60 * 60 * 1000), 'Asia/Jakarta', 'yyyy-MM-dd');
  const pTo = todayStr;

  const { data: summary } = await supabase.rpc('report_summary', {
    p_from: pFrom,
    p_to: pTo,
  });
  const { data: trend } = await supabase.rpc('sales_trend', {
    p_from: pFrom,
    p_to: pTo,
  });
  const { data: top } = await supabase.rpc('top_products', {
    p_from: pFrom,
    p_to: pTo,
    p_limit: 10,
  });
  const { data: unsold } = await supabase.rpc('unsold_last_7_days');
  const { data: low } = await supabase.rpc('low_stock');

  const summaryRow = ((summary ?? []) as SummaryRow[])[0] ?? null;
  const trendData = (trend ?? []) as TrendPoint[];
  const topRows = (top ?? []) as TopProductRow[];
  const unsoldRows = (unsold ?? []) as UnsoldRow[];
  const lowStockRows = (low ?? []) as LowStockRow[];

  const cards = [
    { label: 'Total Omset', value: formatRupiah(summaryRow?.total_omset ?? 0) },
    { label: 'Total Profit', value: formatRupiah(summaryRow?.total_profit ?? 0) },
    { label: 'Volume Transaksi', value: String(summaryRow?.volume_transaksi ?? 0) },
    { label: 'Rata-rata Margin', value: formatPercent(Number(summaryRow?.rata_rata_margin ?? 0)) },
    { label: 'Margin Realisasi', value: formatPercent(Number(summaryRow?.margin_realisasi ?? 0)) },
    { label: 'Nilai Persediaan', value: formatRupiah(summaryRow?.nilai_persediaan ?? 0) },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Laporan</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-xl font-bold">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border bg-card p-4">
        <h2 className="font-semibold">Tren Volume Transaksi</h2>
        <div className="mt-4">
          <TrendLine data={trendData} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold">Produk Paling Laku</h2>
          <div className="mt-4">
            <TopProducts rows={topRows} />
          </div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold">Stok Menipis &amp; Habis</h2>
          <div className="mt-4">
            <LowStock rows={lowStockRows} />
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4">
        <h2 className="font-semibold">Produk Tidak Terjual (7 Hari Terakhir)</h2>
        <div className="mt-4">
          <UnsoldProducts rows={unsoldRows} />
        </div>
      </div>
    </div>
  );
}
