'use client';

import { formatDateTime } from '@/lib/format';
import type { StockMovement, StockMovementType } from '@/types/database';

const TYPE_LABELS: Record<StockMovementType, string> = {
  initial: 'Stok Awal',
  restock: 'Barang Masuk',
  sale: 'Penjualan',
  adjustment: 'Penyesuaian',
};

interface MovementsTableProps {
  movements: StockMovement[];
}

export function MovementsTable({ movements }: MovementsTableProps) {
  if (movements.length === 0) {
    return <p className="text-sm text-muted-foreground">Belum ada mutasi stok.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="p-2">Waktu</th>
            <th className="p-2">Jenis</th>
            <th className="p-2">Perubahan</th>
            <th className="p-2">Stok Setelah</th>
            <th className="p-2">Catatan</th>
          </tr>
        </thead>
        <tbody>
          {movements.map((m) => (
            <tr key={m.id} className="border-b">
              <td className="p-2">{formatDateTime(m.created_at)}</td>
              <td className="p-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    m.type === 'sale'
                      ? 'bg-red-100 text-red-700'
                      : m.type === 'adjustment'
                        ? 'bg-yellow-100 text-yellow-700'
                        : m.type === 'restock'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {TYPE_LABELS[m.type]}
                </span>
              </td>
              <td className="p-2 font-semibold">
                {m.qty_change > 0 ? '+' : ''}
                {m.qty_change}
              </td>
              <td className="p-2">{m.stock_after}</td>
              <td className="p-2">{m.note ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
