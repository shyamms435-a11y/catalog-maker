import {
  BrandFilter,
  BrandId,
  CatalogSettings,
  CatalogThemeId,
  PriceTier,
  Product,
  WorkspaceView,
} from '../types/catalog';
import {
  ShyamJrActionCall,
  ShyamJrActionResult,
} from '../types/shyamJr';
import { getCategoryBrand, normCategory } from './pagination';

export interface ShyamJrSideEffects {
  navigateView?: WorkspaceView;
  navigateBrand?: BrandFilter;
  navigateCategory?: string;
  navigatePageIndex?: number;
  loadSample?: boolean;
  exportFormat?: 'pdf' | 'excel';
}

export interface ShyamJrExecutionOutput {
  nextProducts: Product[];
  nextCustomCategories: string[];
  nextSettings: CatalogSettings;
  results: ShyamJrActionResult[];
  sideEffects: ShyamJrSideEffects;
  mutated: boolean;
}

const VALID_THEMES: CatalogThemeId[] = ['slate', 'emerald', 'espresso', 'plum'];
const VALID_SCOPES: CatalogSettings['exportScope'][] = [
  'all',
  'spdf',
  'nutristaples',
  'active',
];
const VALID_VIEWS: WorkspaceView[] = ['preview', 'products', 'import', 'print'];

function toFiniteNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function roundPrice(val: number): number {
  const clamped = Math.max(0, val);
  return Math.round(clamped * 100) / 100;
}

function parseTiers(raw: unknown): PriceTier[] {
  if (!Array.isArray(raw)) return [];
  const tiers: PriceTier[] = [];
  for (const item of raw.slice(0, 3)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const qty = typeof obj.qty === 'string' ? obj.qty.trim() : '';
    const price = toFiniteNumber(obj.price);
    const mrp = toFiniteNumber(obj.mrp);
    if (qty || price !== null || mrp !== null) {
      tiers.push({ qty: qty || `Pack ${tiers.length + 1}`, price, mrp });
    }
  }
  return tiers;
}

function findMatchingProductIndex(
  products: Product[],
  productId?: unknown,
  productNameMatch?: unknown,
): number {
  if (typeof productId === 'string' && productId.trim()) {
    const exactId = products.findIndex((p) => p.id === productId.trim());
    if (exactId >= 0) return exactId;
  }
  if (typeof productNameMatch === 'string' && productNameMatch.trim()) {
    const q = productNameMatch.trim().toLowerCase();
    const exactName = products.findIndex((p) => p.name.trim().toLowerCase() === q);
    if (exactName >= 0) return exactName;
    const partial = products.findIndex((p) => p.name.toLowerCase().includes(q));
    if (partial >= 0) return partial;
  }
  return -1;
}

function adjustNum(
  value: number | null,
  percentChange: number | null,
  flatChange: number | null,
): number | null {
  if (value === null) return null;
  let next = value;
  if (percentChange !== null) {
    next = next * (1 + percentChange / 100);
  }
  if (flatChange !== null) {
    next = next + flatChange;
  }
  return roundPrice(next);
}

