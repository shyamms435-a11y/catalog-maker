import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, Camera, Check, ImageOff, Plus, Trash2, X } from 'lucide-react';
import { PriceTier, Product } from '../types/catalog';
import {
  computeSavingsPercent,
  formatMoney,
  isComboCategory,
  parsePriceNumber,
} from '../utils/pagination';

/* ============================================================================
   ADD CATEGORY MODAL
   ============================================================================ */

interface AddCategoryModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (name: string) => void;
}

export const AddCategoryModal: React.FC<AddCategoryModalProps> = ({
  open,
  onClose,
  onConfirm,
}) => {
  const [name, setName] = useState('');

  useEffect(() => {
    if (open) setName('');
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    onConfirm(clean);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-slate-900">Add Catalog Category</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-slate-600 mb-1.5">
              Category Name
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Organic Honey & Jaggery"
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-[13.5px] text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-slate-200 text-[13px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-[13px] font-semibold cursor-pointer"
            >
              Add Category
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ============================================================================
   ADD / EDIT PRODUCT MODAL (with Combo Separate-Price Savings Calculator)
   ============================================================================ */

interface ProductEditorModalProps {
  open: boolean;
  product: Product | null;
  categories: string[];
  allProducts: Product[];
  currency: string;
  comboCategoryOverrides: Record<string, boolean>;
  onClose: () => void;
  onSave: (product: Product, isNew: boolean) => void;
}

interface TierDraft {
  qty: string;
  price: string;
  mrp: string;
}

export const ProductEditorModal: React.FC<ProductEditorModalProps> = ({
  open,
  product,
  categories,
  allProducts,
  currency,
  comboCategoryOverrides,
  onClose,
  onSave,
}) => {
  const isNew = !product;

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [sku, setSku] = useState('');
  const [description, setDescription] = useState('');
  const [pricingMode, setPricingMode] = useState<'tiers' | 'single'>('tiers');
  const [singlePrice, setSinglePrice] = useState('');
  const [singleMrp, setSingleMrp] = useState('');
  const [tiers, setTiers] = useState<TierDraft[]>([{ qty: '250g', price: '', mrp: '' }]);
  const [image, setImage] = useState<string | null>(null);
  const [imageSourceName, setImageSourceName] = useState<string | undefined>(undefined);
  const [imageSource, setImageSource] = useState<Product['imageSource']>(undefined);

  // Combo separate-total builder state
  const [showBundleBuilder, setShowBundleBuilder] = useState(false);
  const [bundleSearch, setBundleSearch] = useState('');
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setShowBundleBuilder(false);
    setBundleSearch('');
    setSelectedItemIds([]);

    if (product) {
      setName(product.name);
      setCategory(product.category || categories[0] || '');
      setSku(product.sku ?? '');
      setDescription(product.description ?? '');
      const hasTiers = product.tiers && product.tiers.length > 0;
      setPricingMode(hasTiers ? 'tiers' : 'single');
      setSinglePrice(product.price !== null ? String(product.price) : '');
      setSingleMrp(product.mrp !== null ? String(product.mrp) : '');
      setTiers(
        hasTiers
          ? product.tiers.map((t) => ({
              qty: t.qty,
              price: t.price !== null ? String(t.price) : '',
              mrp: t.mrp !== null ? String(t.mrp) : '',
            }))
          : [{ qty: '250g', price: '', mrp: '' }],
      );
      setImage(product.image);
      setImageSourceName(product.imageSourceName);
      setImageSource(product.imageSource);
    } else {
      setName('');
      setCategory(categories[0] || 'Pulses & Lentils');
      setSku('');
      setDescription('');
      setPricingMode('tiers');
      setSinglePrice('');
      setSingleMrp('');
      setTiers([
        { qty: '250g', price: '', mrp: '' },
        { qty: '500g', price: '', mrp: '' },
      ]);
      setImage(null);
      setImageSourceName(undefined);
      setImageSource(undefined);
    }
  }, [open, product, categories]);

  const isCombo = isComboCategory(category, comboCategoryOverrides);

  // Individual non-combo products available to sum into a combo's "Bought Separately" total
  const pickableProducts = useMemo(() => {
    const q = bundleSearch.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (product && p.id === product.id) return false;
      if (isComboCategory(p.category, comboCategoryOverrides)) return false;
      if (p.price === null) return false;
      if (q) {
        return `${p.name} ${p.category}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [allProducts, bundleSearch, comboCategoryOverrides, product]);

  const selectedItems = useMemo(
    () => allProducts.filter((p) => selectedItemIds.includes(p.id)),
    [allProducts, selectedItemIds],
  );

  const selectedSeparateSum = useMemo(
    () => selectedItems.reduce((sum, p) => sum + (p.price ?? 0), 0),
    [selectedItems],
  );

  // Live savings preview for combo items
  const liveSavingsSummary = useMemo(() => {
    if (!isCombo) return null;
    if (pricingMode === 'single') {
      const p = parsePriceNumber(singlePrice);
      const m = parsePriceNumber(singleMrp);
      if (p !== null && m !== null && m > p) {
        return { sep: m, combo: p, saved: m - p, pct: computeSavingsPercent(p, m) ?? 0 };
      }
      return null;
    }
    const first = tiers[0];
    if (!first) return null;
    const p = parsePriceNumber(first.price);
    const m = parsePriceNumber(first.mrp);
    if (p !== null && m !== null && m > p) {
      return { sep: m, combo: p, saved: m - p, pct: computeSavingsPercent(p, m) ?? 0 };
    }
    return null;
  }, [isCombo, pricingMode, singlePrice, singleMrp, tiers]);

  if (!open) return null;

  const handleApplySelectedBundle = () => {
    if (selectedItems.length === 0) return;
    const itemsText = selectedItems
      .map((item) => {
        const qtyLabel = item.tiers[0]?.qty ? ` ${item.tiers[0].qty}` : '';
        return `${item.name}${qtyLabel}`;
      })
      .join(' + ');

    setDescription(itemsText);

    if (pricingMode === 'single') {
      setSingleMrp(String(Math.round(selectedSeparateSum * 100) / 100));
    } else {
      setTiers((prev) =>
        prev.map((t, idx) =>
          idx === 0
            ? { ...t, mrp: String(Math.round(selectedSeparateSum * 100) / 100) }
            : t,
        ),
      );
    }
    setShowBundleBuilder(false);
  };

  const handlePhotoFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImage(reader.result);
        setImageSourceName(file.name);
        setImageSource('manual');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    let finalTiers: PriceTier[] = [];
    let finalPrice: number | null = null;
    let finalMrp: number | null = null;

    if (pricingMode === 'tiers') {
      finalTiers = tiers
        .map((t) => ({
          qty: t.qty.trim(),
          price: parsePriceNumber(t.price),
          mrp: parsePriceNumber(t.mrp),
        }))
        .filter((t) => t.qty || t.price !== null);
      finalPrice = finalTiers[0]?.price ?? null;
      finalMrp = finalTiers[0]?.mrp ?? null;
    } else {
      finalPrice = parsePriceNumber(singlePrice);
      finalMrp = parsePriceNumber(singleMrp);
    }

    const saved: Product = {
      id: product?.id ?? `custom-${Date.now()}`,
      row: product?.row ?? 0,
      name: name.trim(),
      category: category.trim(),
      sku: sku.trim() || undefined,
      description: description.trim() || undefined,
      tiers: finalTiers,
      price: finalPrice,
      mrp: finalMrp,
      imagePath: product?.imagePath || imageSourceName || '',
      image,
      imageSource,
      imageSourceName,
    };

    onSave(saved, isNew);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between shrink-0">
          <h2 className="text-[15px] font-bold text-slate-900">
            {isNew ? 'Add New Product' : 'Edit Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Photo + Core Fields */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="w-full sm:w-32 shrink-0 flex flex-col items-center gap-2">
              <div className="w-28 h-28 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden">
                {image ? (
                  <img
                    src={image}
                    alt={name || 'Preview'}
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <ImageOff className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-blue-700 cursor-pointer">
                  <Camera className="w-3 h-3" />
                  <span>{image ? 'Change' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handlePhotoFile(f);
                      e.target.value = '';
                    }}
                  />
                </label>
                {image && (
                  <button
                    type="button"
                    onClick={() => {
                      setImage(null);
                      setImageSource(undefined);
                      setImageSourceName(undefined);
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Remove photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-3">
              <div>
                <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ballar (Field Beans)"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    list="catalog-category-suggestions"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Pulses & Lentils"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  <datalist id="catalog-category-suggestions">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                    SKU (optional)
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="NS001"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono text-[13px] text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                  Description / Combo Contents (shown on Combo cards)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Moong + Kala Chana + Flax Mix · Ready-to-eat combo"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Combo Separate-Total Auto Calculator */}
          {isCombo && allProducts.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <div className="text-[12.5px] font-bold text-slate-900">
                      Calculate &ldquo;Bought Separately&rdquo; Total
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Pick individual products in this combo to auto-sum their separate prices & fill included items.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBundleBuilder((v) => !v)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[12px] font-semibold text-blue-700 shrink-0 cursor-pointer"
                >
                  {showBundleBuilder ? 'Close' : 'Pick Items'}
                </button>
              </div>

              {showBundleBuilder && (
                <div className="mt-3 pt-3 border-t border-slate-200 space-y-2.5">
                  <input
                    type="text"
                    value={bundleSearch}
                    onChange={(e) => setBundleSearch(e.target.value)}
                    placeholder="Search individual products to include..."
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[12px] focus:outline-none focus:border-blue-600"
                  />

                  <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                    {pickableProducts.length === 0 ? (
                      <div className="py-4 text-center text-[12px] text-slate-400">
                        No matching individual products found.
                      </div>
                    ) : (
                      pickableProducts.map((item) => {
                        const checked = selectedItemIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              setSelectedItemIds((prev) =>
                                checked
                                  ? prev.filter((id) => id !== item.id)
                                  : [...prev, item.id],
                              )
                            }
                            className={`w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left text-[12px] cursor-pointer ${
                              checked ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                  checked
                                    ? 'bg-blue-600 border-blue-600 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              </span>
                              <span className="font-medium text-slate-800 truncate">
                                {item.name}
                                {item.tiers[0]?.qty ? ` (${item.tiers[0].qty})` : ''}
                              </span>
                            </span>
                            <span className="font-mono font-semibold text-slate-700 shrink-0 tabular-nums">
                              {formatMoney(item.price, currency)}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[12px] text-slate-600 tabular-nums">
                      {selectedItems.length} selected · Separate total:{' '}
                      <strong className="text-slate-900">
                        {formatMoney(selectedSeparateSum, currency)}
                      </strong>
                    </span>
                    <button
                      type="button"
                      disabled={selectedItems.length === 0}
                      onClick={handleApplySelectedBundle}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-[12px] font-semibold cursor-pointer"
                    >
                      Apply Total & Contents
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Pricing Section */}
          <div className="pt-3 border-t border-slate-200/80">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.07em] text-slate-500">
                {isCombo ? 'Combo Pricing vs. Bought Separately' : 'Pricing Structure'}
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100">
                <button
                  type="button"
                  onClick={() => setPricingMode('tiers')}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-semibold cursor-pointer ${
                    pricingMode === 'tiers'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  Pack Size Tiers
                </button>
                <button
                  type="button"
                  onClick={() => setPricingMode('single')}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-semibold cursor-pointer ${
                    pricingMode === 'single'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  Single Price
                </button>
              </div>
            </div>

            {pricingMode === 'tiers' ? (
              <div className="space-y-2">
                {tiers.map((tier, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={tier.qty}
                      onChange={(e) =>
                        setTiers((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, qty: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder={isCombo ? 'Option (e.g. Standard)' : 'Qty (e.g. 500g)'}
                      className="col-span-4 h-9 px-2.5 rounded-lg border border-slate-200 text-[12.5px] focus:outline-none focus:border-blue-600"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={tier.price}
                      onChange={(e) =>
                        setTiers((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, price: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder={isCombo ? 'Combo Price' : 'Price'}
                      className="col-span-3 h-9 px-2.5 rounded-lg border border-slate-200 font-mono text-[12.5px] focus:outline-none focus:border-blue-600"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={tier.mrp}
                      onChange={(e) =>
                        setTiers((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, mrp: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder={isCombo ? 'Separate Total' : 'MRP'}
                      className="col-span-4 h-9 px-2.5 rounded-lg border border-slate-200 font-mono text-[12.5px] focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      disabled={tiers.length <= 1}
                      onClick={() => setTiers((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-1 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {tiers.length < 3 && (
                  <button
                    type="button"
                    onClick={() => setTiers((prev) => [...prev, { qty: '', price: '', mrp: '' }])}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-blue-600 hover:underline cursor-pointer pt-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add pack tier (up to 3)</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                    {isCombo ? 'Combo Selling Price' : 'Selling Price'}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={singlePrice}
                    onChange={(e) => setSinglePrice(e.target.value)}
                    placeholder="e.g. 279"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono text-[13px] focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                    {isCombo ? 'Bought Separately Total (MRP)' : 'MRP (Crossed out)'}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={singleMrp}
                    onChange={(e) => setSingleMrp(e.target.value)}
                    placeholder="e.g. 345"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono text-[13px] focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            )}

            {/* Live Combo Savings Feedback */}
            {liveSavingsSummary && (
              <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-[12px] text-emerald-900 flex items-center justify-between gap-2 tabular-nums">
                <span>
                  Bought separately:{' '}
                  <span className="line-through text-emerald-700/80">
                    {formatMoney(liveSavingsSummary.sep, currency)}
                  </span>{' '}
                  → Combo: <strong>{formatMoney(liveSavingsSummary.combo, currency)}</strong>
                </span>
                <span className="font-bold text-emerald-800">
                  Saves {formatMoney(liveSavingsSummary.saved, currency)} ({liveSavingsSummary.pct}% off)
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/80">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-slate-200 text-[13px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-[13px] font-semibold cursor-pointer"
            >
              {isNew ? 'Add Product' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
