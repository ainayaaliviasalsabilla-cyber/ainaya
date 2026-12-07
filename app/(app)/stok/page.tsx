import { AdjustForm } from '@/components/stock/adjust-form';
import { MovementsTable } from '@/components/stock/movements-table';
import { RestockForm } from '@/components/stock/restock-form';
import { createClient } from '@/lib/supabase/server';
import type { StockMovement } from '@/types/database';

export default async function StokPage() {
  const supabase = await createClient();
  const { data: movements } = await supabase
    .from('stock_movements')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  const { data: products } = await supabase.from('products').select('*');

  const movementsData = (movements ?? []) as StockMovement[];
  const productsData = (products ?? []) as Array<{
    id: string;
    name: string;
    stock: number;
    min_stock: number;
    is_active: boolean;
  }>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Stok</h1>

      <div className="rounded-lg border bg-card p-4">
        <h2 className="font-semibold">Barang Masuk (Restock)</h2>
        <div className="mt-4">
          <RestockForm products={productsData} />
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4">
        <h2 className="font-semibold">Penyesuaian Stok (Stok Opname)</h2>
        <div className="mt-4">
          <AdjustForm products={productsData} />
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4">
        <h2 className="font-semibold">Riwayat Mutasi Stok</h2>
        <div className="mt-4">
          <MovementsTable movements={movementsData} />
        </div>
      </div>
    </div>
  );
}
