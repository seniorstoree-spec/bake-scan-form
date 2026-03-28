import { Product, StageName } from "@/types";
import { supabase } from "@/integrations/supabase/client";

// Convert DB row to Product
function rowToProduct(row: any): Product {
  const stages: Product["stages"] = {};
  if (row.stage_dough_min != null && row.stage_dough_max != null) {
    stages.dough = { min: row.stage_dough_min, max: row.stage_dough_max };
  }
  if (row.stage_baking_min != null && row.stage_baking_max != null) {
    stages.baking = { min: row.stage_baking_min, max: row.stage_baking_max };
  }
  if (row.stage_final_min != null && row.stage_final_max != null) {
    stages.final = { min: row.stage_final_min, max: row.stage_final_max };
  }
  return { id: row.id, name: row.name, stages };
}

// Convert Product to DB row format
function productToRow(product: Product) {
  return {
    name: product.name,
    stage_dough_min: product.stages.dough?.min ?? null,
    stage_dough_max: product.stages.dough?.max ?? null,
    stage_baking_min: product.stages.baking?.min ?? null,
    stage_baking_max: product.stages.baking?.max ?? null,
    stage_final_min: product.stages.final?.min ?? null,
    stage_final_max: product.stages.final?.max ?? null,
  };
}

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data || []).map(rowToProduct);
}

export async function fetchProduct(id: string): Promise<Product | undefined> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToProduct(data) : undefined;
}

export async function addProduct(product: Product) {
  const { error } = await supabase
    .from("products")
    .insert({ id: product.id, ...productToRow(product) });
  if (error) throw error;
}

export async function updateProduct(id: string, product: Product) {
  const { error } = await supabase
    .from("products")
    .update(productToRow(product))
    .eq("id", id);
  if (error) throw error;
}

export async function deleteProduct(id: string) {
  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

// Synchronous lookup from a products array
export function getProductFrom(products: Product[], id: string): Product | undefined {
  return products.find((p) => p.id === id);
}

// Keep synchronous helpers that work on a passed product
export function getAvailableStages(product: Product): Array<{ value: string; label: string }> {
  const stages: Array<{ value: string; label: string }> = [];
  if (product.stages.dough) stages.push({ value: "dough", label: "عجين" });
  if (product.stages.baking) stages.push({ value: "baking", label: "تسوية" });
  if (product.stages.final) stages.push({ value: "final", label: "فينش" });
  return stages;
}
