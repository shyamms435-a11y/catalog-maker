import React from 'react';
import { Camera, ImageOff, Pencil, Trash2, Upload } from 'lucide-react';
import {
  CatalogPageItem,
  CatalogSettings,
  OFFICIAL_LOGO_PATH,
  Product,
} from '../types/catalog';
import { computeSavingsPercent, formatMoney } from '../utils/pagination';

interface CatalogPageProps {
  page: CatalogPageItem;
  settings: CatalogSettings;
  interactive?: boolean;
  onUploadPhoto?: (productId: string, file: File) => void;
  onEditProduct?: (product: Product) => void;
  onDeleteProduct?: (productId: string) => void;
  onUploadSpdfLogo?: (file: File) => void;
  onRemoveSpdfLogo?: () => void;
  onToggleSpdfLogoStyle?: () => void;
}

function getBestSavings(product: Product): { amount: number; pct: number } | null {
  let best: { amount: number; pct: number } | null = null;
  const pairs =
    product.tiers && product.tiers.length > 0
      ? product.tiers.map((t) => ({ price: t.price, mrp: t.mrp }))
      : [{ price: product.price, mrp: product.mrp }];

  for (const pair of pairs) {
    if (pair.price !== null && pair.mrp !== null && pair.mrp > pair.price) {
      const amount = pair.mrp - pair.price;
      const pct = computeSavingsPercent(pair.price, pair.mrp) ?? 0;
      if (!best || amount > best.amount) {
        best = { amount, pct };
      }
    }
  }
  return best;
}

interface BrandLockupProps {
  brand: 'spdf' | 'nutristaples';
  settings: CatalogSettings;
  interactive?: boolean;
  onUploadSpdfLogo?: (file: File) => void;
  onRemoveSpdfLogo?: () => void;
  onToggleSpdfLogoStyle?: () => void;
}

