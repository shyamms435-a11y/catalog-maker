import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderOpen,
  ImagePlus,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  ColumnMapping,
  DEFAULT_COLUMN_MAPPING,
  DetectedColumn,
  WorkbookInfo,
} from '../types/catalog';

interface ImportMappingViewProps {
  workbookInfo: WorkbookInfo | null;
  mapping: ColumnMapping;
  folderImageCount: number;
  isLoadingWorkbook: boolean;
  onUploadExcel: (file: File) => void;
  onUploadImageFiles: (files: FileList) => void;
  onChangeSheet: (sheetIndex: number) => void;
  onApplyMapping: (nextMapping: ColumnMapping) => void;
  onDownloadTemplate: () => void;
  onLoadSample: () => void;
}

interface ColumnPickerProps {
  label: string;
  value: string;
  detectedColumns: DetectedColumn[];
  onChange: (letter: string) => void;
  placeholder?: string;
}

const ColumnPicker: React.FC<ColumnPickerProps> = ({
  label,
  value,
  detectedColumns,
  onChange,
  placeholder = 'None',
}) => {
  if (detectedColumns.length > 0) {
    return (
      <div>
        <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
          {label}
        </label>
        <select
          value={value.toUpperCase()}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[12.5px] text-slate-900 focus:outline-none focus:border-blue-600 cursor-pointer"
        >
          <option value="">{placeholder}</option>
          {detectedColumns.map((col) => (
            <option key={col.letter} value={col.letter}>
              {col.letter} — {col.header}
              {col.sampleValue ? ` (e.g. ${col.sampleValue.slice(0, 18)})` : ''}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div>
      <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2))}
        placeholder="e.g. A"
        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] font-mono text-slate-900 focus:outline-none focus:border-blue-600"
      />
    </div>
  );
};

