export interface ShyamJrChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  actionResults?: ShyamJrActionResult[];
  canUndo?: boolean;
  undone?: boolean;
  isError?: boolean;
  retryPrompt?: string;
}

export interface ShyamJrActionCall {
  name: string;
  args: Record<string, unknown>;
}

export interface ShyamJrActionResult {
  name: string;
  ok: boolean;
  summary: string;
}

export interface ShyamJrProductSummary {
  id: string;
  name: string;
  category: string;
  brand: 'spdf' | 'nutristaples';
  price: number | null;
  mrp: number | null;
  tiers: Array<{ qty: string; price: number | null; mrp: number | null }>;
  description: string;
  sku: string;
  hasImage: boolean;
}

export interface ShyamJrCatalogContext {
  activeView: string;
  activeBrand: string;
  activeCategory: string;
  totalProducts: number;
  categories: Array<{
    name: string;
    brand: 'spdf' | 'nutristaples';
    isCombo: boolean;
    count: number;
  }>;
  settings: {
    brandName: string;
    brandParent: string;
    spdfBrandName: string;
    spdfTagline: string;
    footerLeft: string;
    footerRight: string;
    currency: string;
    catalogTheme: string;
    showCategoryOnCard: boolean;
    showOfferBadge: boolean;
    offerBadgeText: string;
    includeCategoryCovers: boolean;
    spotlightOddCombo: boolean;
    exportScope: string;
  };
  products: ShyamJrProductSummary[];
}

export interface ShyamJrApiResponse {
  reply: string;
  actions: ShyamJrActionCall[];
  error?: string;
}
