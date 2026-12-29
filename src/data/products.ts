import { Product, StageRange } from "@/types";
import { supabase } from "@/integrations/supabase/client";

export async function fetchProducts(): Promise<Product[]> {
  const [
    { data: productsData, error: pErr },
    { data: psData, error: psErr },
  ] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, created_at")
      .order("created_at", { ascending: true }),
    supabase
      .from("product_stages")
      .select("product_id, stage_id, min_weight, max_weight, stages(name)"),
  ]);
  if (pErr) throw pErr;
  if (psErr) throw psErr;

  const products: Product[] = (productsData || []).map((p: any) => {
    const stages: Record<string, StageRange> = {};
    const productStages = (psData || []).filter((ps: any) => ps.product_id === p.id);
    for (const ps of productStages) {
      const stageName = (ps as any).stages?.name;
      if (stageName) {
        stages[stageName] = { min: Number(ps.min_weight), max: Number(ps.max_weight) };
      }
    }
    return { id: p.id, name: p.name, stages };
  });

  return products;
}

export async function fetchProduct(id: string): Promise<Product | undefined> {
  const products = await fetchProducts();
  return products.find((p) => p.id === id);
}

export async function addProduct(product: Product) {
  const { error } = await supabase
    .from("products")
    .insert({ id: product.id, name: product.name });
  if (error) throw error;

  await saveProductStages(product.id, product.stages);
}

export async function updateProduct(id: string, product: Product) {
  const { error } = await supabase
    .from("products")
    .update({ name: product.name })
    .eq("id", id);
  if (error) throw error;

  // Delete old product_stages, insert new
  await supabase.from("product_stages").delete().eq("product_id", id);
  await saveProductStages(id, product.stages);
}

async function saveProductStages(productId: string, stages: Record<string, StageRange>) {
  // Look up stage IDs by name
  const stageNames = Object.keys(stages);
  if (stageNames.length === 0) return;

  const { data: stageRows, error } = await supabase
    .from("stages")
    .select("id, name")
    .in("name", stageNames);
  if (error) throw error;

  const inserts = (stageRows || [])
    .filter((s: any) => stages[s.name])
    .map((s: any) => ({
      product_id: productId,
      stage_id: s.id,
      min_weight: stages[s.name].min,
      max_weight: stages[s.name].max,
    }));

  if (inserts.length > 0) {
    const { error: insertErr } = await supabase.from("product_stages").insert(inserts);
    if (insertErr) throw insertErr;
  }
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

// Get available stages for a product
export function getAvailableStages(product: Product, stageLabels?: Record<string, string>): Array<{ value: string; label: string }> {
  return Object.keys(product.stages).map((name) => ({
    value: name,
    label: stageLabels?.[name] ?? name,
  }));
}
