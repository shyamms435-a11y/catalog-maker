export interface PriceTier {
  qty: string;
  price: number | null;
  mrp: number | null;
}

export interface Product {
  id: string;
  row: number;
  category: string;
  name: string;
  description?: string;
  sku?: string;
  price: number | null;
  mrp: number | null;
  tiers: PriceTier[];
  imagePath: string;
  image: string | null;
  imageSource?: 'embedded' | 'folder' | 'manual' | 'sample';
  imageSourceName?: string;
}

export interface ColumnMapping {
  headerRow: number;
  catCol: string;
  nameCol: string;
  descCol: string;
  skuCol: string;
  priceCol: string;
  mrpCol: string;
  imgCol: string;
  qtyCol1: string;
  tierPriceCol1: string;
  tierMrpCol1: string;
  qtyCol2: string;
  tierPriceCol2: string;
  tierMrpCol2: string;
  qtyCol3: string;
  tierPriceCol3: string;
  tierMrpCol3: string;
}

export interface DetectedColumn {
  letter: string;
  index: number;
  header: string;
  sampleValue: string;
}

export interface WorkbookInfo {
  fileName: string;
  sheetNames: string[];
  activeSheetIndex: number;
  rowCount: number;
  embeddedImageCount: number;
  detectedColumns: DetectedColumn[];
  autoDetectedMapping: boolean;
}

export type CatalogThemeId = 'slate' | 'emerald' | 'espresso' | 'plum';

export interface CatalogThemePreset {
  id: CatalogThemeId;
  name: string;
  primary: string;
  panel: string;
  badge: string;
}

export const CATALOG_THEMES: CatalogThemePreset[] = [
  {
    id: 'slate',
    name: 'Executive Navy',
    primary: '#16324f',
    panel: '#eef3f8',
    badge: '#c2410c',
  },
  {
    id: 'emerald',
    name: 'Classic Forest',
    primary: '#174c3b',
    panel: '#eaf2ec',
    badge: '#c94739',
  },
  {
    id: 'espresso',
    name: 'Warm Espresso',
    primary: '#3f271e',
    panel: '#f5efe9',
    badge: '#b9382c',
  },
  {
    id: 'plum',
    name: 'Royal Plum',
    primary: '#3c1e4a',
    panel: '#f3eef7',
    badge: '#be123c',
  },
];

export type BrandId = 'spdf' | 'nutristaples';
export type BrandFilter = 'all' | BrandId;

export interface CatalogSettings {
  brandName: string;
  brandTagline: string;
  brandParent: string;
  spdfBrandName: string;
  spdfTagline: string;
  spdfLogoDataUrl: string | null;
  spdfLogoStyle: 'full' | 'emblem';
  footerLeft: string;
  footerRight: string;
  website: string;
  currency: string;
  catalogTheme: CatalogThemeId;
  showCategoryOnCard: boolean;
  showOfferBadge: boolean;
  offerBadgeText: string;
  includeCategoryCovers: boolean;
  exportScope: 'all' | 'spdf' | 'nutristaples' | 'active';
  /** Category names explicitly toggled on/off for Combo layout (keyed by lowercased name -> boolean) */
  comboCategoryOverrides: Record<string, boolean>;
  /** Category names explicitly assigned to a brand (keyed by lowercased name -> BrandId) */
  brandCategoryOverrides: Record<string, BrandId>;
  /** Expand the final odd combo card (e.g. 5th or 7th combo) into a full-width spotlight card */
  spotlightOddCombo: boolean;
}

export type WorkspaceView = 'preview' | 'products' | 'import' | 'print';

export interface CatalogPageSection {
  category: string;
  brand: BrandId;
  layout: 'standard' | 'combo';
  isContinuation: boolean;
  isLastSliceOfCategory: boolean;
  totalInCategory: number;
  products: Product[];
}

export interface CatalogPageItem {
  type: 'cover' | 'grid';
  brand: BrandId;
  categoryLabel: string;
  products: Product[];
  sections: CatalogPageSection[];
  productCountInCategory?: number;
  pageNumber: number;
  totalPages: number;
}

export interface ToastNotice {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'error';
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const OFFICIAL_LOGO_PATH = '/assets/nutristaples-logo.png';

export const DEFAULT_CATALOG_CATEGORIES: string[] = [
  'Fresh Sprouts',
  'Fresh Greens',
  'Fresh Cuts',
  'Cut Vegetables',
  'Pulses & Lentils',
  'Millets & Grains',
  'Traditional Rice & Grains',
  'Dry Fruits & Nuts',
  'Super Seeds',
  'Spices',
  'Gramiyyaa Cold Pressed Oil',
  'Divyams Cold Pressed Oil',
  'Rasi Gold Ghee',
  'Sprouts Meal Combos',
];

export const DEFAULT_COLUMN_MAPPING: ColumnMapping = {
  headerRow: 1,
  catCol: 'A',
  nameCol: 'B',
  descCol: 'C',
  skuCol: 'D',
  priceCol: 'F',
  mrpCol: 'E',
  imgCol: 'N',
  qtyCol1: 'E',
  tierPriceCol1: 'F',
  tierMrpCol1: 'G',
  qtyCol2: 'H',
  tierPriceCol2: 'I',
  tierMrpCol2: 'J',
  qtyCol3: 'K',
  tierPriceCol3: 'L',
  tierMrpCol3: 'M',
};

export const DEFAULT_CATALOG_SETTINGS: CatalogSettings = {
  brandName: 'NutriStaples™',
  brandTagline: '',
  brandParent: 'A brand from Sri Pandurangan Divine Fresh',
  spdfBrandName: 'Sri Pandurangan Divine Fresh',
  spdfTagline: 'FRESH PRODUCE · SPROUTS · GREENS · CUT VEGETABLES',
  spdfLogoDataUrl: null,
  spdfLogoStyle: 'full',
  footerLeft: 'Healthy Choices, Happy Tomorrows.',
  footerRight: 'NutriStaples™',
  website: 'www.nutristaples.com',
  currency: '₹',
  catalogTheme: 'slate',
  showCategoryOnCard: true,
  showOfferBadge: true,
  offerBadgeText: 'SPECIAL PRICE',
  includeCategoryCovers: false,
  exportScope: 'all',
  comboCategoryOverrides: {},
  brandCategoryOverrides: {},
  spotlightOddCombo: true,
};
