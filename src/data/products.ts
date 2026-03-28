import { Product } from "@/types";

export const PRODUCTS: Product[] = [
  {
    id: "croissant",
    name: "Croissant",
    stages: {
      dough: { min: 68, max: 75 },
      baking: { min: 55, max: 62 },
      final: { min: 60, max: 68 },
    },
  },
  {
    id: "baguette",
    name: "Baguette",
    stages: {
      dough: { min: 350, max: 380 },
      baking: { min: 310, max: 340 },
    },
  },
  {
    id: "brioche",
    name: "Brioche",
    stages: {
      dough: { min: 45, max: 52 },
      baking: { min: 38, max: 44 },
      final: { min: 42, max: 50 },
    },
  },
  {
    id: "danish",
    name: "Danish Pastry",
    stages: {
      dough: { min: 85, max: 95 },
      baking: { min: 72, max: 82 },
      final: { min: 90, max: 105 },
    },
  },
  {
    id: "sourdough",
    name: "Sourdough Loaf",
    stages: {
      dough: { min: 800, max: 850 },
      baking: { min: 720, max: 770 },
    },
  },
  {
    id: "ciabatta",
    name: "Ciabatta",
    stages: {
      dough: { min: 280, max: 310 },
      baking: { min: 240, max: 270 },
    },
  },
  {
    id: "pita",
    name: "Pita Bread",
    stages: {
      dough: { min: 90, max: 100 },
      baking: { min: 78, max: 88 },
    },
  },
  {
    id: "focaccia",
    name: "Focaccia",
    stages: {
      dough: { min: 400, max: 440 },
      baking: { min: 360, max: 400 },
      final: { min: 370, max: 410 },
    },
  },
];

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function getAvailableStages(product: Product): Array<{ value: string; label: string }> {
  const stages: Array<{ value: string; label: string }> = [];
  if (product.stages.dough) stages.push({ value: "dough", label: "Dough" });
  if (product.stages.baking) stages.push({ value: "baking", label: "After Baking" });
  if (product.stages.final) stages.push({ value: "final", label: "After Filling" });
  return stages;
}