export const ImportMappingView: React.FC<ImportMappingViewProps> = ({
  workbookInfo,
  mapping,
  folderImageCount,
  isLoadingWorkbook,
  onUploadExcel,
  onUploadImageFiles,
  onChangeSheet,
  onApplyMapping,
  onDownloadTemplate,
  onLoadSample,
}) => {
  const [draft, setDraft] = useState<ColumnMapping>(mapping);
  const [dragActive, setDragActive] = useState(false);

  const excelInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setDraft(mapping);
  }, [mapping]);

  const detectedCols = workbookInfo?.detectedColumns ?? [];

  const updateField = <K extends keyof ColumnMapping>(key: K, value: ColumnMapping[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 lg:px-6 py-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-slate-900">
            Import Workbook & Column Mapping
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Catalog Studio auto-detects standard column headers and extracts images embedded inside Excel cells.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-[13px] font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Download Example Template</span>
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-blue-700 text-[13px] font-semibold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Load Sample Data</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: File Upload & Sheet Selector */}
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-[14px] font-bold text-slate-900 mb-1">
              1. Excel Workbook (.xlsx / .xlsm)
            </h2>
            <p className="text-[12.5px] text-slate-500 mb-4">
              Keep column headers in Row 1 (or adjust Header Row on the right).
            </p>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const file = e.dataTransfer.files?.[0];
                if (file) onUploadExcel(file);
              }}
              onClick={() => excelInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') excelInputRef.current?.click();
              }}
              className={`rounded-xl border border-dashed p-6 text-center transition-colors cursor-pointer ${
                dragActive
                  ? 'border-blue-500 bg-blue-50/70'
                  : 'border-slate-300 bg-slate-50/70 hover:border-blue-500 hover:bg-blue-50/35'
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
              <div className="w-10 h-10 rounded-xl bg-slate-900 text-white mx-auto flex items-center justify-center mb-3">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <p className="text-[14px] font-semibold text-slate-900">
                {isLoadingWorkbook ? 'Parsing Excel workbook...' : 'Drop Excel file here or click to browse'}
              </p>
              <p className="text-[12px] text-slate-500 mt-1">
                Processed locally in your browser · Nothing leaves your device
              </p>
            </div>

            {workbookInfo && (
              <div className="mt-4 pt-4 border-t border-slate-200/80 space-y-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-slate-900 truncate">
                      {workbookInfo.fileName}
                    </p>
                    <p className="text-[12px] text-slate-500 tabular-nums">
                      {workbookInfo.rowCount} products imported · {workbookInfo.embeddedImageCount}{' '}
                      embedded photos extracted
                      {workbookInfo.autoDetectedMapping ? ' · Headers auto-detected' : ''}
                    </p>
                  </div>
                </div>

                {workbookInfo.sheetNames.length > 1 && (
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                      Worksheet Tab
                    </label>
                    <select
                      value={workbookInfo.activeSheetIndex}
                      onChange={(e) => onChangeSheet(Number(e.target.value))}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-[13px] font-medium text-slate-900 focus:outline-none focus:border-blue-600 cursor-pointer"
                    >
                      {workbookInfo.sheetNames.map((name, idx) => (
                        <option key={name} value={idx}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-[14px] font-bold text-slate-900">
                2. External Product Image Folder
              </h2>
              {folderImageCount > 0 && (
                <span className="text-[12px] font-mono font-semibold text-blue-600 tabular-nums">
                  {folderImageCount} loaded
                </span>
              )}
            </div>
            <p className="text-[12.5px] text-slate-500 mb-4">
              If your Excel sheet lists filenames (like <span className="font-mono text-slate-700">ballar.jpg</span>), select the folder containing those images to match them automatically.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[13px] font-semibold text-slate-800 cursor-pointer"
              >
                <FolderOpen className="w-4 h-4 text-blue-600" />
                <span>Choose Folder</span>
              </button>
              <button
                type="button"
                onClick={() => filesInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[13px] font-semibold text-slate-700 cursor-pointer"
              >
                <ImagePlus className="w-4 h-4 text-slate-500" />
                <span>Select Files</span>
              </button>
            </div>

            <input
              ref={folderInputRef}
              type="file"
              accept="image/*"
              multiple
              // @ts-expect-error webkitdirectory supported by modern browsers
              webkitdirectory=""
              directory=""
              className="sr-only"
              onChange={(e) => {
                if (e.target.files?.length) onUploadImageFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={filesInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                if (e.target.files?.length) onUploadImageFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </section>
        </div>

        {/* Right Column: Column Mapping */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
            <div>
              <h2 className="text-[14px] font-bold text-slate-900">
                3. Column Mapping
              </h2>
              <p className="text-[12.5px] text-slate-500 mt-0.5">
                {detectedCols.length > 0
                  ? 'Select columns from your loaded sheet, then click Apply Mapping.'
                  : 'Upload a workbook to pick from live column headers, or preset column letters below.'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDraft(DEFAULT_COLUMN_MAPPING)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[12px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={() => onApplyMapping(draft)}
                disabled={!workbookInfo}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[12.5px] font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Apply Mapping</span>
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-5">
            {/* Core Product Columns */}
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 mb-2.5">
                Core Product Fields
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                    Header Row #
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    value={draft.headerRow}
                    onChange={(e) => updateField('headerRow', Math.max(1, Number(e.target.value) || 1))}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] font-mono text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <ColumnPicker
                  label="Category Column"
                  value={draft.catCol}
                  detectedColumns={detectedCols}
                  onChange={(v) => updateField('catCol', v)}
                />
                <ColumnPicker
                  label="Product Name Column"
                  value={draft.nameCol}
                  detectedColumns={detectedCols}
                  onChange={(v) => updateField('nameCol', v)}
                />
                <ColumnPicker
                  label="Image Filename Column"
                  value={draft.imgCol}
                  detectedColumns={detectedCols}
                  onChange={(v) => updateField('imgCol', v)}
                />
                <ColumnPicker
                  label="SKU Column (optional)"
                  value={draft.skuCol}
                  detectedColumns={detectedCols}
                  onChange={(v) => updateField('skuCol', v)}
                />
                <ColumnPicker
                  label="Description (optional)"
                  value={draft.descCol}
                  detectedColumns={detectedCols}
                  onChange={(v) => updateField('descCol', v)}
                />
              </div>
            </div>

            {/* Pack Size Pricing Tiers */}
            <div className="pt-4 border-t border-slate-200/80">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 mb-2.5">
                Pack Size Tiers (Up to 3 per Product Card)
              </h3>
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <ColumnPicker
                    label="Qty 1"
                    value={draft.qtyCol1}
                    detectedColumns={detectedCols}
                    onChange={(v) => updateField('qtyCol1', v)}
                  />
                  <ColumnPicker
                    label="Price 1"
                    value={draft.tierPriceCol1}
                    detectedColumns={detectedCols}
                    onChange={(v) => updateField('tierPriceCol1', v)}
                  />
                  <ColumnPicker
                    label="MRP 1"
                    value={draft.tierMrpCol1}
                    detectedColumns={detectedCols}
                    onChange={(v) => updateField('tierMrpCol1', v)}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <ColumnPicker
                    label="Qty 2"
                    value={draft.qtyCol2}
                    detectedColumns={detectedCols}
                    onChange={(v) => updateField('qtyCol2', v)}
                  />
                  <ColumnPicker
                    label="Price 2"
                    value={draft.tierPriceCol2}
                    detectedColumns={detectedCols}
                    onChange={(v) => updateField('tierPriceCol2', v)}
                  />
                  <ColumnPicker
                    label="MRP 2"
                    value={draft.tierMrpCol2}
                    detectedColumns={detectedCols}
                    onChange={(v) => updateField('tierMrpCol2', v)}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <ColumnPicker
                    label="Qty 3"
                    value={draft.qtyCol3}
                    detectedColumns={detectedCols}
                    onChange={(v) => updateField('qtyCol3', v)}
                  />
                  <ColumnPicker
                    label="Price 3"
                    value={draft.tierPriceCol3}
                    detectedColumns={detectedCols}
                    onChange={(v) => updateField('tierPriceCol3', v)}
                  />
                  <ColumnPicker
                    label="MRP 3"
                    value={draft.tierMrpCol3}
                    detectedColumns={detectedCols}
                    onChange={(v) => updateField('tierMrpCol3', v)}
                  />
                </div>
              </div>
            </div>

            {/* Single Price Fallback */}
            <div className="pt-4 border-t border-slate-200/80">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 mb-2.5">
                Single-Price Fallback (Used when Pack Tiers are blank)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ColumnPicker
                  label="Selling Price Column"
                  value={draft.priceCol}
                  detectedColumns={detectedCols}
                  onChange={(v) => updateField('priceCol', v)}
                />
                <ColumnPicker
                  label="MRP Column"
                  value={draft.mrpCol}
                  detectedColumns={detectedCols}
                  onChange={(v) => updateField('mrpCol', v)}
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
