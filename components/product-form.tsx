"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createProduct, updateProduct } from "@/actions/products";
import type { Product, ProductCategory } from "@/types/database";

const productFormSchema = z.object({
  name: z.string().trim().min(1, "Nama produk wajib diisi"),
  category_id: z.string().uuid().optional().nullable(),
  cost_price: z.number().int().min(0),
  selling_price: z.number().int().min(1),
  min_stock: z.number().int().min(0).default(5),
  initial_stock: z.number().int().min(0).default(0),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

interface ProductFormProps {
  categories: ProductCategory[];
  product?: Product | null;
  onDone: () => void;
}

export function ProductForm({ categories, product, onDone }: ProductFormProps) {
  const isEdit = Boolean(product);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: product?.name ?? "",
      category_id: product?.category_id ?? null,
      cost_price: product ? Number(product.cost_price) : 0,
      selling_price: product ? Number(product.selling_price) : 0,
      min_stock: product?.min_stock ?? 5,
      initial_stock: 0,
    },
  });

  const onValid = async (values: ProductFormValues) => {
    const payload = {
      name: values.name,
      category_id: values.category_id ?? null,
      cost_price: values.cost_price,
      selling_price: values.selling_price,
      min_stock: values.min_stock,
      ...(isEdit ? {} : { initial_stock: values.initial_stock }),
    };
    const res = isEdit && product ? await updateProduct(product.id, payload) : await createProduct(payload);
    if (res.error) {
      setError("name", { message: res.error });
      return;
    }
    onDone();
  };

  return (
    <form onSubmit={handleSubmit(onValid)} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="name" className="text-sm font-medium">
          Nama produk
        </label>
        <Input id="name" placeholder="Indomie Goreng" {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-2">
        <label htmlFor="category_id" className="text-sm font-medium">
          Kategori
        </label>
        <select id="category_id" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" {...register("category_id")}>
          <option value="">Umum</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label htmlFor="cost_price" className="text-sm font-medium">
            Harga beli (Rp)
          </label>
          <Input
            id="cost_price"
            type="number"
            min={0}
            {...register("cost_price", { valueAsNumber: true })}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="selling_price" className="text-sm font-medium">
            Harga jual (Rp)
          </label>
          <Input
            id="selling_price"
            type="number"
            min={1}
            {...register("selling_price", { valueAsNumber: true })}
          />
        </div>
      </div>

      {!isEdit && (
        <div className="space-y-2">
          <label htmlFor="initial_stock" className="text-sm font-medium">
            Stok awal
          </label>
          <Input
            id="initial_stock"
            type="number"
            min={0}
            {...register("initial_stock", { valueAsNumber: true })}
          />
        </div>
      )}

      {isEdit && (
        <div className="space-y-2">
          <label htmlFor="min_stock" className="text-sm font-medium">
            Stok minimum
          </label>
          <Input
            id="min_stock"
            type="number"
            min={0}
            {...register("min_stock", { valueAsNumber: true })}
          />
        </div>
      )}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Produk"}
      </Button>
    </form>
  );
}
