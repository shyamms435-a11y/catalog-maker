import React from 'react';
import {
  BookOpen,
  Building2,
  Camera,
  Check,
  Download,
  FileCheck2,
  Package,
  Palette,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  BrandId,
  CATALOG_THEMES,
  CatalogSettings,
  DEFAULT_CATALOG_SETTINGS,
  OFFICIAL_LOGO_PATH,
} from '../types/catalog';
import { getCategoryBrand, isComboCategory, normCategory } from '../utils/pagination';

interface PrintSetupViewProps {
  settings: CatalogSettings;
  activeCategory: string;
  categories: string[];
  totalCatalogPages: number;
  spdfPagesCount: number;
  nutristaplesPagesCount: number;
  activeScopePages: number;
  productCount: number;
  onUpdateSettings: (patch: Partial<CatalogSettings>) => void;
  onResetSettings: () => void;
  onExportPdf: () => void;
  onExportExcel: () => void;
}

export const PrintSetupView: React.FC<PrintSetupViewProps> = ({
  settings,
  activeCategory,
  categories,
  totalCatalogPages,
  spdfPagesCount,
  nutristaplesPagesCount,
  activeScopePages,
  productCount,
  onUpdateSettings,
  onResetSettings,
  onExportPdf,
  onExportExcel,
}) => {
  const effectivePages =
    settings.exportScope === 'spdf'
      ? spdfPagesCount
      : settings.exportScope === 'nutristaples'
      ? nutristaplesPagesCount
      : settings.exportScope === 'active'
      ? activeScopePages
      : totalCatalogPages;

  const handleUploadSpdfLogo = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSettings({ spdfLogoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-[1140px] mx-auto px-4 lg:px-6 py-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-slate-900">
            Print & Brand Setup
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Configure both company brands, category assignments, combo layout, color palette, and PDF export scope.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onResetSettings}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[13px] font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={onExportPdf}
            disabled={productCount === 0 || effectivePages === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[13px] font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save A4 PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Two-Brand Assignment by Category */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              <h2 className="text-[14px] font-bold text-slate-900">
                Company Brand Assignment (Mother Brand vs. Sub-Brand)
              </h2>
            </div>
            <p className="text-[12.5px] text-slate-500 -mt-2">
              Fresh produce (Sprouts, Fresh Greens, Cut Vegetables) prints under{' '}
              <strong className="text-slate-700">Sri Pandurangan Divine Fresh</strong>. Dry staples, oils, ghee, and all combos print under{' '}
              <strong className="text-slate-700">NutriStaples™</strong>. Click to reassign any category:
            </p>

            {categories.length > 0 && (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {categories.map((cat) => {
                  const brand = getCategoryBrand(
                    cat,
                    settings.brandCategoryOverrides,
                    settings.comboCategoryOverrides,
                  );
                  const setBrand = (nextBrand: BrandId) => {
                    onUpdateSettings({
                      brandCategoryOverrides: {
                        ...settings.brandCategoryOverrides,
                        [normCategory(cat)]: nextBrand,
                      },
                    });
                  };

                  return (
                    <div
                      key={cat}
                      className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 bg-white hover:bg-slate-50/70"
                    >
                      <span className="text-[12.5px] font-semibold text-slate-800">{cat}</span>
                      <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100 shrink-0">
                        <button
                          type="button"
                          onClick={() => setBrand('spdf')}
                          className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold cursor-pointer transition-colors ${
                            brand === 'spdf'
                              ? 'bg-emerald-700 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Divine Fresh
                        </button>
                        <button
                          type="button"
                          onClick={() => setBrand('nutristaples')}
                          className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold cursor-pointer transition-colors ${
                            brand === 'nutristaples'
                              ? 'bg-blue-700 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          NutriStaples™
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Brand Headers & Logos */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            {/* Mother Brand: Sri Pandurangan Divine Fresh */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-200/80">
                <div>
                  <h2 className="text-[14px] font-bold text-slate-900">
                    Mother Company · Sri Pandurangan Divine Fresh
                  </h2>
                  <p className="text-[12px] text-slate-500 mt-0.5">
                    Header shown on all Fresh Produce pages (Sprouts, Greens, Cut Vegetables).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {settings.spdfLogoDataUrl && (
                    <>
                      <img
                        src={settings.spdfLogoDataUrl}
                        alt="Sri Pandurangan Divine Fresh Logo"
                        className="h-8 w-auto object-contain rounded border border-slate-200 p-0.5 bg-white"
                      />
                      <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100">
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ spdfLogoStyle: 'full' })}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                            settings.spdfLogoStyle !== 'emblem'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Full Logo
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ spdfLogoStyle: 'emblem' })}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                            settings.spdfLogoStyle === 'emblem'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Icon + Name
                        </button>
                      </div>
                    </>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-semibold text-blue-700 cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    <span>{settings.spdfLogoDataUrl ? 'Change Logo' : 'Upload Logo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadSpdfLogo(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {settings.spdfLogoDataUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ spdfLogoDataUrl: null })}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Revert to typographic wordmark"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                    Mother Company Name
                  </label>
                  <input
                    type="text"
                    value={settings.spdfBrandName}
                    onChange={(e) => onUpdateSettings({ spdfBrandName: e.target.value })}
                    placeholder={DEFAULT_CATALOG_SETTINGS.spdfBrandName}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                    Fresh Produce Tagline
                  </label>
                  <input
                    type="text"
                    value={settings.spdfTagline}
                    onChange={(e) => onUpdateSettings({ spdfTagline: e.target.value })}
                    placeholder={DEFAULT_CATALOG_SETTINGS.spdfTagline}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            </div>

            {/* Sub Brand: NutriStaples */}
            <div className="pt-4 border-t border-slate-200/80">
              <div className="flex items-center justify-between pb-3 mb-3">
                <div>
                  <h2 className="text-[14px] font-bold text-slate-900">
                    Sub-Brand · NutriStaples™
                  </h2>
                  <p className="text-[12px] text-slate-500 mt-0.5">
                    Header shown on Dry Staples, Oils, Ghee & Combo pages.
                  </p>
                </div>
                <img
                  src={OFFICIAL_LOGO_PATH}
                  alt="NutriStaples"
                  className="h-8 w-auto object-contain shrink-0"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                    Parent Attribution Line
                  </label>
                  <input
                    type="text"
                    value={settings.brandParent}
                    onChange={(e) => onUpdateSettings({ brandParent: e.target.value })}
                    placeholder={DEFAULT_CATALOG_SETTINGS.brandParent}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                    Extra Header Line (optional)
                  </label>
                  <input
                    type="text"
                    value={settings.brandTagline}
                    onChange={(e) => onUpdateSettings({ brandTagline: e.target.value })}
                    placeholder="Optional (logo already has Quality · Value · Trust)"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                    Footer Left Message
                  </label>
                  <input
                    type="text"
                    value={settings.footerLeft}
                    onChange={(e) => onUpdateSettings({ footerLeft: e.target.value })}
                    placeholder={DEFAULT_CATALOG_SETTINGS.footerLeft}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                      Currency
                    </label>
                    <input
                      type="text"
                      value={settings.currency}
                      maxLength={4}
                      onChange={(e) => onUpdateSettings({ currency: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono text-[13px] text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                      Offer Label
                    </label>
                    <input
                      type="text"
                      value={settings.offerBadgeText}
                      onChange={(e) => onUpdateSettings({ offerBadgeText: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Catalog Print Color Palette */}
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-1">
              <Palette className="w-4 h-4 text-blue-600" />
              <h2 className="text-[14px] font-bold text-slate-900">
                Catalog Print Color Theme
              </h2>
            </div>
            <p className="text-[12.5px] text-slate-500 mb-4">
              Choose the color palette applied to product cards, page headers, and section covers in both preview and exported A4 PDFs.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CATALOG_THEMES.map((theme) => {
                const active = settings.catalogTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onUpdateSettings({ catalogTheme: theme.id })}
                    className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex items-center -space-x-1 shrink-0">
                        <span
                          className="w-6 h-6 rounded-full border-2 border-white shadow-xs"
                          style={{ backgroundColor: theme.primary }}
                        />
                        <span
                          className="w-6 h-6 rounded-full border-2 border-white shadow-xs"
                          style={{ backgroundColor: theme.panel }}
                        />
                        <span
                          className="w-6 h-6 rounded-full border-2 border-white shadow-xs"
                          style={{ backgroundColor: theme.badge }}
                        />
                      </div>
                      <span className="text-[13px] font-semibold text-slate-900 truncate">
                        {theme.name}
                      </span>
                    </div>
                    {active && (
                      <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Combo Products Pattern Controls */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-600" />
              <h2 className="text-[14px] font-bold text-slate-900">
                Combo Products Card Pattern (2-Column Featured)
              </h2>
            </div>
            <p className="text-[12.5px] text-slate-500 -mt-2">
              Categories with &ldquo;Combo&rdquo;, &ldquo;Bundle&rdquo;, or &ldquo;Kit&rdquo; automatically switch to wider 2-column featured cards showing included items and savings vs. buying separately:
            </p>

            {categories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const active = isComboCategory(cat, settings.comboCategoryOverrides);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        const key = normCategory(cat);
                        onUpdateSettings({
                          comboCategoryOverrides: {
                            ...settings.comboCategoryOverrides,
                            [key]: !active,
                          },
                        });
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[12px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {active && <Check className="w-3 h-3 stroke-[3]" />}
                      <span>{cat}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="border-t border-slate-100 pt-3.5 space-y-3">
              <label className="flex items-start justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-[13px] font-semibold text-slate-900">
                    Spotlight odd final combo card (e.g. 5th or 7th combo)
                  </div>
                  <div className="text-[12px] text-slate-500">
                    Expands the last single combo card in an odd-numbered combo list across both columns.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.spotlightOddCombo}
                  onChange={(e) => onUpdateSettings({ spotlightOddCombo: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded accent-blue-600 cursor-pointer shrink-0"
                />
              </label>

              <label className="flex items-start justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-[13px] font-semibold text-slate-900">
                    Include editorial category cover pages
                  </div>
                  <div className="text-[12px] text-slate-500">
                    Inserts a full-page section divider before each category begins.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.includeCategoryCovers}
                  onChange={(e) => onUpdateSettings({ includeCategoryCovers: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded accent-blue-600 cursor-pointer shrink-0"
                />
              </label>

              <label className="flex items-start justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-[13px] font-semibold text-slate-900">
                    Show uppercase category label on cards
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showCategoryOnCard}
                  onChange={(e) => onUpdateSettings({ showCategoryOnCard: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded accent-blue-600 cursor-pointer shrink-0"
                />
              </label>

              <label className="flex items-start justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-[13px] font-semibold text-slate-900">
                    Display offer / savings badges when MRP exceeds selling price
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showOfferBadge}
                  onChange={(e) => onUpdateSettings({ showOfferBadge: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded accent-blue-600 cursor-pointer shrink-0"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Right Column: Export Scope & Print Checklist */}
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-[14px] font-bold text-slate-900 mb-3">
              PDF Export Scope
            </h2>

            <div className="space-y-2.5">
              <label
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                  settings.exportScope === 'all'
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="exportScope"
                  checked={settings.exportScope === 'all'}
                  onChange={() => onUpdateSettings({ exportScope: 'all' })}
                  className="mt-0.5 accent-blue-600"
                />
                <div>
                  <div className="text-[13px] font-semibold text-slate-900">
                    Complete Catalog (Both Brands)
                  </div>
                  <div className="text-[12px] text-slate-500 tabular-nums">
                    {totalCatalogPages} A4 {totalCatalogPages === 1 ? 'page' : 'pages'} · Fresh Produce + NutriStaples™
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                  settings.exportScope === 'spdf'
                    ? 'border-emerald-600 bg-emerald-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="exportScope"
                  checked={settings.exportScope === 'spdf'}
                  onChange={() => onUpdateSettings({ exportScope: 'spdf' })}
                  className="mt-0.5 accent-emerald-700"
                />
                <div>
                  <div className="text-[13px] font-semibold text-slate-900">
                    Sri Pandurangan Divine Fresh Only
                  </div>
                  <div className="text-[12px] text-slate-500 tabular-nums">
                    Fresh Produce · {spdfPagesCount} A4 {spdfPagesCount === 1 ? 'page' : 'pages'}
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                  settings.exportScope === 'nutristaples'
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="exportScope"
                  checked={settings.exportScope === 'nutristaples'}
                  onChange={() => onUpdateSettings({ exportScope: 'nutristaples' })}
                  className="mt-0.5 accent-blue-600"
                />
                <div>
                  <div className="text-[13px] font-semibold text-slate-900">
                    NutriStaples™ Only
                  </div>
                  <div className="text-[12px] text-slate-500 tabular-nums">
                    Dry Staples, Oils, Ghee & Combos · {nutristaplesPagesCount} A4{' '}
                    {nutristaplesPagesCount === 1 ? 'page' : 'pages'}
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                  settings.exportScope === 'active'
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="exportScope"
                  checked={settings.exportScope === 'active'}
                  onChange={() => onUpdateSettings({ exportScope: 'active' })}
                  className="mt-0.5 accent-blue-600"
                />
                <div>
                  <div className="text-[13px] font-semibold text-slate-900">
                    Current Preview Selection Only
                  </div>
                  <div className="text-[12px] text-slate-500 tabular-nums">
                    {activeCategory === '__ALL__' ? 'Current brand view' : activeCategory} ·{' '}
                    {activeScopePages} A4 {activeScopePages === 1 ? 'page' : 'pages'}
                  </div>
                </div>
              </label>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200/80 space-y-2.5">
              <button
                type="button"
                onClick={onExportPdf}
                disabled={productCount === 0 || effectivePages === 0}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[13.5px] font-semibold transition-colors cursor-pointer tabular-nums"
              >
                <Printer className="w-4 h-4" />
                <span>
                  Print / Save PDF ({effectivePages} {effectivePages === 1 ? 'Page' : 'Pages'})
                </span>
              </button>

              <button
                type="button"
                onClick={onExportExcel}
                disabled={productCount === 0}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-800 text-[13px] font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4 text-slate-500" />
                <span>Export Catalog Back to Excel (.xlsx)</span>
              </button>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="w-4 h-4 text-blue-600" />
              <h2 className="text-[14px] font-bold text-slate-900">
                Best Print Dialog Settings
              </h2>
            </div>
            <ul className="space-y-2 text-[12.5px] text-slate-600">
              <li className="flex items-start gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">Destination:</strong> Save as PDF
                </span>
              </li>
              <li className="flex items-start gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">Paper Size & Layout:</strong> A4 Portrait (210 × 297 mm)
                </span>
              </li>
              <li className="flex items-start gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">Margins:</strong> None (exact built-in A4 padding)
                </span>
              </li>
              <li className="flex items-start gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">Options:</strong> Enable <em>Background graphics</em> to preserve colored panels & badges
                </span>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
