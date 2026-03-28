import { useState, useCallback } from "react";
import { Product } from "@/types";
import {
  getProducts,
  addProduct as addP,
  updateProduct as updateP,
  deleteProduct as deleteP,
} from "@/data/products";

export function useProducts() {
  const [products, setProducts] = useState<Product[]>(getProducts);

  const refresh = useCallback(() => setProducts(getProducts()), []);

  const addProduct = useCallback((product: Product) => {
    addP(product);
    setProducts(getProducts());
  }, []);

  const updateProduct = useCallback((id: string, product: Product) => {
    updateP(id, product);
    setProducts(getProducts());
  }, []);

  const deleteProduct = useCallback((id: string) => {
    deleteP(id);
    setProducts(getProducts());
  }, []);

  return { products, addProduct, updateProduct, deleteProduct, refresh };
}
