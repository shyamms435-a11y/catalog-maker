import {
  BrandFilter,
  BrandId,
  CatalogPageItem,
  CatalogPageSection,
  DEFAULT_CATALOG_CATEGORIES,
  Product,
} from '../types/catalog';

export const CARDS_PER_ROW = 3;
export const COMBO_CARDS_PER_ROW = 2;
export const CARDS_PER_PAGE = 24;

// Exact A4 vertical flow budget in millimeters (matching @media print & 96dpi screen preview)
const PAGE_BODY_BUDGET_MM = 250;
const SECTION_HEADER_MM = 8.2;
const SECTION_TOP_GAP_MM = 2.8;

const CARD_ROW_MM = 28.4;
const ROW_GAP_MM = 1.8;

const COMBO_ROW_MM = 38.2;
const COMBO_ROW_GAP_MM = 2.2;

export function normCategory(value: string | null | undefined): string {
  return String(value ?? '').trim().toLowerCase();
}

/**
 * Determines whether a category uses the featured 2-column Combo Card pattern.
 * Automatically matches categories containing "combo", "bundle", "value pack", or "kit",
 * and respects explicit per-category user overrides.
 */
export function isComboCategory(
  category: string,
  overrides: Record<string, boolean> = {},
): boolean {
  const key = normCategory(category);
  if (!key) return false;
  if (Object.prototype.hasOwnProperty.call(overrides, key)) {
    return Boolean(overrides[key]);
  }
  return /\b(combo|combos|bundle|bundles|value pack|gift pack|meal box|kit)\b/i.test(key);
}

/**
 * Classifies a category into either:
 * - 'spdf' (Sri Pandurangan Divine Fresh — mother company brand: Fresh Produce, Sprouts, Greens, Cut Vegetables)
 * - 'nutristaples' (NutriStaples™ — sub-brand: Dry Staples, Pulses, Millets, Rice, Dry Fruits, Seeds, Spices, Oils, Ghee, and all Combos)
 */
export function getCategoryBrand(
  category: string,
  brandOverrides: Record<string, BrandId> = {},
  comboOverrides: Record<string, boolean> = {},
): BrandId {
  const key = normCategory(category);
  if (!key) return 'nutristaples';

  if (Object.prototype.hasOwnProperty.call(brandOverrides, key)) {
    return brandOverrides[key];
  }

  // All combos belong to NutriStaples (including Sprouts Meal Combos)
  if (isComboCategory(category, comboOverrides)) {
    return 'nutristaples';
  }

  // Explicit dry staples / oils / ghee / nuts / spices belong to NutriStaples
  if (
    /\b(dry\s*fruit|dry\s*fruits|dried|oil|oils|ghee|pulse|pulses|lentil|lentils|dal|millet|millets|grain|grains|rice|seed|seeds|spice|spices|masala|nut|nuts|flour|atta|honey|jaggery|sugar|salt)\b/i.test(
      key,
    )
  ) {
    return 'nutristaples';
  }

  // Fresh produce categories belong to mother company Sri Pandurangan Divine Fresh
  if (
    /\b(fresh|sprout|sprouts|green|greens|leafy|cut|cuts|vegetable|vegetables|veg|veggie|veggies|fruit|fruits|produce|salad|salads|herb|herbs|microgreen|microgreens|mushroom|mushrooms|keerai|spinach)\b/i.test(
      key,
    )
  ) {
    return 'spdf';
  }

  return 'nutristaples';
}

export function getBrandDisplayName(brand: BrandId): string {
  return brand === 'spdf' ? 'Sri Pandurangan Divine Fresh' : 'NutriStaples™';
}

export function basename(pathStr: string | null | undefined): string {
  return (
    String(pathStr ?? '')
      .split(/[\\/]/)
      .pop()
      ?.trim()
      .toLowerCase() ?? ''
  );
}

export function parsePriceNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const cleaned = String(val).replace(/[^0-9.-]/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function formatMoney(amount: number | null | undefined, currency: string): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return '';
  const hasDecimals = Math.abs(amount - Math.round(amount)) > 0.001;
  const formatted = hasDecimals
    ? amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : Math.round(amount).toLocaleString('en-IN');
  return `${currency}${formatted}`;
}