const BrandLockup: React.FC<BrandLockupProps> = ({
  brand,
  settings,
  interactive = false,
  onUploadSpdfLogo,
  onRemoveSpdfLogo,
  onToggleSpdfLogoStyle,
}) => {
  if (brand === 'spdf') {
    const hasLogo = Boolean(settings.spdfLogoDataUrl);
    const isEmblemMode = hasLogo && settings.spdfLogoStyle === 'emblem';
    const isFullLogoMode = hasLogo && settings.spdfLogoStyle !== 'emblem';

    const lockupContent = isFullLogoMode ? (
      <>
        <img
          src={settings.spdfLogoDataUrl!}
          alt={settings.spdfBrandName}
          className="catalog-spdf-uploaded-logo"
        />
        {settings.spdfTagline.trim() && (
          <div className="catalog-spdf-tagline">{settings.spdfTagline}</div>
        )}
      </>
    ) : (
      <div className="catalog-spdf-wordmark">
        <span
          className={`catalog-spdf-emblem ${isEmblemMode ? 'catalog-spdf-emblem-img' : ''}`}
          aria-hidden={!isEmblemMode}
        >
          {isEmblemMode ? (
            <img src={settings.spdfLogoDataUrl!} alt={settings.spdfBrandName} />
          ) : (
            <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
              <path
                d="M12 3C7.5 6.5 6 11.5 8.5 16.5C9.7 18.8 12 20.5 12 20.5C12 20.5 14.3 18.8 15.5 16.5C18 11.5 16.5 6.5 12 3Z"
                fill="currentColor"
                opacity="0.18"
              />
              <path
                d="M12 3C7.5 6.5 6 11.5 8.5 16.5C9.7 18.8 12 20.5 12 20.5C12 20.5 14.3 18.8 15.5 16.5C18 11.5 16.5 6.5 12 3Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12 7.5V20.5M12 13L15 10.5M12 15.5L9 13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          )}
        </span>
        <div className="catalog-spdf-text">
          <div className="catalog-spdf-name">
            {settings.spdfBrandName || 'Sri Pandurangan Divine Fresh'}
          </div>
          {settings.spdfTagline.trim() && (
            <div className="catalog-spdf-tagline">{settings.spdfTagline}</div>
          )}
        </div>
      </div>
    );

    if (interactive && onUploadSpdfLogo) {
      return (
        <div className="catalog-brand-lockup group/logo relative">
          <div className="flex items-center gap-2.5">
            <label
              className="cursor-pointer rounded-lg p-1 -m-1 transition-all hover:bg-blue-50/70 hover:ring-1 hover:ring-blue-400/60 flex flex-col gap-1"
              title={
                hasLogo
                  ? 'Click to change Sri Pandurangan Divine Fresh logo'
                  : 'Click to upload Sri Pandurangan Divine Fresh logo'
              }
            >
              {lockupContent}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadSpdfLogo(file);
                  e.target.value = '';
                }}
              />
            </label>

            {!hasLogo ? (
              <label
                className="no-print inline-flex items-center gap-1 px-2 py-1 rounded-md border border-dashed border-blue-400 bg-blue-50/80 hover:bg-blue-600 hover:border-blue-600 hover:text-white text-blue-700 text-[10px] font-bold cursor-pointer transition-colors shrink-0"
                title="Upload your Sri Pandurangan Divine Fresh logo"
              >
                <Upload className="w-3 h-3 shrink-0" />
                <span>Upload Logo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadSpdfLogo(file);
                    e.target.value = '';
                  }}
                />
              </label>
            ) : (
              <div className="no-print flex items-center gap-1 opacity-0 group-hover/logo:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                <label
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900/90 hover:bg-blue-600 text-white text-[9.5px] font-bold cursor-pointer shadow-xs transition-colors"
                  title="Change uploaded logo"
                >
                  <Camera className="w-2.5 h-2.5 shrink-0" />
                  <span>Change</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadSpdfLogo(file);
                      e.target.value = '';
                    }}
                  />
                </label>
                {onToggleSpdfLogoStyle && (
                  <button
                    type="button"
                    onClick={onToggleSpdfLogoStyle}
                    className="px-2 py-1 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-[9.5px] font-bold cursor-pointer shadow-xs"
                    title="Switch between full logo image and square icon beside text"
                  >
                    {isEmblemMode ? 'Full Logo' : 'Icon + Name'}
                  </button>
                )}
                {onRemoveSpdfLogo && (
                  <button
                    type="button"
                    onClick={onRemoveSpdfLogo}
                    className="p-1 rounded-md bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 border border-slate-300 cursor-pointer shadow-xs"
                    title="Remove uploaded logo"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    return <div className="catalog-brand-lockup">{lockupContent}</div>;
  }

  return (
    <div className="catalog-brand-lockup">
      <img
        src={OFFICIAL_LOGO_PATH}
        alt={settings.brandName}
        className="catalog-official-logo"
      />
      {settings.brandTagline.trim() && (
        <div className="catalog-brand-tagline">{settings.brandTagline}</div>
      )}
      {settings.brandParent.trim() && (
        <div className="catalog-brand-parent">{settings.brandParent}</div>
      )}
    </div>
  );
};

export const CatalogPage: React.FC<CatalogPageProps> = ({
  page,
  settings,
  interactive = false,
  onUploadPhoto,
  onEditProduct,
  onDeleteProduct,
  onUploadSpdfLogo,
  onRemoveSpdfLogo,
  onToggleSpdfLogoStyle,
}) => {
  const isSpdf = page.brand === 'spdf';
  const pageFooterRight = isSpdf
    ? settings.spdfBrandName || 'Sri Pandurangan Divine Fresh'
    : settings.footerRight || 'NutriStaples™';

  if (page.type === 'cover') {
    return (
      <div className="catalog-cover-page" data-catalog-theme={settings.catalogTheme}>
        <div className="cover-orb one" aria-hidden="true" />
        <div className="cover-orb two" aria-hidden="true" />
        <div className="cover-orb three" aria-hidden="true" />

        <div className="relative z-10 flex items-start justify-between">
          <BrandLockup
            brand={page.brand}
            settings={settings}
            interactive={interactive}
            onUploadSpdfLogo={onUploadSpdfLogo}
            onRemoveSpdfLogo={onRemoveSpdfLogo}
            onToggleSpdfLogoStyle={onToggleSpdfLogoStyle}
          />
          <div className="cover-kicker">
            {isSpdf ? 'Fresh Produce Division' : 'Staples & Combos'}
          </div>
        </div>

        <div className="relative z-10 my-auto py-10 px-4">
          <div className="cover-rule" />
          <h2 className="cover-title">{page.categoryLabel}</h2>
          <p className="text-[15px] text-slate-600 mt-4 max-w-[460px] leading-relaxed">
            {isSpdf
              ? 'Farm-fresh sprouts, leafy greens, and hygienically prepared cut vegetables sourced daily from Sri Pandurangan Divine Fresh.'
              : 'Carefully sourced dry staples, cold-pressed oils, traditional ghee, and value combos from NutriStaples™.'}
          </p>
          {typeof page.productCountInCategory === 'number' && (
            <p className="mt-10 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 tabular-nums">
              {page.productCountInCategory}{' '}
              {page.productCountInCategory === 1 ? 'Product' : 'Products'} in this section
            </p>
          )}
        </div>

        <div className="relative z-10 cover-bottom">
          <span>{settings.footerLeft}</span>
          <span>
            {pageFooterRight} · {String(page.pageNumber).padStart(2, '0')} /{' '}
            {String(page.totalPages).padStart(2, '0')}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="catalog-a4-page" data-catalog-theme={settings.catalogTheme}>
      <div className="catalog-page-head">
        <BrandLockup
          brand={page.brand}
          settings={settings}
          interactive={interactive}
          onUploadSpdfLogo={onUploadSpdfLogo}
          onRemoveSpdfLogo={onRemoveSpdfLogo}
          onToggleSpdfLogoStyle={onToggleSpdfLogoStyle}
        />

        <div className="catalog-page-meta">
          <div className="catalog-page-brand-label">
            {isSpdf ? 'FRESH PRODUCE' : 'DRY STAPLES · OILS · COMBOS'}
          </div>
          {page.categoryLabel && (
            <div className="catalog-page-category">{page.categoryLabel}</div>
          )}
          <div className="catalog-page-no">
            {String(page.pageNumber).padStart(2, '0')} / {String(page.totalPages).padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Continuous Flow Sections with Inline Category Titles */}
      <div className="catalog-flow-body">
        {page.sections.map((section, sIdx) => {
          const isCombo = section.layout === 'combo';

          return (
            <section
              key={`${section.category}-${sIdx}`}
              className={`catalog-section ${sIdx > 0 ? 'catalog-section-next' : ''}`}
            >
              <div className={`catalog-section-head ${isCombo ? 'catalog-section-head-combo' : ''}`}>
                <span
                  className={`catalog-section-accent ${isCombo ? 'catalog-section-accent-combo' : ''}`}
                  aria-hidden="true"
                />
                <h3 className="catalog-section-title">
                  {section.category}
                  {section.isContinuation && (
                    <span className="catalog-section-cont"> (Continued)</span>
                  )}
                </h3>
                {isCombo && <span className="catalog-section-combo-tag">VALUE COMBOS</span>}
                <span className="catalog-section-rule" aria-hidden="true" />
                <span className="catalog-section-count">
                  {section.totalInCategory}{' '}
                  {section.totalInCategory === 1 ? 'pack' : isCombo ? 'combos' : 'items'}
                </span>
              </div>

              {isCombo ? (
                /* Featured 2-Column Combo Card Pattern (with Spotlight on odd final combo) */
                <div className="catalog-combo-grid">
                  {section.products.map((product, pIdx) => {
                    const isOddFinalCard =
                      settings.spotlightOddCombo &&
                      section.isLastSliceOfCategory &&
                      section.products.length % 2 === 1 &&
                      pIdx === section.products.length - 1;

                    const hasTiers = product.tiers && product.tiers.length > 0;
                    const savings = getBestSavings(product);

                    return (
                      <article
                        key={product.id}
                        className={`catalog-combo-card group ${
                          isOddFinalCard ? 'catalog-combo-card-spotlight' : ''
                        }`}
                      >
                        <div className="catalog-combo-photo">
                          <span className="catalog-combo-ribbon">
                            {isOddFinalCard ? 'FEATURED COMBO' : 'COMBO PACK'}
                          </span>

                          {product.image ? (
                            <img src={product.image} alt={product.name} />
                          ) : (
                            <div className="catalog-card-noimg">
                              <ImageOff className="w-5 h-5 text-slate-400" />
                              <span>No photo</span>
                            </div>
                          )}

                          {interactive && onUploadPhoto && (
                            <label
                              className={`no-print absolute inset-x-2 bottom-2 z-10 flex items-center justify-center gap-1 py-1 px-2 rounded-md bg-slate-900/90 hover:bg-blue-600 text-white text-[9.5px] font-bold cursor-pointer shadow-sm transition-all ${
                                product.image ? 'opacity-0 group-hover:opacity-100' : 'opacity-95'
                              }`}
                              title="Upload or replace combo photo"
                            >
                              <Camera className="w-3 h-3 shrink-0" />
                              <span>{product.image ? 'Replace Photo' : 'Add Photo'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) onUploadPhoto(product.id, file);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}
                        </div>

                        <div className="catalog-combo-body">
                          {interactive && (onEditProduct || onDeleteProduct) && (
                            <div className="no-print absolute top-1.5 right-1.5 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                              {onEditProduct && (
                                <button
                                  type="button"
                                  onClick={() => onEditProduct(product)}
                                  title="Edit combo details & included items"
                                  className="p-1 rounded bg-white/95 hover:bg-blue-600 hover:text-white text-slate-700 border border-slate-200 transition-colors cursor-pointer shadow-xs"
                                >
                                  <Pencil className="w-2.5 h-2.5" />
                                </button>
                              )}
                              {onDeleteProduct && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteProduct(product.id)}
                                  title="Delete combo from catalog"
                                  className="p-1 rounded bg-white/95 hover:bg-red-600 hover:text-white text-slate-500 border border-slate-200 transition-colors cursor-pointer shadow-xs"
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                </button>
                              )}
                            </div>
                          )}

                          <div className="catalog-combo-main">
                            <div className="catalog-combo-toprow">
                              {settings.showCategoryOnCard && product.category && (
                                <span className="catalog-combo-cat">{product.category}</span>
                              )}
                              {settings.showOfferBadge && savings && (
                                <span className="catalog-combo-save">
                                  SAVE {formatMoney(savings.amount, settings.currency)}
                                  {savings.pct > 0 ? ` · ${savings.pct}% OFF` : ''}
                                </span>
                              )}
                            </div>

                            <h4 className="catalog-combo-name" title={product.name}>
                              {product.name}
                            </h4>

                            {product.description ? (
                              <p className="catalog-combo-desc" title={product.description}>
                                {product.description}
                              </p>
                            ) : (
                              <p className="catalog-combo-desc catalog-combo-desc-muted">
                                Curated value bundle · Add included items in Description
                              </p>
                            )}
                          </div>

                          <div className="catalog-combo-pricing">
                            {hasTiers ? (
                              <div className="catalog-combo-tiers">
                                {isOddFinalCard && (
                                  <div className="catalog-combo-compare-caption">
                                    Combo price vs. bought separately
                                  </div>
                                )}
                                {product.tiers.slice(0, 3).map((tier, tIdx) => {
                                  const tierSaved =
                                    tier.mrp !== null &&
                                    tier.price !== null &&
                                    tier.mrp > tier.price
                                      ? tier.mrp - tier.price
                                      : null;
                                  return (
                                    <div key={tIdx} className="catalog-combo-tier">
                                      <span className="catalog-combo-tier-qty">
                                        {tier.qty || `Option ${tIdx + 1}`}
                                      </span>
                                      <span className="catalog-combo-tier-vals">
                                        {tier.mrp !== null &&
                                          tier.price !== null &&
                                          tier.mrp > tier.price && (
                                            <span
                                              className="catalog-combo-tier-mrp"
                                              title="If bought separately"
                                            >
                                              {formatMoney(tier.mrp, settings.currency)}
                                            </span>
                                          )}
                                        {tier.price !== null && (
                                          <span className="catalog-combo-tier-price">
                                            {formatMoney(tier.price, settings.currency)}
                                          </span>
                                        )}
                                        {tierSaved !== null && (
                                          <span className="catalog-combo-tier-save">
                                            Save {formatMoney(tierSaved, settings.currency)}
                                          </span>
                                        )}
                                      </span>
                                    </div>
                                  );
                                })}
                                {isOddFinalCard && savings && (
                                  <div className="catalog-combo-spotlight-save">
                                    Save up to {formatMoney(savings.amount, settings.currency)} vs. buying separately
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="catalog-combo-single-box">
                                {product.mrp !== null &&
                                  product.price !== null &&
                                  product.mrp > product.price && (
                                    <div className="catalog-combo-compare-row">
                                      <span className="catalog-combo-sep-label">
                                        Bought separately:{' '}
                                        <span className="catalog-combo-sep-val">
                                          {formatMoney(product.mrp, settings.currency)}
                                        </span>
                                      </span>
                                      <span className="catalog-combo-inline-save">
                                        Save {formatMoney(product.mrp - product.price, settings.currency)}
                                      </span>
                                    </div>
                                  )}
                                <div className="catalog-combo-single-price">
                                  <span className="catalog-combo-price-label">COMBO PRICE</span>
                                  <div className="catalog-combo-price-vals">
                                    {product.price !== null && (
                                      <span className="catalog-combo-price">
                                        {formatMoney(product.price, settings.currency)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                {isOddFinalCard &&
                                  product.mrp !== null &&
                                  product.price !== null &&
                                  product.mrp > product.price && (
                                    <div className="catalog-combo-spotlight-save">
                                      You save {formatMoney(product.mrp - product.price, settings.currency)} vs. buying separately
                                    </div>
                                  )}
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                /* Standard 3-Column Product Card Grid */
                <div className="catalog-section-grid">
                  {section.products.map((product) => {
                    const hasTiers = product.tiers && product.tiers.length > 0;
                    const hasAnyDiscount = hasTiers
                      ? product.tiers.some(
                          (t) => t.mrp !== null && t.price !== null && t.mrp > t.price,
                        )
                      : product.mrp !== null &&
                        product.price !== null &&
                        product.mrp > product.price;

                    return (
                      <article key={product.id} className="catalog-product-card group">
                        <div className="catalog-card-photo">
                          {product.image ? (
                            <img src={product.image} alt={product.name} />
                          ) : (
                            <div className="catalog-card-noimg">
                              <ImageOff className="w-4 h-4 text-slate-400" />
                              <span>No photo</span>
                            </div>
                          )}

                          {interactive && onUploadPhoto && (
                            <label
                              className={`no-print absolute inset-x-1.5 top-1.5 z-10 flex items-center justify-center gap-1 py-1 px-1.5 rounded-md bg-slate-900/90 hover:bg-blue-600 text-white text-[9px] font-bold cursor-pointer shadow-sm transition-all ${
                                product.image ? 'opacity-0 group-hover:opacity-100' : 'opacity-95'
                              }`}
                              title="Upload or replace product photo"
                            >
                              <Camera className="w-2.5 h-2.5 shrink-0" />
                              <span>{product.image ? 'Replace' : 'Add Photo'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) onUploadPhoto(product.id, file);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}
                        </div>

                        <div className="catalog-card-info">
                          {interactive && (onEditProduct || onDeleteProduct) && (
                            <div className="no-print absolute top-1 right-1 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                              {onEditProduct && (
                                <button
                                  type="button"
                                  onClick={() => onEditProduct(product)}
                                  title="Edit product details"
                                  className="p-1 rounded bg-white/95 hover:bg-blue-600 hover:text-white text-slate-700 border border-slate-200 transition-colors cursor-pointer shadow-xs"
                                >
                                  <Pencil className="w-2.5 h-2.5" />
                                </button>
                              )}
                              {onDeleteProduct && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteProduct(product.id)}
                                  title="Delete product from catalog"
                                  className="p-1 rounded bg-white/95 hover:bg-red-600 hover:text-white text-slate-500 border border-slate-200 transition-colors cursor-pointer shadow-xs"
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                </button>
                              )}
                            </div>
                          )}

                          {settings.showCategoryOnCard && product.category && (
                            <div className="catalog-card-cat">{product.category}</div>
                          )}

                          <div className="catalog-card-name" title={product.name}>
                            {product.name}
                          </div>

                          {settings.showOfferBadge && hasAnyDiscount && (
                            <div className="catalog-card-tag">
                              {settings.offerBadgeText || 'SPECIAL PRICE'}
                            </div>
                          )}

                          {hasTiers ? (
                            <div className="catalog-price-tiers">
                              {product.tiers.slice(0, 3).map((tier, tIdx) => (
                                <div key={tIdx} className="catalog-tier-line">
                                  <span className="catalog-tier-qty">
                                    {tier.qty || `Pack ${tIdx + 1}`}
                                  </span>
                                  <span className="catalog-tier-values">
                                    {tier.price !== null && (
                                      <span className="catalog-tier-price">
                                        {formatMoney(tier.price, settings.currency)}
                                      </span>
                                    )}
                                    {tier.mrp !== null &&
                                      tier.price !== null &&
                                      tier.mrp > tier.price && (
                                        <span className="catalog-tier-mrp">
                                          {formatMoney(tier.mrp, settings.currency)}
                                        </span>
                                      )}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="catalog-price-line">
                              {product.price !== null && (
                                <span className="catalog-price">
                                  {formatMoney(product.price, settings.currency)}
                                </span>
                              )}
                              {product.mrp !== null &&
                                product.price !== null &&
                                product.mrp > product.price && (
                                  <span className="catalog-mrp">
                                    {formatMoney(product.mrp, settings.currency)}
                                  </span>
                                )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="catalog-page-foot">
        <span>{settings.footerLeft}</span>
        <span>{pageFooterRight}</span>
      </div>
    </div>
  );
};
