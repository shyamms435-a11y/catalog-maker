import React from 'react';
import {
  Download,
  FileSpreadsheet,
  LayoutGrid,
  Printer,
  Settings2,
  Sparkles,
  TableProperties,
} from 'lucide-react';
import { OFFICIAL_LOGO_PATH, WorkspaceView } from '../types/catalog';

interface TopBarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  productCount: number;
  pageCount: number;
  missingPhotoCount: number;
  onExportPdf: () => void;
  onDownloadTemplate: () => void;
  isShyamJrOpen: boolean;
  onToggleShyamJr: () => void;
}

const NAV_ITEMS: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'preview', label: 'Page Preview', icon: LayoutGrid },
  { id: 'products', label: 'Products', icon: TableProperties },
  { id: 'import', label: 'Import & Map', icon: FileSpreadsheet },
  { id: 'print', label: 'Print Setup', icon: Settings2 },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  productCount,
  pageCount,
  missingPhotoCount,
  onExportPdf,
  onDownloadTemplate,
  isShyamJrOpen,
  onToggleShyamJr,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 h-15 bg-[#0f172a] border-b border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4 text-white">
      {/* Zone 1: Brand Identity */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={() => onSelectView('preview')}
          className="flex items-center gap-3 text-left focus:outline-none group cursor-pointer"
        >
          <span className="bg-white rounded-lg px-2 py-1 flex items-center justify-center shadow-xs shrink-0">
            <img
              src={OFFICIAL_LOGO_PATH}
              alt="NutriStaples"
              className="h-6 w-auto object-contain"
            />
          </span>
          <div className="hidden sm:flex flex-col leading-tight">
            <span className="text-[14px] font-bold tracking-tight text-white">
              Catalog Studio
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              Created by Shyam
            </span>
          </div>
        </button>
      </div>

      {/* Zone 2: Single-Row Workspace Navigation */}
      <nav aria-label="Workspace views" className="flex items-center gap-1 overflow-x-auto">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectView(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-800 text-white ring-1 ring-slate-700'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
              <span>{label}</span>
              {id === 'products' && productCount > 0 && (
                <span className="ml-0.5 text-[11px] font-mono text-slate-400 tabular-nums">
                  {productCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Context + Primary Actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="hidden xl:flex items-center gap-2 text-[12px] text-slate-400 tabular-nums mr-1">
          <span>
            {pageCount} A4 {pageCount === 1 ? 'page' : 'pages'}
          </span>
          {missingPhotoCount > 0 && productCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-400 font-medium">
                {missingPhotoCount} missing {missingPhotoCount === 1 ? 'photo' : 'photos'}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleShyamJr}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
            isShyamJrOpen
              ? 'bg-blue-600/25 border-blue-400 text-white'
              : 'border-slate-700 bg-slate-800/90 text-slate-100 hover:bg-slate-800 hover:border-blue-500/70'
          }`}
          title="Open Shyam Jr AI Assistant"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span>Shyam Jr</span>
        </button>

        <button
          type="button"
          onClick={onDownloadTemplate}
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 text-slate-200 text-[13px] font-semibold hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Template</span>
        </button>

        <button
          type="button"
          onClick={onExportPdf}
          disabled={productCount === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-[13px] font-semibold hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 transition-colors cursor-pointer shadow-xs"
        >
          <Printer className="w-3.5 h-3.5 shrink-0" />
          <span>Export PDF</span>
        </button>
      </div>
    </header>
  );
};