export function computeSavingsPercent(price: number | null, mrp: number | null): number | null {
  if (price === null || mrp === null || mrp <= 0 || price >= mrp) return null;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function getOrderedCategories(
  products: Product[],
  customCategories: string[],
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  const pushUnique = (cat: string) => {
    const clean = cat.trim();
    if (!clean) return;
    const key = normCategory(clean);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  };

  for (const c of DEFAULT_CATALOG_CATEGORIES) pushUnique(c);
  for (const c of customCategories) pushUnique(c);
  for (const p of products) {
    if (p.category) pushUnique(p.category);
  }

  return result;
}

function rowsHeightMm(rowCount: number, rowMm: number, gapMm: number): number {
  if (rowCount <= 0) return 0;
  return rowCount * rowMm + (rowCount - 1) * gapMm;
}

function maxRowsThatFit(availableMm: number, rowMm: number, gapMm: number): number {
  if (availableMm < rowMm) return 0;
  return Math.floor((availableMm + gapMm) / (rowMm + gapMm));
}

/**
 * Compact continuous A4 flow pagination with two-brand separation:
 * - Groups Sri Pandurangan Divine Fresh (Fresh Produce) separately from NutriStaples™
 *   (Dry Staples, Oils, Ghee & Combos) so every page carries the exact matching company header.
 * - Within each brand, categories flow continuously into remaining space under crisp inline
 *   category titles so there is no wasted whitespace.
 * - Combo categories automatically render in the 2-column Featured Combo Card pattern.
 */
export function buildCatalogPages(
  products: Product[],
  orderedCategories: string[],
  activeCategory: string,
  includeCategoryCovers: boolean,
  comboCategoryOverrides: Record<string, boolean> = {},
  brandCategoryOverrides: Record<string, BrandId> = {},
  activeBrand: BrandFilter = 'all',
): CatalogPageItem[] {
  if (!products.length) return [];

  const grouped: { category: string; brand: BrandId; items: Product[] }[] = [];

  if (activeCategory !== '__ALL__') {
    const targetKey = normCategory(activeCategory);
    const filtered = products.filter((p) => normCategory(p.category) === targetKey);
    if (!filtered.length) return [];
    const brand = getCategoryBrand(activeCategory, brandCategoryOverrides, comboCategoryOverrides);
    if (activeBrand !== 'all' && brand !== activeBrand) return [];
    grouped.push({ category: activeCategory, brand, items: filtered });
  } else {
    const usedIds = new Set<string>();
    const spdfGroups: { category: string; brand: BrandId; items: Product[] }[] = [];
    const nsGroups: { category: string; brand: BrandId; items: Product[] }[] = [];

    for (const cat of orderedCategories) {
      const key = normCategory(cat);
      const items = products.filter(
        (p) => !usedIds.has(p.id) && normCategory(p.category) === key,
      );
      if (items.length) {
        items.forEach((item) => usedIds.add(item.id));
        const brand = getCategoryBrand(cat, brandCategoryOverrides, comboCategoryOverrides);
        if (activeBrand === 'all' || brand === activeBrand) {
          if (brand === 'spdf') spdfGroups.push({ category: cat, brand, items });
          else nsGroups.push({ category: cat, brand, items });
        }
      }
    }

    const uncategorized = products.filter((p) => !usedIds.has(p.id));
    if (uncategorized.length && (activeBrand === 'all' || activeBrand === 'nutristaples')) {
      nsGroups.push({
        category: 'Other Products',
        brand: 'nutristaples',
        items: uncategorized,
      });
    }

    grouped.push(...spdfGroups, ...nsGroups);
  }

  if (!grouped.length) return [];

  const rawPages: Omit<CatalogPageItem, 'pageNumber' | 'totalPages'>[] = [];

  let currentSections: CatalogPageSection[] = [];
  let currentBrand: BrandId | null = null;
  let usedMm = 0;

  const flushGridPage = () => {
    if (!currentSections.length || !currentBrand) return;
    const uniqueCats = Array.from(new Set(currentSections.map((s) => s.category)));
    rawPages.push({
      type: 'grid',
      brand: currentBrand,
      categoryLabel: uniqueCats.join(' · '),
      products: currentSections.flatMap((s) => s.products),
      sections: currentSections,
    });
    currentSections = [];
    currentBrand = null;
    usedMm = 0;
  };

  for (const group of grouped) {
    // Always start a fresh page when switching between Mother Brand (SPDF) and Sub-Brand (NutriStaples)
    if (currentBrand && currentBrand !== group.brand) {
      flushGridPage();
    }

    const layout: 'standard' | 'combo' = isComboCategory(
      group.category,
      comboCategoryOverrides,
    )
      ? 'combo'
      : 'standard';

    const perRow = layout === 'combo' ? COMBO_CARDS_PER_ROW : CARDS_PER_ROW;
    const rowMm = layout === 'combo' ? COMBO_ROW_MM : CARD_ROW_MM;
    const gapMm = layout === 'combo' ? COMBO_ROW_GAP_MM : ROW_GAP_MM;

    if (includeCategoryCovers) {
      flushGridPage();
      rawPages.push({
        type: 'cover',
        brand: group.brand,
        categoryLabel: group.category,
        products: [],
        sections: [],
        productCountInCategory: group.items.length,
      });
    }

    let offset = 0;
    const totalInCategory = group.items.length;

    while (offset < totalInCategory) {
      const isContinuation = offset > 0;
      const topGap = currentSections.length > 0 ? SECTION_TOP_GAP_MM : 0;
      const headerCost = topGap + SECTION_HEADER_MM;
      const availableForRows = PAGE_BODY_BUDGET_MM - usedMm - headerCost;
      const fitRows = maxRowsThatFit(availableForRows, rowMm, gapMm);

      // Never orphan a category heading without at least 1 row of products
      if (fitRows < 1 && currentSections.length > 0) {
        flushGridPage();
        continue;
      }

      const safeRows = Math.max(1, fitRows);
      const takeCount = Math.min(totalInCategory - offset, safeRows * perRow);
      const slice = group.items.slice(offset, offset + takeCount);
      const actualRows = Math.ceil(slice.length / perRow);
      const nextOffset = offset + takeCount;
      const isLastSliceOfCategory = nextOffset >= totalInCategory;

      currentBrand = group.brand;
      currentSections.push({
        category: group.category,
        brand: group.brand,
        layout,
        isContinuation,
        isLastSliceOfCategory,
        totalInCategory,
        products: slice,
      });

      usedMm += headerCost + rowsHeightMm(actualRows, rowMm, gapMm);
      offset = nextOffset;

      if (offset < totalInCategory) {
        flushGridPage();
      }
    }
  }

  flushGridPage();

  const totalPages = rawPages.length;
  return rawPages.map((page, idx) => ({
    ...page,
    pageNumber: idx + 1,
    totalPages,
  }));
}
