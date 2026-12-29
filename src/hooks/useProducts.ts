import { useState, useCallback, useEffect } from "react";
import { Product } from "@/types";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchProducts,
  addProduct as addP,
  updateProduct as updateP,
  deleteProduct as deleteP,
} from "@/data/products";
import { toast } from "sonner";

const CACHE_KEY = "qc_cache_products";

// Last loaded list, shown immediately while fresh data is fetched
function readCache(): Product[] {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeCache(data: Product[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // storage full or blocked: caching is optional
  }
}

export function useProducts() {
  const [products, setProducts] = useState<Product[]>(readCache);
  const [loading, setLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    try {
      const data = await fetchProducts();
      setProducts(data);
      writeCache(data);
    } catch (err) {
      console.error("Failed to load products:", err);
      toast.error("فشل تحميل الأصناف");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();

    // Realtime subscription
    const channelName = `products-realtime-${crypto.randomUUID()}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => loadProducts()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "product_stages" },
        () => loadProducts()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadProducts]);

  const addProduct = useCallback(async (product: Product) => {
    await addP(product);
  }, []);

  const updateProduct = useCallback(async (id: string, product: Product) => {
    await updateP(id, product);
  }, []);

  const deleteProduct = useCallback(async (id: string) => {
    await deleteP(id);
  }, []);

  return { products, loading, addProduct, updateProduct, deleteProduct, refresh: loadProducts };
}
