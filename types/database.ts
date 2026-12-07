export type ProductStatus = 'active' | 'inactive';

export interface ProductCategory {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

export interface Product {
  id: string;
  user_id: string;
  category_id: string | null;
  name: string;
  cost_price: number; // harga beli (bigint, rupiah)
  selling_price: number; // harga jual (bigint, rupiah)
  stock: number; // stok saat ini (diubah trigger)
  min_stock: number; // batas peringatan
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  user_id: string;
  name: string;
  phone: string | null;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  product_name: string;
  qty: number;
  unit_cost: number;
  unit_price: number;
  subtotal: number;
  profit: number;
}

export interface Sale {
  id: string;
  user_id: string;
  customer_id: string | null;
  invoice_no: string;
  customer_name: string;
  customer_phone: string | null;
  total_amount: number;
  total_cost: number;
  total_profit: number;
  amount_paid: number;
  change_amount: number;
  sold_at: string;
  created_at: string;
}

export type StockMovementType = 'initial' | 'restock' | 'sale' | 'adjustment';

export interface StockMovement {
  id: string;
  user_id: string;
  product_id: string;
  type: StockMovementType;
  qty_change: number;
  stock_after: number;
  sale_id: string | null;
  note: string | null;
  created_at: string;
}