export function executeShyamJrActions(
  actions: ShyamJrActionCall[],
  currentProducts: Product[],
  currentCustomCategories: string[],
  currentSettings: CatalogSettings,
): ShyamJrExecutionOutput {
  let nextProducts = currentProducts.map((p) => ({
    ...p,
    tiers: p.tiers.map((t) => ({ ...t })),
  }));
  let nextCustomCategories = [...currentCustomCategories];
  let nextSettings: CatalogSettings = {
    ...currentSettings,
    comboCategoryOverrides: { ...currentSettings.comboCategoryOverrides },
    brandCategoryOverrides: { ...currentSettings.brandCategoryOverrides },
  };

  const results: ShyamJrActionResult[] = [];
  const sideEffects: ShyamJrSideEffects = {};
  let mutated = false;

  const ensureCustomCategory = (catName: string) => {
    const trimmed = catName.trim();
    if (!trimmed) return;
    if (!nextCustomCategories.some((c) => normCategory(c) === normCategory(trimmed))) {
      nextCustomCategories.push(trimmed);
    }
  };

  for (const action of actions) {
    const args = action.args ?? {};

    switch (action.name) {
      case 'add_product': {
        const name = typeof args.name === 'string' ? args.name.trim() : '';
        const category = typeof args.category === 'string' ? args.category.trim() : '';
        if (!name || !category) {
          results.push({
            name: action.name,
            ok: false,
            summary: 'Skipped adding product: name and category are required.',
          });
          break;
        }

        const tiers = parseTiers(args.tiers);
        const price = tiers.length > 0 ? tiers[0].price : toFiniteNumber(args.price);
        const mrp = tiers.length > 0 ? tiers[0].mrp : toFiniteNumber(args.mrp);

        const newProd: Product = {
          id: `sj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          row: nextProducts.length + 1,
          name,
          category,
          description: typeof args.description === 'string' ? args.description.trim() : '',
          sku: typeof args.sku === 'string' ? args.sku.trim() : '',
          price,
          mrp,
          tiers,
          imagePath: '',
          image: null,
        };

        nextProducts.push(newProd);
        ensureCustomCategory(category);
        mutated = true;

        const priceLabel =
          tiers.length > 0
            ? `${tiers.length} pack ${tiers.length === 1 ? 'tier' : 'tiers'}`
            : price !== null
            ? `${nextSettings.currency}${price}`
            : 'no price set';

        results.push({
          name: action.name,
          ok: true,
          summary: `Added "${name}" to ${category} (${priceLabel})`,
        });
        break;
      }

      case 'edit_product': {
        const idx = findMatchingProductIndex(
          nextProducts,
          args.productId,
          args.productNameMatch,
        );
        if (idx < 0) {
          results.push({
            name: action.name,
            ok: false,
            summary: `Could not find product "${String(args.productNameMatch ?? args.productId ?? '')}".`,
          });
          break;
        }

        const existing = nextProducts[idx];
        const updated: Product = {
          ...existing,
          tiers: existing.tiers.map((t) => ({ ...t })),
        };
        const changes: string[] = [];

        if (typeof args.name === 'string' && args.name.trim()) {
          updated.name = args.name.trim();
          changes.push(`name → "${updated.name}"`);
        }
        if (typeof args.category === 'string' && args.category.trim()) {
          updated.category = args.category.trim();
          ensureCustomCategory(updated.category);
          changes.push(`category → ${updated.category}`);
        }
        if (typeof args.description === 'string') {
          updated.description = args.description.trim();
          changes.push('description updated');
        }
        if (typeof args.sku === 'string') {
          updated.sku = args.sku.trim();
          changes.push(`SKU → ${updated.sku}`);
        }
        if (Array.isArray(args.tiers)) {
          updated.tiers = parseTiers(args.tiers);
          if (updated.tiers.length > 0) {
            updated.price = updated.tiers[0].price;
            updated.mrp = updated.tiers[0].mrp;
          }
          changes.push(
            updated.tiers.length > 0
              ? `updated ${updated.tiers.length} pack tiers`
              : 'cleared pack tiers',
          );
        }
        const nextPrice = toFiniteNumber(args.price);
        if (nextPrice !== null) {
          updated.price = nextPrice;
          if (updated.tiers.length > 0 && !Array.isArray(args.tiers)) {
            updated.tiers[0] = { ...updated.tiers[0], price: nextPrice };
          }
          changes.push(`price → ${nextSettings.currency}${nextPrice}`);
        }
        const nextMrp = toFiniteNumber(args.mrp);
        if (nextMrp !== null) {
          updated.mrp = nextMrp;
          if (updated.tiers.length > 0 && !Array.isArray(args.tiers)) {
            updated.tiers[0] = { ...updated.tiers[0], mrp: nextMrp };
          }
          changes.push(`MRP → ${nextSettings.currency}${nextMrp}`);
        }

        nextProducts[idx] = updated;
        mutated = true;

        results.push({
          name: action.name,
          ok: true,
          summary: `Edited "${existing.name}"${changes.length ? ` (${changes.join(', ')})` : ''}`,
        });
        break;
      }

      case 'delete_products': {
        const idsToDelete = new Set<string>();
        if (Array.isArray(args.productIds)) {
          for (const id of args.productIds) {
            if (typeof id === 'string' && id.trim()) idsToDelete.add(id.trim());
          }
        }
        const nameMatches = Array.isArray(args.productNameMatches)
          ? args.productNameMatches
              .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
              .map((s) => s.trim().toLowerCase())
          : [];
        const categoryFilter =
          typeof args.category === 'string' && args.category.trim()
            ? normCategory(args.category)
            : null;
        const missingPhotoOnly = args.missingPhotoOnly === true;

        if (
          idsToDelete.size === 0 &&
          nameMatches.length === 0 &&
          !categoryFilter &&
          !missingPhotoOnly
        ) {
          results.push({
            name: action.name,
            ok: false,
            summary: 'No matching delete filter was provided.',
          });
          break;
        }

        const removed: Product[] = [];
        nextProducts = nextProducts.filter((p) => {
          let match = false;
          if (idsToDelete.has(p.id)) match = true;
          if (
            !match &&
            nameMatches.some(
              (q) => p.name.toLowerCase() === q || p.name.toLowerCase().includes(q),
            )
          ) {
            match = true;
          }
          if (!match && categoryFilter && normCategory(p.category) === categoryFilter) {
            match = true;
          }
          if (!match && missingPhotoOnly && !p.image) {
            match = true;
          }

          if (match) {
            removed.push(p);
            return false;
          }
          return true;
        });

        if (removed.length === 0) {
          results.push({
            name: action.name,
            ok: false,
            summary: 'No matching products were found to delete.',
          });
        } else {
          mutated = true;
          const previewNames = removed
            .slice(0, 3)
            .map((p) => p.name)
            .join(', ');
          const extra = removed.length > 3 ? ` +${removed.length - 3} more` : '';
          results.push({
            name: action.name,
            ok: true,
            summary: `Deleted ${removed.length} ${removed.length === 1 ? 'product' : 'products'} (${previewNames}${extra})`,
          });
        }
        break;
      }

      case 'bulk_update_prices': {
        const scope =
          args.scope === 'category' || args.scope === 'brand' || args.scope === 'all'
            ? args.scope
            : 'all';
        const categoryKey =
          typeof args.category === 'string' && args.category.trim()
            ? normCategory(args.category)
            : null;
        const brandTarget: BrandId | null =
          args.brand === 'spdf' || args.brand === 'nutristaples' ? args.brand : null;
        const targetField =
          args.targetField === 'mrp' || args.targetField === 'both'
            ? args.targetField
            : 'price';
        const percentChange = toFiniteNumber(args.percentChange);
        const flatChange = toFiniteNumber(args.flatChange);
        const setMrpMarkupPercent = toFiniteNumber(args.setMrpMarkupPercent);

        if (percentChange === null && flatChange === null && setMrpMarkupPercent === null) {
          results.push({
            name: action.name,
            ok: false,
            summary: 'No price change amount or percentage was specified.',
          });
          break;
        }

        let updatedCount = 0;
        nextProducts = nextProducts.map((p) => {
          const inScope =
            scope === 'all' ||
            (scope === 'category' && categoryKey && normCategory(p.category) === categoryKey) ||
            (scope === 'brand' &&
              brandTarget &&
              getCategoryBrand(
                p.category,
                nextSettings.brandCategoryOverrides,
                nextSettings.comboCategoryOverrides,
              ) === brandTarget);

          if (!inScope) return p;
          updatedCount += 1;

          const updatePair = (priceVal: number | null, mrpVal: number | null) => {
            let newPrice = priceVal;
            let newMrp = mrpVal;
            if (targetField === 'price' || targetField === 'both') {
              newPrice = adjustNum(newPrice, percentChange, flatChange);
            }
            if (targetField === 'mrp' || targetField === 'both') {
              newMrp = adjustNum(newMrp, percentChange, flatChange);
            }
            if (setMrpMarkupPercent !== null && newPrice !== null) {
              newMrp = roundPrice(newPrice * (1 + setMrpMarkupPercent / 100));
            }
            return { price: newPrice, mrp: newMrp };
          };

          if (p.tiers.length > 0) {
            const nextTiers = p.tiers.map((t) => {
              const pair = updatePair(t.price, t.mrp);
              return { ...t, price: pair.price, mrp: pair.mrp };
            });
            return {
              ...p,
              tiers: nextTiers,
              price: nextTiers[0]?.price ?? p.price,
              mrp: nextTiers[0]?.mrp ?? p.mrp,
            };
          } else {
            const pair = updatePair(p.price, p.mrp);
            return { ...p, price: pair.price, mrp: pair.mrp };
          }
        });

        if (updatedCount === 0) {
          results.push({
            name: action.name,
            ok: false,
            summary: 'No products matched that price update scope.',
          });
        } else {
          mutated = true;
          const descParts: string[] = [];
          if (percentChange !== null) {
            descParts.push(`${percentChange > 0 ? '+' : ''}${percentChange}% ${targetField}`);
          }
          if (flatChange !== null) {
            descParts.push(
              `${flatChange > 0 ? '+' : ''}${nextSettings.currency}${flatChange} ${targetField}`,
            );
          }
          if (setMrpMarkupPercent !== null) {
            descParts.push(`MRP set +${setMrpMarkupPercent}% over price`);
          }
          results.push({
            name: action.name,
            ok: true,
            summary: `Updated pricing on ${updatedCount} ${updatedCount === 1 ? 'product' : 'products'} (${descParts.join(', ')})`,
          });
        }
        break;
      }

      case 'create_category': {
        const name = typeof args.name === 'string' ? args.name.trim() : '';
        if (!name) {
          results.push({
            name: action.name,
            ok: false,
            summary: 'Category name is required.',
          });
          break;
        }
        ensureCustomCategory(name);
        const key = normCategory(name);
        if (args.brand === 'spdf' || args.brand === 'nutristaples') {
          nextSettings.brandCategoryOverrides[key] = args.brand;
        }
        if (typeof args.isCombo === 'boolean') {
          nextSettings.comboCategoryOverrides[key] = args.isCombo;
        }
        mutated = true;
        results.push({
          name: action.name,
          ok: true,
          summary: `Created category "${name}"`,
        });
        break;
      }

      case 'assign_category_brand': {
        const category = typeof args.category === 'string' ? args.category.trim() : '';
        const brand =
          args.brand === 'spdf' || args.brand === 'nutristaples' ? args.brand : null;
        if (!category || !brand) {
          results.push({
            name: action.name,
            ok: false,
            summary: 'Category and valid brand (spdf or nutristaples) are required.',
          });
          break;
        }
        nextSettings.brandCategoryOverrides[normCategory(category)] = brand;
        mutated = true;
        const brandLabel =
          brand === 'spdf' ? 'Sri Pandurangan Divine Fresh' : 'NutriStaples™';
        results.push({
          name: action.name,
          ok: true,
          summary: `Assigned "${category}" to ${brandLabel}`,
        });
        break;
      }

      case 'set_combo_layout': {
        const parts: string[] = [];
        if (typeof args.category === 'string' && args.category.trim() && typeof args.enabled === 'boolean') {
          const cat = args.category.trim();
          nextSettings.comboCategoryOverrides[normCategory(cat)] = args.enabled;
          parts.push(
            `${args.enabled ? 'Enabled' : 'Disabled'} 2-column combo cards for "${cat}"`,
          );
        }
        if (typeof args.spotlightOddCombo === 'boolean') {
          nextSettings.spotlightOddCombo = args.spotlightOddCombo;
          parts.push(
            `${args.spotlightOddCombo ? 'Enabled' : 'Disabled'} full-width spotlight for odd final combo`,
          );
        }
        if (parts.length > 0) {
          mutated = true;
          results.push({ name: action.name, ok: true, summary: parts.join(' · ') });
        }
        break;
      }

      case 'update_settings': {
        const changes: string[] = [];
        if (typeof args.catalogTheme === 'string') {
          const normalizedTheme =
            args.catalogTheme.toLowerCase() === 'forest'
              ? 'emerald'
              : args.catalogTheme.toLowerCase();
          if (VALID_THEMES.includes(normalizedTheme as CatalogThemeId)) {
            nextSettings.catalogTheme = normalizedTheme as CatalogThemeId;
            changes.push(`theme → ${normalizedTheme}`);
          }
        }
        if (typeof args.spdfBrandName === 'string' && args.spdfBrandName.trim()) {
          nextSettings.spdfBrandName = args.spdfBrandName.trim();
          changes.push('updated Divine Fresh name');
        }
        if (typeof args.spdfTagline === 'string') {
          nextSettings.spdfTagline = args.spdfTagline.trim();
          changes.push('updated Divine Fresh tagline');
        }
        if (typeof args.brandParent === 'string') {
          nextSettings.brandParent = args.brandParent.trim();
          changes.push('updated parent attribution');
        }
        if (typeof args.brandTagline === 'string') {
          nextSettings.brandTagline = args.brandTagline.trim();
          changes.push('updated NutriStaples tagline');
        }
        if (typeof args.footerLeft === 'string') {
          nextSettings.footerLeft = args.footerLeft.trim();
          changes.push('updated footer text');
        }
        if (typeof args.footerRight === 'string') {
          nextSettings.footerRight = args.footerRight.trim();
          changes.push('updated right footer');
        }
        if (typeof args.offerBadgeText === 'string' && args.offerBadgeText.trim()) {
          nextSettings.offerBadgeText = args.offerBadgeText.trim();
          changes.push(`offer badge → "${nextSettings.offerBadgeText}"`);
        }
        if (typeof args.currency === 'string' && args.currency.trim()) {
          nextSettings.currency = args.currency.trim().slice(0, 4);
          changes.push(`currency → ${nextSettings.currency}`);
        }
        if (typeof args.showCategoryOnCard === 'boolean') {
          nextSettings.showCategoryOnCard = args.showCategoryOnCard;
          changes.push(`${args.showCategoryOnCard ? 'show' : 'hide'} card categories`);
        }
        if (typeof args.showOfferBadge === 'boolean') {
          nextSettings.showOfferBadge = args.showOfferBadge;
          changes.push(`${args.showOfferBadge ? 'show' : 'hide'} offer badges`);
        }
        if (typeof args.includeCategoryCovers === 'boolean') {
          nextSettings.includeCategoryCovers = args.includeCategoryCovers;
          changes.push(`${args.includeCategoryCovers ? 'enabled' : 'disabled'} category cover pages`);
        }
        if (
          typeof args.exportScope === 'string' &&
          VALID_SCOPES.includes(args.exportScope as CatalogSettings['exportScope'])
        ) {
          nextSettings.exportScope = args.exportScope as CatalogSettings['exportScope'];
          changes.push(`export scope → ${args.exportScope}`);
        }

        if (changes.length > 0) {
          mutated = true;
          results.push({
            name: action.name,
            ok: true,
            summary: `Updated settings (${changes.join(', ')})`,
          });
        }
        break;
      }

      case 'navigate_app': {
        const navParts: string[] = [];
        if (
          typeof args.view === 'string' &&
          VALID_VIEWS.includes(args.view as WorkspaceView)
        ) {
          sideEffects.navigateView = args.view as WorkspaceView;
          navParts.push(`opened ${args.view}`);
        }
        if (args.brand === 'all' || args.brand === 'spdf' || args.brand === 'nutristaples') {
          sideEffects.navigateBrand = args.brand;
          navParts.push(
            `brand → ${
              args.brand === 'spdf'
                ? 'Sri Pandurangan Divine Fresh'
                : args.brand === 'nutristaples'
                ? 'NutriStaples™'
                : 'All Brands'
            }`,
          );
        }
        if (typeof args.category === 'string' && args.category.trim()) {
          sideEffects.navigateCategory = args.category.trim();
          navParts.push(
            args.category === '__ALL__' ? 'showing all categories' : `category → ${args.category}`,
          );
        }
        const pageNum = toFiniteNumber(args.pageNumber);
        if (pageNum !== null && pageNum >= 1) {
          sideEffects.navigatePageIndex = Math.floor(pageNum) - 1;
          navParts.push(`jumped to page ${Math.floor(pageNum)}`);
        }
        if (navParts.length > 0) {
          results.push({
            name: action.name,
            ok: true,
            summary: `Navigated (${navParts.join(', ')})`,
          });
        }
        break;
      }

      case 'load_sample_catalog': {
        if (args.confirm !== false) {
          sideEffects.loadSample = true;
          results.push({
            name: action.name,
            ok: true,
            summary: 'Loaded sample catalog across both brands',
          });
        }
        break;
      }

      case 'trigger_export': {
        if (
          typeof args.scope === 'string' &&
          VALID_SCOPES.includes(args.scope as CatalogSettings['exportScope'])
        ) {
          nextSettings.exportScope = args.scope as CatalogSettings['exportScope'];
          mutated = true;
        }
        if (args.format === 'pdf' || args.format === 'excel') {
          sideEffects.exportFormat = args.format;
          results.push({
            name: action.name,
            ok: true,
            summary:
              args.format === 'pdf'
                ? 'Opened A4 PDF print dialog'
                : 'Exported catalog to Excel (.xlsx)',
          });
        }
        break;
      }

      default:
        results.push({
          name: action.name,
          ok: false,
          summary: `Unsupported action: ${action.name}`,
        });
    }
  }

  return {
    nextProducts,
    nextCustomCategories,
    nextSettings,
    results,
    sideEffects,
    mutated,
  };
}
