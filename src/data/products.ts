import { Product } from "@/types";

const STORAGE_KEY = "qc_products";

const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "croissant",
    name: "كرواسون",
    stages: {
      dough: { min: 68, max: 75 },
      baking: { min: 55, max: 62 },
      final: { min: 60, max: 68 },
    },
  },
  {
    id: "baguette",
    name: "باجيت",
    stages: {
      dough: { min: 350, max: 380 },
      baking: { min: 310, max: 340 },
    },
  },
  {
    id: "brioche",
    name: "بريوش",
    stages: {
      dough: { min: 45, max: 52 },
      baking: { min: 38, max: 44 },
      final: { min: 42, max: 50 },
    },
  },
  {
    id: "danish",
    name: "دانش",
    stages: {
      dough: { min: 85, max: 95 },
      baking: { min: 72, max: 82 },
      final: { min: 90, max: 105 },
    },
  },
  {
    id: "sourdough",
    name: "خبز العجين المخمر",
    stages: {
      dough: { min: 800, max: 850 },
      baking: { min: 720, max: 770 },
    },
  },
  {
    id: "pita",
    name: "خبز عربي",
    stages: {
      dough: { min: 90, max: 100 },
      baking: { min: 78, max: 88 },
    },
  },
  {
    id: "focaccia",
    name: "فوكاتشا",
    stages: {
      dough: { min: 400, max: 440 },
      baking: { min: 360, max: 400 },
      final: { min: 370, max: 410 },
    },
  },
];

function loadProducts(): Product[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [...DEFAULT_PRODUCTS];
}

function saveProducts(products: Product[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

let PRODUCTS: Product[] = loadProducts();

export function getProducts(): Product[] {
  return PRODUCTS;
}

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function addProduct(product: Product) {
  PRODUCTS = [...PRODUCTS, product];
  saveProducts(PRODUCTS);
}

export function updateProduct(id: string, updated: Product) {
  PRODUCTS = PRODUCTS.map((p) => (p.id === id ? updated : p));
  saveProducts(PRODUCTS);
}

export function deleteProduct(id: string) {
  PRODUCTS = PRODUCTS.filter((p) => p.id !== id);
  saveProducts(PRODUCTS);
}

export function getAvailableStages(product: Product): Array<{ value: string; label: string }> {
  const stages: Array<{ value: string; label: string }> = [];
  if (product.stages.dough) stages.push({ value: "dough", label: "عجين" });
  if (product.stages.baking) stages.push({ value: "baking", label: "تسوية" });
  if (product.stages.final) stages.push({ value: "final", label: "فينش" });
  return stages;
}
