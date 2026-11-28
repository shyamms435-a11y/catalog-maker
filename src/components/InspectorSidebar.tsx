import React, { useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderOpen,
  ImagePlus,
  Images,
  Palette,
  Printer,
  Sparkles,
  Upload,
} from 'lucide-react';
import { CATALOG_THEMES, CatalogSettings, WorkbookInfo } from '../types/catalog';

interface InspectorSidebarProps {
  workbookInfo: WorkbookInfo | null;
  productCount: number;
  matchedPhotoCount: number;
  missingPhotoCount: number;
  folderImageCount: number;
  settings: CatalogSettings;
  isLoadingWorkbook: boolean;
  onUploadExcel: (file: File) => void;
  onUploadImageFiles: (files: FileList) => void;
  onUpdateSettings: (patch: Partial<CatalogSettings>) => void;
  onDownloadTemplate: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onLoadSample: () => void;
  onOpenMapping: () => void;
  onOpenMissingPhotos: () => void;
}

export const InspectorSidebar: React.FC<InspectorSidebarProps> = ({
  workbookInfo,
  productCount,
  matchedPhotoCount,
  missingPhotoCount,
  folderImageCount,
  settings,
  isLoadingWorkbook,
  onUploadExcel,
  onUploadImageFiles,
  onUpdateSettings,
  onDownloadTemplate,
  onExportExcel,
  onExportPdf,
  onLoadSample,
  onOpenMapping,
  onOpenMissingPhotos,
}) => {
  const [excelDragActive, setExcelDragActive] = useState(false);
  const [imageDragActive, setImageDragActive] = useState(false);

  const excelInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const multiImageInputRef = useRef<HTMLInputElement>(null);

  const photoCoveragePct =
    productCount > 0 ? Math.round((matchedPhotoCount / productCount) * 100) : 0;

  const handleExcelDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setExcelDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadExcel(file);
  };

  const handleImageDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setImageDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadImageFiles(e.dataTransfer.files);
    }
  };

  return (
    <aside className="no-print w-full lg:w-[300px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:h-[calc(100vh-60px)] lg:overflow-y-auto">
      {/* Step 1: Workbook Data */}
      <div className="p-4 border-b border-slate-200/80">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.09em] text-slate-500">
            1 · Product Workbook
          </h2>
          {workbookInfo && (
            <button
              type="button"
              onClick={onOpenMapping}
              className="text-[11.5px] font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
            >
              Column map
            </button>
          )}
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setExcelDragActive(true);
          }}
          onDragLeave={() => setExcelDragActive(false)}
          onDrop={handleExcelDrop}
          onClick={() => excelInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') excelInputRef.current?.click();
          }}
          className={`rounded-xl border border-dashed p-3.5 text-center transition-colors cursor-pointer ${
            excelDragActive
              ? 'border-blue-500 bg-blue-50/70'
              : 'border-slate-300 bg-slate-50/70 hover:border-blue-500 hover:bg-blue-50/40'
          }`}
        >
          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xlsm"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadExcel(file);
              e.target.value = '';
            }}
          />
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white mx-auto flex items-center justify-center mb-2">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <p className="text-[13px] font-semibold text-slate-900">
            {isLoadingWorkbook
              ? 'Reading workbook...'
              : workbookInfo
              ? 'Replace Excel workbook'
              : 'Drop .xlsx file or browse'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Supports .xlsx, .xlsm & embedded photos
          </p>
        </div>

        {workbookInfo ? (
          <div className="mt-2.5 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-[12px]">
            <div className="flex items-center gap-1.5 font-semibold text-slate-900 truncate">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate" title={workbookInfo.fileName}>
                {workbookInfo.fileName}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {workbookInfo.rowCount} rows · {workbookInfo.embeddedImageCount} embedded photos
            </p>
          </div>
        ) : productCount === 0 ? (
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={onLoadSample}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-semibold text-blue-700 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Load sample</span>
            </button>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Template</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Step 2: Product Photos */}
      <div className="p-4 border-b border-slate-200/80">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.09em] text-slate-500">
            2 · Product Photos
          </h2>
          {productCount > 0 && (
            <span className="text-[11px] font-mono font-semibold text-slate-700 tabular-nums">
              {matchedPhotoCount}/{productCount}
            </span>
          )}
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setImageDragActive(true);
          }}
          onDragLeave={() => setImageDragActive(false)}
          onDrop={handleImageDrop}
          className={`rounded-xl border border-dashed p-3 transition-colors ${
            imageDragActive
              ? 'border-blue-500 bg-blue-50/60'
              : 'border-slate-300 bg-slate-50/50'
          }`}
        >
          <p className="text-[11.5px] text-slate-600 leading-snug mb-2.5">
            Match images by filename from a folder, pick multiple files, or hover any card to replace directly.
          </p>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-semibold text-slate-800 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Folder</span>
            </button>
            <button
              type="button"
              onClick={() => multiImageInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-semibold text-slate-700 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Images</span>
            </button>
          </div>

          <input
            ref={folderInputRef}
            type="file"
            accept="image/*"
            multiple
            // @ts-expect-error webkitdirectory is standard in modern browsers for folder upload
            webkitdirectory=""
            directory=""
            className="sr-only"
            onChange={(e) => {
              if (e.target.files?.length) onUploadImageFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={multiImageInputRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => {
              if (e.target.files?.length) onUploadImageFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        {productCount > 0 && (
          <div className="mt-3">
            <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${photoCoveragePct}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
              <span className="tabular-nums">
                {photoCoveragePct}% matched
                {folderImageCount > 0 ? ` · ${folderImageCount} loaded` : ''}
              </span>
              {missingPhotoCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenMissingPhotos}
                  className="font-semibold text-amber-600 hover:underline cursor-pointer tabular-nums"
                >
                  Fix {missingPhotoCount} missing
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Step 3: Catalog Theme & Layout */}
      <div className="p-4 border-b border-slate-200/80 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.09em] text-slate-500">
            3 · Catalog Palette & Style
          </h2>
          <Palette className="w-3.5 h-3.5 text-slate-400" />
        </div>

        {/* 4 Curated Print Color Themes */}
        <div className="grid grid-cols-2 gap-2">
          {CATALOG_THEMES.map((theme) => {
            const active = settings.catalogTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onUpdateSettings({ catalogTheme: theme.id })}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center border border-black/10"
                  style={{ backgroundColor: theme.primary }}
                >
                  {active && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                </span>
                <span className="text-[11.5px] font-semibold text-slate-800 truncate">
                  {theme.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Currency
            </label>
            <input
              type="text"
              value={settings.currency}
              onChange={(e) => onUpdateSettings({ currency: e.target.value })}
              maxLength={4}
              className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] font-mono text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Offer Label
            </label>
            <input
              type="text"
              value={settings.offerBadgeText}
              onChange={(e) => onUpdateSettings({ offerBadgeText: e.target.value })}
              placeholder="SPECIAL PRICE"
              className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[12px] text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        <div className="space-y-2 pt-0.5">
          <label className="flex items-center justify-between gap-2 text-[12.5px] text-slate-700 cursor-pointer">
            <span>Show category on card</span>
            <input
              type="checkbox"
              checked={settings.showCategoryOnCard}
              onChange={(e) => onUpdateSettings({ showCategoryOnCard: e.target.checked })}
              className="h-4 w-4 rounded accent-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-[12.5px] text-slate-700 cursor-pointer">
            <span>Show discount badge</span>
            <input
              type="checkbox"
              checked={settings.showOfferBadge}
              onChange={(e) => onUpdateSettings({ showOfferBadge: e.target.checked })}
              className="h-4 w-4 rounded accent-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-[12.5px] text-slate-700 cursor-pointer">
            <span>Include category covers</span>
            <input
              type="checkbox"
              checked={settings.includeCategoryCovers}
              onChange={(e) => onUpdateSettings({ includeCategoryCovers: e.target.checked })}
              className="h-4 w-4 rounded accent-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-[12.5px] text-slate-700 cursor-pointer">
            <span>Spotlight odd combo card</span>
            <input
              type="checkbox"
              checked={settings.spotlightOddCombo}
              onChange={(e) => onUpdateSettings({ spotlightOddCombo: e.target.checked })}
              className="h-4 w-4 rounded accent-blue-600 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Step 4: Output & Export */}
      <div className="p-4 mt-auto space-y-2 bg-slate-50/70">
        <button
          type="button"
          onClick={onExportPdf}
          disabled={productCount === 0}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[13px] font-semibold transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4 shrink-0" />
          <span>Print / Save A4 PDF</span>
        </button>

        {productCount > 0 && (
          <button
            type="button"
            onClick={onExportExcel}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-[12.5px] font-semibold transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 rotate-180 shrink-0 text-slate-500" />
            <span>Export Updated .xlsx</span>
          </button>
        )}

        <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Images className="w-3 h-3" />
            A4 Portrait · 3-col flow
          </span>
          <span className="font-mono">Up to 24 / pg</span>
        </div>
      </div>
    </aside>
  );
};
