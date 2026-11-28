import React, { useMemo, useState } from 'react';
import {
  Camera,
  Download,
  FileSpreadsheet,
  ImageOff,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BrandFilter, CatalogSettings, Product } from '../types/catalog';
import { formatMoney, getCategoryBrand, normCategory } from '../utils/pagination';

interface ProductManagerTableProps {
  products: Product[];
  categories: string[];
  settings: CatalogSettings;
  initialMissingOnly?: boolean;
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onUploadPhoto: (productId: string, file: File) => void;
  onExportExcel: () => void;
  onLoadSample: () => void;
  onGoImport: () => void;
}

export const ProductManagerTable: React.FC<ProductManagerTableProps> = ({
  products,
  categories,
  settings,
  initialMissingOnly = false,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onUploadPhoto,
  onExportExcel,
  onLoadSample,
  onGoImport,
}) => {
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState<BrandFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState('__ALL__');
  const [missingPhotosOnly, setMissingPhotosOnly] = useState(initialMissingOnly);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const missingCount = useMemo(
    () => products.filter((p) => !p.image).length,
    [products],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (missingPhotosOnly && p.image) return false;
      if (brandFilter !== 'all') {
        const b = getCategoryBrand(
          p.category,
          settings.brandCategoryOverrides,
          settings.comboCategoryOverrides,
        );
        if (b !== brandFilter) return false;
      }
      if (categoryFilter !== '__ALL__' && normCategory(p.category) !== normCategory(categoryFilter)) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.category} ${p.sku ?? ''} ${p.imagePath}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [
    products,
    search,
    brandFilter,
    categoryFilter,
    missingPhotosOnly,
    settings.brandCategoryOverrides,
    settings.comboCategoryOverrides,
  ]);

  if (products.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-10 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white mx-auto flex items-center justify-center mb-4">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <h2 className="text-[20px] font-bold text-slate-900">No products loaded yet</h2>
          <p className="text-[14px] text-slate-500 mt-2 max-w-md mx-auto">
            Upload your Excel workbook, explore the NutriStaples sample catalog, or add products manually right here.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoImport}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Import Excel Workbook</span>
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-[13px] font-semibold cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Load Sample Catalog</span>
            </button>
            <button
              type="button"
              onClick={onAddProduct}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[13px] font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product Manually</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 lg:px-6 py-6 w-full">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-slate-900">
            Product Catalog
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5 tabular-nums">
            {products.length} total items · {products.length - missingCount} with photos ·{' '}
            {missingCount} missing photos
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export .xlsx</span>
          </button>
          <button
            type="button"
            onClick={onAddProduct}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, category, or image filename..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/70 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
          />
        </div>

        <select
          aria-label="Filter by brand"
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value as BrandFilter)}
          className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-[13px] font-medium text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
        >
          <option value="all">All brands</option>
          <option value="spdf">Sri Pandurangan Divine Fresh (Fresh Produce)</option>
          <option value="nutristaples">NutriStaples™ (Dry Staples & Combos)</option>
        </select>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-[13px] font-medium text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
        >
          <option value="__ALL__">All categories ({products.length})</option>
          {categories.map((cat) => {
            const count = products.filter((p) => normCategory(p.category) === normCategory(cat)).length;
            if (count === 0) return null;
            return (
              <option key={cat} value={cat}>
                {cat} ({count})
              </option>
            );
          })}
        </select>

        <button
          type="button"
          onClick={() => setMissingPhotosOnly((v) => !v)}
          className={`h-9 px-3 rounded-lg border text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
            missingPhotosOnly
              ? 'border-amber-500 bg-amber-50 text-amber-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          Missing photos only ({missingCount})
        </button>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
                <th className="py-2.5 pl-4 pr-3 w-[72px]">Photo</th>
                <th className="py-2.5 px-3">Product</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Pricing & Pack Tiers</th>
                <th className="py-2.5 px-3">Image Ref</th>
                <th className="py-2.5 pl-3 pr-4 text-right w-[124px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No products match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((product) => {
                  const hasTiers = product.tiers.length > 0;
                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      <td className="py-2 pl-4 pr-3">
                        <label
                          className="relative w-11 h-11 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden cursor-pointer group/photo"
                          title="Click to upload or replace photo"
                        >
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-full h-full object-contain p-0.5"
                            />
                          ) : (
                            <ImageOff className="w-4 h-4 text-amber-600" />
                          )}
                          <span className="absolute inset-0 bg-slate-900/75 text-white flex items-center justify-center opacity-0 group-hover/photo:opacity-100 transition-opacity">
                            <Camera className="w-3.5 h-3.5" />
                          </span>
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
                      </td>

                      <td className="py-2 px-3">
                        <div className="font-semibold text-slate-900 leading-snug">
                          {product.name}
                        </div>
                        {(product.sku || product.description) && (
                          <div className="text-[11.5px] text-slate-500 truncate max-w-[280px]">
                            {product.sku ? (
                              <span className="font-mono text-slate-600">{product.sku}</span>
                            ) : null}
                            {product.sku && product.description ? ' · ' : ''}
                            {product.description ?? ''}
                          </div>
                        )}
                      </td>

                      <td className="py-2 px-3 whitespace-nowrap">
                        <div className="text-slate-800 font-medium">
                          {product.category || <span className="text-slate-400">Uncategorized</span>}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {getCategoryBrand(
                            product.category,
                            settings.brandCategoryOverrides,
                            settings.comboCategoryOverrides,
                          ) === 'spdf'
                            ? 'Sri Pandurangan Divine Fresh'
                            : 'NutriStaples™'}
                        </div>
                      </td>

                      <td className="py-2 px-3 tabular-nums">
                        {hasTiers ? (
                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[12px]">
                            {product.tiers.map((t, idx) => (
                              <span key={idx} className="inline-flex items-baseline gap-1">
                                <span className="font-semibold text-slate-500">
                                  {t.qty || `T${idx + 1}`}:
                                </span>
                                <span className="font-bold text-slate-900">
                                  {formatMoney(t.price, settings.currency)}
                                </span>
                                {t.mrp !== null && t.price !== null && t.mrp > t.price && (
                                  <span className="text-[11px] text-slate-400 line-through">
                                    {formatMoney(t.mrp, settings.currency)}
                                  </span>
                                )}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="inline-flex items-baseline gap-1.5">
                            <span className="font-bold text-slate-900">
                              {product.price !== null
                                ? formatMoney(product.price, settings.currency)
                                : '—'}
                            </span>
                            {product.mrp !== null &&
                              product.price !== null &&
                              product.mrp > product.price && (
                                <span className="text-[11.5px] text-slate-400 line-through">
                                  {formatMoney(product.mrp, settings.currency)}
                                </span>
                              )}
                          </div>
                        )}
                      </td>

                      <td className="py-2 px-3 text-[12px]">
                        {product.image ? (
                          <span className="text-emerald-700 font-medium">
                            {product.imageSource === 'embedded'
                              ? 'Embedded in Excel'
                              : product.imageSource === 'folder'
                              ? `Matched · ${product.imageSourceName}`
                              : product.imageSource === 'manual'
                              ? `Uploaded · ${product.imageSourceName}`
                              : 'Sample artwork'}
                          </span>
                        ) : (
                          <span className="text-amber-700 font-medium">
                            Missing{product.imagePath ? ` (${product.imagePath})` : ''}
                          </span>
                        )}
                      </td>

                      <td className="py-2 pl-3 pr-4 text-right whitespace-nowrap">
                        {confirmDeleteId === product.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProduct(product.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded border border-slate-200 text-[11px] font-semibold text-slate-600 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditProduct(product)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                              title="Edit product"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                              title="Remove product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
