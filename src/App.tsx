import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Grid2x2,
  Maximize2,
  Plus,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { CatalogPage } from './components/CatalogPage';
import { ImportMappingView } from './components/ImportMappingView';
import { InspectorSidebar } from './components/InspectorSidebar';
import { AddCategoryModal, ProductEditorModal } from './components/Modals';
import { PrintSetupView } from './components/PrintSetupView';
import { ProductManagerTable } from './components/ProductManagerTable';
import { ShyamJrDrawer } from './components/ShyamJrDrawer';
import { TopBar } from './components/TopBar';
import { createSampleProducts } from './data/sampleCatalog';
import {
  BrandFilter,
  CatalogSettings,
  ColumnMapping,
  DEFAULT_CATALOG_SETTINGS,
  DEFAULT_COLUMN_MAPPING,
  Product,
  ToastNotice,
  WorkbookInfo,
  WorkspaceView,
} from './types/catalog';
import {
  ShyamJrApiResponse,
  ShyamJrCatalogContext,
  ShyamJrChatMessage,
} from './types/shyamJr';
import {
  applyFolderImageMatches,
  downloadExampleTemplate,
  exportCatalogToExcel,
  parseWorkbookBuffer,
} from './utils/excelService';
import {
  buildCatalogPages,
  getCategoryBrand,
  getOrderedCategories,
  isComboCategory,
  normCategory,
} from './utils/pagination';
import { executeShyamJrActions } from './utils/shyamJrExecutor';

type ZoomMode = 'fit' | 0.75 | 1;

const A4_WIDTH = 794;
const A4_HEIGHT = 1123;

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('preview');
  const [products, setProducts] = useState<Product[]>([]);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [activeBrand, setActiveBrand] = useState<BrandFilter>('all');
  const [activeCategory, setActiveCategory] = useState<string>('__ALL__');
  const [pageIndex, setPageIndex] = useState<number>(0);

  const [workbookBuffer, setWorkbookBuffer] = useState<ArrayBuffer | null>(null);
  const [workbookInfo, setWorkbookInfo] = useState<WorkbookInfo | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>(DEFAULT_COLUMN_MAPPING);
  const [folderImages, setFolderImages] = useState<Map<string, string>>(new Map());
  const [isLoadingWorkbook, setIsLoadingWorkbook] = useState(false);

  const [settings, setSettings] = useState<CatalogSettings>(() => {
    try {
      const savedLogo = localStorage.getItem('catalog_studio_spdf_logo');
      const savedStyle = localStorage.getItem('catalog_studio_spdf_logo_style');
      return {
        ...DEFAULT_CATALOG_SETTINGS,
        spdfLogoDataUrl: savedLogo || DEFAULT_CATALOG_SETTINGS.spdfLogoDataUrl,
        spdfLogoStyle:
          savedStyle === 'emblem' || savedStyle === 'full'
            ? savedStyle
            : DEFAULT_CATALOG_SETTINGS.spdfLogoStyle,
      };
    } catch {
      return DEFAULT_CATALOG_SETTINGS;
    }
  });
  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit');
  const [overviewGrid, setOverviewGrid] = useState(false);
  const [containerWidth, setContainerWidth] = useState<number>(860);

  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [productsMissingFilterSeed, setProductsMissingFilterSeed] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const [shyamJrOpen, setShyamJrOpen] = useState(false);
  const [shyamJrMessages, setShyamJrMessages] = useState<ShyamJrChatMessage[]>([]);
  const [shyamJrThinking, setShyamJrThinking] = useState(false);
  const shyamJrUndoRef = useRef<
    Map<
      string,
      {
        products: Product[];
        customCategories: string[];
        settings: CatalogSettings;
      }
    >
  >(new Map());

  const previewViewportRef = useRef<HTMLDivElement>(null);
  const heroUploadRef = useRef<HTMLInputElement>(null);

  const pushToast = useCallback(
    (
      message: string,
      tone: ToastNotice['tone'] = 'info',
      action?: { label: string; onClick: () => void },
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, message, tone, actionLabel: action?.label, onAction: action?.onClick },
      ]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, action ? 6000 : 4200);
    },
    [],
  );

  useEffect(() => {
    try {
      if (settings.spdfLogoDataUrl) {
        localStorage.setItem('catalog_studio_spdf_logo', settings.spdfLogoDataUrl);
      } else {
        localStorage.removeItem('catalog_studio_spdf_logo');
      }
      localStorage.setItem('catalog_studio_spdf_logo_style', settings.spdfLogoStyle);
    } catch {
      // Ignore storage quota errors for very large logos
    }
  }, [settings.spdfLogoDataUrl, settings.spdfLogoStyle]);

  useEffect(() => {
    const el = previewViewportRef.current;
    if (!el) return;
    const updateSize = () => {
      setContainerWidth(el.clientWidth);
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeView]);

  const orderedCategories = useMemo(
    () => getOrderedCategories(products, customCategories),
    [products, customCategories],
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const k = normCategory(p.category);
      if (k) map.set(k, (map.get(k) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const previewPages = useMemo(
    () =>
      buildCatalogPages(
        products,
        orderedCategories,
        activeCategory,
        settings.includeCategoryCovers,
        settings.comboCategoryOverrides,
        settings.brandCategoryOverrides,
        activeBrand,
      ),
    [
      products,
      orderedCategories,
      activeCategory,
      settings.includeCategoryCovers,
      settings.comboCategoryOverrides,
      settings.brandCategoryOverrides,
      activeBrand,
    ],
  );

  const allCatalogPages = useMemo(
    () =>
      buildCatalogPages(
        products,
        orderedCategories,
        '__ALL__',
        settings.includeCategoryCovers,
        settings.comboCategoryOverrides,
        settings.brandCategoryOverrides,
        'all',
      ),
    [
      products,
      orderedCategories,
      settings.includeCategoryCovers,
      settings.comboCategoryOverrides,
      settings.brandCategoryOverrides,
    ],
  );

  const spdfCatalogPages = useMemo(
    () =>
      buildCatalogPages(
        products,
        orderedCategories,
        '__ALL__',
        settings.includeCategoryCovers,
        settings.comboCategoryOverrides,
        settings.brandCategoryOverrides,
        'spdf',
      ),
    [
      products,
      orderedCategories,
      settings.includeCategoryCovers,
      settings.comboCategoryOverrides,
      settings.brandCategoryOverrides,
    ],
  );

  const nutristaplesCatalogPages = useMemo(
    () =>
      buildCatalogPages(
        products,
        orderedCategories,
        '__ALL__',
        settings.includeCategoryCovers,
        settings.comboCategoryOverrides,
        settings.brandCategoryOverrides,
        'nutristaples',
      ),
    [
      products,
      orderedCategories,
      settings.includeCategoryCovers,
      settings.comboCategoryOverrides,
      settings.brandCategoryOverrides,
    ],
  );

  const printPages = useMemo(() => {
    if (settings.exportScope === 'spdf') return spdfCatalogPages;
    if (settings.exportScope === 'nutristaples') return nutristaplesCatalogPages;
    if (settings.exportScope === 'active') return previewPages;
    return allCatalogPages;
  }, [
    settings.exportScope,
    spdfCatalogPages,
    nutristaplesCatalogPages,
    previewPages,
    allCatalogPages,
  ]);

  const brandProductCounts = useMemo(() => {
    let spdf = 0;
    let nutristaples = 0;
    for (const p of products) {
      const b = getCategoryBrand(
        p.category,
        settings.brandCategoryOverrides,
        settings.comboCategoryOverrides,
      );
      if (b === 'spdf') spdf += 1;
      else nutristaples += 1;
    }
    return { spdf, nutristaples };
  }, [products, settings.brandCategoryOverrides, settings.comboCategoryOverrides]);

  const matchedPhotoCount = useMemo(
    () => products.filter((p) => Boolean(p.image)).length,
    [products],
  );
  const missingPhotoCount = products.length - matchedPhotoCount;

  useEffect(() => {
    if (previewPages.length === 0) {
      setPageIndex(0);
    } else if (pageIndex >= previewPages.length) {
      setPageIndex(previewPages.length - 1);
    }
  }, [previewPages.length, pageIndex]);

  useEffect(() => {
    if (activeView !== 'preview' || showAddCategoryModal || showProductModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        setPageIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        setPageIndex((i) => Math.min(Math.max(0, previewPages.length - 1), i + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, previewPages.length, showAddCategoryModal, showProductModal]);

  const runWorkbookParse = useCallback(
    async (
      buffer: ArrayBuffer,
      fileName: string,
      sheetIdx: number,
      targetMapping: ColumnMapping,
      autoDetect: boolean,
    ) => {
      setIsLoadingWorkbook(true);
      try {
        const result = await parseWorkbookBuffer(
          buffer,
          fileName,
          sheetIdx,
          targetMapping,
          autoDetect,
        );

        let finalProducts = result.products;
        if (folderImages.size > 0) {
          finalProducts = applyFolderImageMatches(finalProducts, folderImages).products;
        }

        setProducts(finalProducts);
        setWorkbookInfo(result.workbookInfo);
        setMapping(result.resolvedMapping);
        setActiveCategory('__ALL__');
        setPageIndex(0);

        pushToast(
          `Loaded ${finalProducts.length} products from ${fileName}${
            result.workbookInfo.embeddedImageCount > 0
              ? ` (${result.workbookInfo.embeddedImageCount} embedded photos extracted)`
              : ''
          }.`,
          'success',
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to parse Excel workbook.';
        pushToast(msg, 'error');
      } finally {
        setIsLoadingWorkbook(false);
      }
    },
    [folderImages, pushToast],
  );

  const handleUploadExcel = useCallback(
    async (file: File) => {
      if (!/\.(xlsx|xlsm)$/i.test(file.name)) {
        pushToast('Please select a valid .xlsx or .xlsm Excel workbook.', 'warning');
        return;
      }
      const buffer = await file.arrayBuffer();
      setWorkbookBuffer(buffer);
      await runWorkbookParse(buffer, file.name, 0, mapping, true);
    },
    [mapping, pushToast, runWorkbookParse],
  );

  const handleChangeSheet = useCallback(
    async (sheetIdx: number) => {
      if (!workbookBuffer || !workbookInfo) return;
      await runWorkbookParse(workbookBuffer, workbookInfo.fileName, sheetIdx, mapping, true);
    },
    [workbookBuffer, workbookInfo, mapping, runWorkbookParse],
  );

  const handleApplyMapping = useCallback(
    async (nextMapping: ColumnMapping) => {
      setMapping(nextMapping);
      if (!workbookBuffer || !workbookInfo) {
        pushToast('Column mapping saved. Upload an Excel workbook to import.', 'info');
        return;
      }
      await runWorkbookParse(
        workbookBuffer,
        workbookInfo.fileName,
        workbookInfo.activeSheetIndex,
        nextMapping,
        false,
      );
    },
    [workbookBuffer, workbookInfo, pushToast, runWorkbookParse],
  );

  const handleUploadImageFiles = useCallback(
    async (fileList: FileList) => {
      const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
      if (files.length === 0) {
        pushToast('No image files were found in your selection.', 'warning');
        return;
      }

      const nextMap = new Map(folderImages);
      await Promise.all(
        files.map(
          (file) =>
            new Promise<void>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === 'string') {
                  nextMap.set(file.name.toLowerCase(), reader.result);
                }
                resolve();
              };
              reader.onerror = () => resolve();
              reader.readAsDataURL(file);
            }),
        ),
      );

      setFolderImages(nextMap);

      setProducts((prev) => {
        const { products: updated, matchedCount } = applyFolderImageMatches(prev, nextMap);
        pushToast(
          `Loaded ${files.length} image ${files.length === 1 ? 'file' : 'files'}${
            prev.length > 0 ? ` · matched ${matchedCount} catalog products` : ''
          }.`,
          'success',
        );
        return updated;
      });
    },
    [folderImages, pushToast],
  );

  const handleUploadSinglePhoto = useCallback(
    (productId: string, file: File) => {
      if (!file.type.startsWith('image/')) {
        pushToast('Please select a valid image file.', 'warning');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const dataUrl = reader.result;
        setProducts((prev) =>
          prev.map((p) =>
            p.id === productId
              ? {
                  ...p,
                  image: dataUrl,
                  imageSource: 'manual',
                  imageSourceName: file.name,
                }
              : p,
          ),
        );
        pushToast(`Updated photo (${file.name}).`, 'success');
      };
      reader.readAsDataURL(file);
    },
    [pushToast],
  );

  const handleUploadSpdfLogo = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        pushToast('Please select a valid image file (PNG, JPG, WebP, or SVG).', 'warning');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const dataUrl = reader.result;
        setSettings((prev) => ({
          ...prev,
          spdfLogoDataUrl: dataUrl,
        }));
        pushToast(`Uploaded Sri Pandurangan Divine Fresh logo (${file.name}).`, 'success');
      };
      reader.readAsDataURL(file);
    },
    [pushToast],
  );

  const handleRemoveSpdfLogo = useCallback(() => {
    setSettings((prev) => ({ ...prev, spdfLogoDataUrl: null }));
    pushToast('Removed uploaded logo and restored default header.', 'info');
  }, [pushToast]);

  const handleToggleSpdfLogoStyle = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      spdfLogoStyle: prev.spdfLogoStyle === 'emblem' ? 'full' : 'emblem',
    }));
  }, []);

  const handleLoadSample = useCallback(() => {
    const sample = createSampleProducts();
    setProducts(sample);
    setWorkbookInfo(null);
    setWorkbookBuffer(null);
    setActiveBrand('all');
    setActiveCategory('__ALL__');
    setPageIndex(0);
    setActiveView('preview');
    pushToast(
      `Loaded ${sample.length} sample products across Sri Pandurangan Divine Fresh & NutriStaples™.`,
      'success',
    );
  }, [pushToast]);

  const handleDownloadTemplate = useCallback(async () => {
    try {
      await downloadExampleTemplate();
      pushToast('Downloaded Catalog_Studio_Example_Excel_Template.xlsx', 'success');
    } catch {
      pushToast('Could not generate the example Excel template.', 'error');
    }
  }, [pushToast]);

  const handleExportExcel = useCallback(async () => {
    if (!products.length) return;
    try {
      await exportCatalogToExcel(products);
      pushToast('Exported updated catalog to Excel (.xlsx).', 'success');
    } catch {
      pushToast('Could not export catalog workbook.', 'error');
    }
  }, [products, pushToast]);

  const handleExportPdf = useCallback(() => {
    if (!products.length) {
      pushToast('Load a workbook or sample catalog before exporting PDF.', 'warning');
      return;
    }
    window.print();
  }, [products.length, pushToast]);

  const handleAddCategory = useCallback(
    (name: string) => {
      const exists = orderedCategories.some((c) => normCategory(c) === normCategory(name));
      if (!exists) {
        setCustomCategories((prev) => [...prev, name]);
      }
      setActiveCategory(name);
      setPageIndex(0);
      pushToast(`Category "${name}" added.`, 'success');
    },
    [orderedCategories, pushToast],
  );

  const handleSaveProduct = useCallback(
    (saved: Product, isNew: boolean) => {
      setProducts((prev) =>
        isNew ? [...prev, saved] : prev.map((p) => (p.id === saved.id ? saved : p)),
      );
      if (saved.category) {
        const exists = orderedCategories.some(
          (c) => normCategory(c) === normCategory(saved.category),
        );
        if (!exists) setCustomCategories((prev) => [...prev, saved.category]);
      }
      pushToast(isNew ? `Added "${saved.name}".` : `Saved "${saved.name}".`, 'success');
    },
    [orderedCategories, pushToast],
  );

  const handleDeleteProduct = useCallback(
    (productId: string) => {
      const targetIndex = products.findIndex((p) => p.id === productId);
      if (targetIndex < 0) return;
      const removed = products[targetIndex];
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      pushToast(`Removed "${removed.name}".`, 'info', {
        label: 'Undo',
        onClick: () => {
          setProducts((prev) => {
            if (prev.some((p) => p.id === removed.id)) return prev;
            const next = [...prev];
            next.splice(Math.min(targetIndex, next.length), 0, removed);
            return next;
          });
        },
      });
    },
    [products, pushToast],
  );

  const handleSendShyamJrMessage = useCallback(
    async (text: string) => {
      const userMsg: ShyamJrChatMessage = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text,
        timestamp: Date.now(),
      };

      const nextHistory = [...shyamJrMessages, userMsg];
      setShyamJrMessages(nextHistory);
      setShyamJrThinking(true);

      const snapshotBefore = {
        products: products.map((p) => ({ ...p, tiers: p.tiers.map((t) => ({ ...t })) })),
        customCategories: [...customCategories],
        settings: {
          ...settings,
          comboCategoryOverrides: { ...settings.comboCategoryOverrides },
          brandCategoryOverrides: { ...settings.brandCategoryOverrides },
        },
      };

      const catalogContext: ShyamJrCatalogContext = {
        activeView,
        activeBrand,
        activeCategory,
        totalProducts: products.length,
        categories: orderedCategories.map((cat) => ({
          name: cat,
          brand: getCategoryBrand(
            cat,
            settings.brandCategoryOverrides,
            settings.comboCategoryOverrides,
          ),
          isCombo: isComboCategory(cat, settings.comboCategoryOverrides),
          count: categoryCounts.get(normCategory(cat)) ?? 0,
        })),
        settings: {
          brandName: settings.brandName,
          brandParent: settings.brandParent,
          spdfBrandName: settings.spdfBrandName,
          spdfTagline: settings.spdfTagline,
          footerLeft: settings.footerLeft,
          footerRight: settings.footerRight,
          currency: settings.currency,
          catalogTheme: settings.catalogTheme,
          showCategoryOnCard: settings.showCategoryOnCard,
          showOfferBadge: settings.showOfferBadge,
          offerBadgeText: settings.offerBadgeText,
          includeCategoryCovers: settings.includeCategoryCovers,
          spotlightOddCombo: settings.spotlightOddCombo,
          exportScope: settings.exportScope,
        },
        products: products.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          brand: getCategoryBrand(
            p.category,
            settings.brandCategoryOverrides,
            settings.comboCategoryOverrides,
          ),
          price: p.price,
          mrp: p.mrp,
          tiers: p.tiers,
          description: p.description ?? '',
          sku: p.sku ?? '',
          hasImage: Boolean(p.image),
        })),
      };

      try {
        const historyPayload = nextHistory
          .filter((m) => !m.isError)
          .map((m) => {
            const summaryLine =
              m.actionResults && m.actionResults.length > 0
                ? `\n[Actions taken: ${m.actionResults.map((r) => r.summary).join('; ')}]`
                : '';
            return {
              role: m.role,
              text: `${m.text}${summaryLine}`.trim(),
            };
          });

        const res = await fetch('/api/shyam-jr', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: historyPayload,
            catalogContext,
          }),
        });

        const data = (await res.json()) as ShyamJrApiResponse;
        if (!res.ok || data.error) {
          throw new Error(data.error || `Request failed (${res.status})`);
        }

        const actions = Array.isArray(data.actions) ? data.actions : [];
        let replyText = (data.reply || '').trim();
        let actionResults = undefined;
        let canUndo = false;
        const assistantId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

        if (actions.length > 0) {
          const exec = executeShyamJrActions(
            actions,
            products,
            customCategories,
            settings,
          );
          actionResults = exec.results;

          if (exec.mutated) {
            shyamJrUndoRef.current.set(assistantId, snapshotBefore);
            canUndo = true;
            setProducts(exec.nextProducts);
            setCustomCategories(exec.nextCustomCategories);
            setSettings(exec.nextSettings);
          }

          if (exec.sideEffects.loadSample) {
            shyamJrUndoRef.current.set(assistantId, snapshotBefore);
            canUndo = true;
            handleLoadSample();
          }
          if (exec.sideEffects.navigateView) {
            setActiveView(exec.sideEffects.navigateView);
          }
          if (exec.sideEffects.navigateBrand) {
            setActiveBrand(exec.sideEffects.navigateBrand);
            setActiveCategory('__ALL__');
            setPageIndex(0);
          }
          if (exec.sideEffects.navigateCategory) {
            setActiveCategory(exec.sideEffects.navigateCategory);
            setPageIndex(0);
          }
          if (typeof exec.sideEffects.navigatePageIndex === 'number') {
            setOverviewGrid(false);
            setPageIndex(Math.max(0, exec.sideEffects.navigatePageIndex));
          }
          if (exec.sideEffects.exportFormat === 'pdf') {
            setTimeout(() => window.print(), 180);
          } else if (exec.sideEffects.exportFormat === 'excel') {
            const listToExport = exec.mutated ? exec.nextProducts : products;
            if (listToExport.length > 0) {
              exportCatalogToExcel(listToExport)
                .then(() => pushToast('Exported updated catalog to Excel (.xlsx).', 'success'))
                .catch(() => pushToast('Could not export catalog workbook.', 'error'));
            } else {
              pushToast('Add at least one product before exporting to Excel.', 'warning');
            }
          }

          if (!replyText) {
            const okCount = exec.results.filter((r) => r.ok).length;
            replyText =
              okCount > 0
                ? 'Done! Here is what I updated for you:'
                : 'I tried to run that, but nothing matched. Let me know if you want me to check a different item.';
          }
        } else if (!replyText) {
          replyText = 'How can I help with your catalog?';
        }

        const assistantMsg: ShyamJrChatMessage = {
          id: assistantId,
          role: 'assistant',
          text: replyText,
          timestamp: Date.now(),
          actionResults,
          canUndo,
        };
        setShyamJrMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Something went wrong.';
        setShyamJrMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: msg,
            timestamp: Date.now(),
            isError: true,
            retryPrompt: text,
          },
        ]);
      } finally {
        setShyamJrThinking(false);
      }
    },
    [
      shyamJrMessages,
      products,
      customCategories,
      settings,
      activeView,
      activeBrand,
      activeCategory,
      orderedCategories,
      categoryCounts,
      handleLoadSample,
      pushToast,
    ],
  );

  const handleUndoShyamJrMessage = useCallback(
    (messageId: string) => {
      const snap = shyamJrUndoRef.current.get(messageId);
      if (!snap) return;
      setProducts(snap.products);
      setCustomCategories(snap.customCategories);
      setSettings(snap.settings);
      shyamJrUndoRef.current.delete(messageId);
      setShyamJrMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, canUndo: false, undone: true } : m,
        ),
      );
      pushToast('Undid Shyam Jr’s last changes.', 'info');
    },
    [pushToast],
  );

  const effectiveScale = useMemo(() => {
    if (zoomMode !== 'fit') return zoomMode;
    const available = Math.max(300, containerWidth - 48);
    return Math.min(1, Number((available / A4_WIDTH).toFixed(3)));
  }, [zoomMode, containerWidth]);

  const currentPage = previewPages[pageIndex] ?? null;

  const allPopulatedCategories = useMemo(() => {
    if (products.length === 0) return orderedCategories.slice(0, 10);
    return orderedCategories.filter(
      (cat) =>
        (categoryCounts.get(normCategory(cat)) ?? 0) > 0 ||
        customCategories.some((c) => normCategory(c) === normCategory(cat)) ||
        normCategory(activeCategory) === normCategory(cat),
    );
  }, [orderedCategories, products.length, categoryCounts, customCategories, activeCategory]);

  const visibleCategoryTabs = useMemo(() => {
    if (activeBrand === 'all') return allPopulatedCategories;
    return allPopulatedCategories.filter(
      (cat) =>
        getCategoryBrand(
          cat,
          settings.brandCategoryOverrides,
          settings.comboCategoryOverrides,
        ) === activeBrand,
    );
  }, [
    allPopulatedCategories,
    activeBrand,
    settings.brandCategoryOverrides,
    settings.comboCategoryOverrides,
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f1f4f9] text-slate-900">
      {/* Top Executive Studio Bar */}
      <TopBar
        activeView={activeView}
        onSelectView={(view) => {
          if (view !== 'products') setProductsMissingFilterSeed(false);
          setActiveView(view);
        }}
        productCount={products.length}
        pageCount={allCatalogPages.length}
        missingPhotoCount={missingPhotoCount}
        onExportPdf={handleExportPdf}
        onDownloadTemplate={handleDownloadTemplate}
        isShyamJrOpen={shyamJrOpen}
        onToggleShyamJr={() => setShyamJrOpen((v) => !v)}
      />

      {/* Main Workspace Views */}
      <main className="no-print flex-1 flex flex-col">
        {activeView === 'preview' && (
          <div className="flex-1 flex flex-col lg:flex-row min-h-0">
            <InspectorSidebar
              workbookInfo={workbookInfo}
              productCount={products.length}
              matchedPhotoCount={matchedPhotoCount}
              missingPhotoCount={missingPhotoCount}
              folderImageCount={folderImages.size}
              settings={settings}
              isLoadingWorkbook={isLoadingWorkbook}
              onUploadExcel={handleUploadExcel}
              onUploadImageFiles={handleUploadImageFiles}
              onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
              onDownloadTemplate={handleDownloadTemplate}
              onExportExcel={handleExportExcel}
              onExportPdf={handleExportPdf}
              onLoadSample={handleLoadSample}
              onOpenMapping={() => setActiveView('import')}
              onOpenMissingPhotos={() => {
                setProductsMissingFilterSeed(true);
                setActiveView('products');
              }}
            />

            {/* Right A4 Drafting Stage */}
            <section className="flex-1 min-w-0 flex flex-col lg:h-[calc(100vh-60px)]">
              {/* Brand Division Switcher */}
              <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBrand('all');
                      setActiveCategory('__ALL__');
                      setPageIndex(0);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[12px] font-semibold transition-colors cursor-pointer tabular-nums ${
                      activeBrand === 'all'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All Brands ({products.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBrand('spdf');
                      setActiveCategory('__ALL__');
                      setPageIndex(0);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[12px] font-semibold transition-colors cursor-pointer tabular-nums ${
                      activeBrand === 'spdf'
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sri Pandurangan Divine Fresh ({brandProductCounts.spdf})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBrand('nutristaples');
                      setActiveCategory('__ALL__');
                      setPageIndex(0);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[12px] font-semibold transition-colors cursor-pointer tabular-nums ${
                      activeBrand === 'nutristaples'
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    NutriStaples™ ({brandProductCounts.nutristaples})
                  </button>
                </div>

                <span className="hidden xl:inline text-[11.5px] text-slate-500">
                  Fresh Produce → Sri Pandurangan Divine Fresh · Dry Staples, Oils, Ghee & Combos → NutriStaples™
                </span>
              </div>

              {/* Category Tab Strip */}
              <div className="bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('__ALL__');
                    setPageIndex(0);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                    activeCategory === '__ALL__'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                  }`}
                >
                  {activeBrand === 'spdf'
                    ? `All Fresh Produce (${brandProductCounts.spdf})`
                    : activeBrand === 'nutristaples'
                    ? `All NutriStaples (${brandProductCounts.nutristaples})`
                    : `All Categories (${products.length})`}
                </button>

                {visibleCategoryTabs.map((cat) => {
                  const count = categoryCounts.get(normCategory(cat)) ?? 0;
                  const isActive = normCategory(activeCategory) === normCategory(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat);
                        setPageIndex(0);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setShowAddCategoryModal(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 text-[12px] font-semibold text-blue-700 hover:bg-blue-50/60 hover:border-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Category</span>
                </button>
              </div>

              {/* Preview Controls Bar */}
              {products.length > 0 && (
                <div className="bg-white/90 border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-2 text-[12.5px] text-slate-500 tabular-nums">
                    <span className="font-semibold text-slate-900">
                      {activeCategory === '__ALL__' ? 'Complete Catalog' : activeCategory}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {previewPages.length === 0
                        ? '0 pages'
                        : `Page ${pageIndex + 1} of ${previewPages.length}`}
                    </span>
                    <span className="hidden sm:inline" aria-hidden="true">
                      ·
                    </span>
                    <span className="hidden sm:inline">Up to 24 / page · Continuous flow</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setOverviewGrid(false);
                          setZoomMode('fit');
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-semibold cursor-pointer ${
                          !overviewGrid && zoomMode === 'fit'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                        title="Fit page width"
                      >
                        <Maximize2 className="w-3 h-3" />
                        <span>Fit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOverviewGrid(false);
                          setZoomMode(0.75);
                        }}
                        className={`px-2 py-1 rounded-md text-[11.5px] font-mono font-semibold cursor-pointer ${
                          !overviewGrid && zoomMode === 0.75
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        75%
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOverviewGrid(false);
                          setZoomMode(1);
                        }}
                        className={`px-2 py-1 rounded-md text-[11.5px] font-mono font-semibold cursor-pointer ${
                          !overviewGrid && zoomMode === 1
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        100%
                      </button>
                      <button
                        type="button"
                        onClick={() => setOverviewGrid((v) => !v)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-semibold cursor-pointer ${
                          overviewGrid
                            ? 'bg-white text-blue-700 shadow-xs'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                        title="Toggle multi-page thumbnail grid"
                      >
                        {overviewGrid ? (
                          <Square className="w-3 h-3" />
                        ) : (
                          <Grid2x2 className="w-3 h-3" />
                        )}
                        <span className="hidden sm:inline">All Pages</span>
                      </button>
                    </div>

                    {!overviewGrid && previewPages.length > 0 && (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
                          disabled={pageIndex === 0}
                          className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 cursor-pointer"
                          title="Previous page (Left arrow)"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPageIndex((i) => Math.min(previewPages.length - 1, i + 1))
                          }
                          disabled={pageIndex >= previewPages.length - 1}
                          className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 cursor-pointer"
                          title="Next page (Right arrow)"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* A4 Drafting Canvas Viewport */}
              <div
                ref={previewViewportRef}
                className="flex-1 overflow-auto p-6 flex flex-col items-center studio-canvas-bg"
              >
                {products.length === 0 ? (
                  /* Executive Onboarding Card */
                  <div className="my-auto w-full max-w-2xl bg-white border border-slate-200/90 rounded-2xl p-8 sm:p-10 text-center shadow-sm">
                    <div className="w-12 h-12 rounded-xl bg-slate-900 text-white mx-auto flex items-center justify-center mb-4">
                      <FileSpreadsheet className="w-6 h-6" />
                    </div>
                    <h1 className="text-[22px] font-bold tracking-tight text-slate-900">
                      Turn your Excel sheet into a print-ready A4 catalog
                    </h1>
                    <p className="text-[14px] text-slate-500 mt-2 max-w-lg mx-auto leading-relaxed">
                      Upload a product workbook with single or multi-pack pricing. Embedded photos extract automatically, categories stay cleanly grouped, and PDFs export at exact A4 3×8 scale.
                    </p>

                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => heroUploadRef.current?.click()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[13.5px] font-semibold transition-colors cursor-pointer shadow-xs"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>Upload Excel (.xlsx)</span>
                      </button>
                      <input
                        ref={heroUploadRef}
                        type="file"
                        accept=".xlsx,.xlsm"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadExcel(f);
                          e.target.value = '';
                        }}
                      />

                      <button
                        type="button"
                        onClick={handleLoadSample}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-[13.5px] font-semibold transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-blue-600" />
                        <span>Try Sample Catalog</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadTemplate}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[13.5px] font-semibold transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Example Template</span>
                      </button>
                    </div>

                    <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-5 text-left">
                      <div>
                        <div className="text-[12px] font-bold text-slate-900">
                          1. Auto-mapped Excel
                        </div>
                        <p className="text-[12px] text-slate-500 mt-0.5 leading-relaxed">
                          Reads pack tiers (Qty/Price/MRP 1–3) and extracts embedded cell pictures.
                        </p>
                      </div>
                      <div>
                        <div className="text-[12px] font-bold text-slate-900">
                          2. Compact Category Flow
                        </div>
                        <p className="text-[12px] text-slate-500 mt-0.5 leading-relaxed">
                          Fills remaining page space with the next category under a crisp section title—no wasted blank pages.
                        </p>
                      </div>
                      <div>
                        <div className="text-[12px] font-bold text-slate-900">
                          3. Selectable Print Palettes
                        </div>
                        <p className="text-[12px] text-slate-500 mt-0.5 leading-relaxed">
                          Switch between Executive Navy, Classic Forest, Warm Espresso, or Royal Plum.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : !currentPage ? (
                  /* Empty Category State */
                  <div className="my-auto w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-xs">
                    <h2 className="text-[17px] font-bold text-slate-900">
                      {activeCategory} has no products yet
                    </h2>
                    <p className="text-[13px] text-slate-500 mt-1.5">
                      Add a product directly to this category or upload an updated workbook.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(null);
                        setShowProductModal(true);
                      }}
                      className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Product</span>
                    </button>
                  </div>
                ) : overviewGrid ? (
                  /* Multi-Page Thumbnail Overview */
                  <div className="w-full max-w-[1180px] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {previewPages.map((pg, idx) => {
                      const thumbScale = 0.38;
                      return (
                        <div
                          key={`${pg.type}-${pg.pageNumber}`}
                          onClick={() => {
                            setPageIndex(idx);
                            setOverviewGrid(false);
                          }}
                          className={`group bg-white border rounded-xl p-3 flex flex-col items-center cursor-pointer transition-all ${
                            idx === pageIndex
                              ? 'border-blue-600 ring-2 ring-blue-600/20'
                              : 'border-slate-200 hover:border-blue-500'
                          }`}
                        >
                          <div
                            className="overflow-hidden rounded-sm border border-slate-200"
                            style={{
                              width: Math.round(A4_WIDTH * thumbScale),
                              height: Math.round(A4_HEIGHT * thumbScale),
                            }}
                          >
                            <div
                              style={{
                                transform: `scale(${thumbScale})`,
                                transformOrigin: 'top left',
                                pointerEvents: 'none',
                              }}
                            >
                              <CatalogPage page={pg} settings={settings} interactive={false} />
                            </div>
                          </div>
                          <div className="mt-2.5 w-full flex items-center justify-between text-[12px] px-1">
                            <span className="font-semibold text-slate-900 truncate max-w-[200px]">
                              {pg.type === 'cover' ? `Cover · ${pg.categoryLabel}` : pg.categoryLabel}
                            </span>
                            <span className="font-mono text-slate-500 tabular-nums">
                              {String(pg.pageNumber).padStart(2, '0')} /{' '}
                              {String(pg.totalPages).padStart(2, '0')}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Scaled Single A4 Page Interactive Preview */
                  <div
                    style={{
                      width: Math.round(A4_WIDTH * effectiveScale),
                      height: Math.round(A4_HEIGHT * effectiveScale),
                    }}
                    className="shrink-0"
                  >
                    <div
                      style={{
                        transform: `scale(${effectiveScale})`,
                        transformOrigin: 'top left',
                        width: A4_WIDTH,
                        height: A4_HEIGHT,
                      }}
                    >
                      <CatalogPage
                        page={currentPage}
                        settings={settings}
                        interactive
                        onUploadPhoto={handleUploadSinglePhoto}
                        onEditProduct={(prod) => {
                          setEditingProduct(prod);
                          setShowProductModal(true);
                        }}
                        onDeleteProduct={handleDeleteProduct}
                        onUploadSpdfLogo={handleUploadSpdfLogo}
                        onRemoveSpdfLogo={handleRemoveSpdfLogo}
                        onToggleSpdfLogoStyle={handleToggleSpdfLogoStyle}
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {activeView === 'products' && (
          <ProductManagerTable
            key={productsMissingFilterSeed ? 'missing-only' : 'all-products'}
            products={products}
            categories={orderedCategories}
            settings={settings}
            initialMissingOnly={productsMissingFilterSeed}
            onAddProduct={() => {
              setEditingProduct(null);
              setShowProductModal(true);
            }}
            onEditProduct={(prod) => {
              setEditingProduct(prod);
              setShowProductModal(true);
            }}
            onDeleteProduct={handleDeleteProduct}
            onUploadPhoto={handleUploadSinglePhoto}
            onExportExcel={handleExportExcel}
            onLoadSample={handleLoadSample}
            onGoImport={() => setActiveView('import')}
          />
        )}

        {activeView === 'import' && (
          <ImportMappingView
            workbookInfo={workbookInfo}
            mapping={mapping}
            folderImageCount={folderImages.size}
            isLoadingWorkbook={isLoadingWorkbook}
            onUploadExcel={handleUploadExcel}
            onUploadImageFiles={handleUploadImageFiles}
            onChangeSheet={handleChangeSheet}
            onApplyMapping={handleApplyMapping}
            onDownloadTemplate={handleDownloadTemplate}
            onLoadSample={handleLoadSample}
          />
        )}

        {activeView === 'print' && (
          <PrintSetupView
            settings={settings}
            activeCategory={activeCategory}
            categories={allPopulatedCategories}
            totalCatalogPages={allCatalogPages.length}
            spdfPagesCount={spdfCatalogPages.length}
            nutristaplesPagesCount={nutristaplesCatalogPages.length}
            activeScopePages={previewPages.length}
            productCount={products.length}
            onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
            onResetSettings={() => {
              setSettings(DEFAULT_CATALOG_SETTINGS);
              pushToast('Restored default print settings.', 'info');
            }}
            onExportPdf={handleExportPdf}
            onExportExcel={handleExportExcel}
          />
        )}
      </main>

      {/* Modals */}
      <AddCategoryModal
        open={showAddCategoryModal}
        onClose={() => setShowAddCategoryModal(false)}
        onConfirm={handleAddCategory}
      />

      <ProductEditorModal
        open={showProductModal}
        product={editingProduct}
        categories={orderedCategories}
        allProducts={products}
        currency={settings.currency}
        comboCategoryOverrides={settings.comboCategoryOverrides}
        onClose={() => setShowProductModal(false)}
        onSave={handleSaveProduct}
      />

      {/* Shyam Jr AI Assistant Drawer */}
      <ShyamJrDrawer
        open={shyamJrOpen}
        onOpen={() => setShyamJrOpen(true)}
        onClose={() => setShyamJrOpen(false)}
        messages={shyamJrMessages}
        isThinking={shyamJrThinking}
        productCount={products.length}
        onSendMessage={handleSendShyamJrMessage}
        onUndoMessage={handleUndoShyamJrMessage}
        onClearChat={() => {
          setShyamJrMessages([]);
          shyamJrUndoRef.current.clear();
        }}
      />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="no-print fixed bottom-4 left-4 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border shadow-lg text-[13px] font-medium ${
                toast.tone === 'error'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : toast.tone === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : toast.tone === 'success'
                  ? 'bg-slate-900 border-slate-800 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <span>{toast.message}</span>
              <div className="flex items-center gap-2 shrink-0">
                {toast.actionLabel && toast.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.onAction?.();
                      setToasts((prev) => prev.filter((t) => t.id !== toast.id));
                    }}
                    className="px-2 py-0.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-semibold cursor-pointer"
                  >
                    {toast.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                  className="opacity-75 hover:opacity-100 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Print-Only Portal (Exact A4 Portrait Pages for window.print()) */}
      <div id="print-portal" aria-hidden="true">
        {printPages.map((pg) => (
          <CatalogPage
            key={`print-${pg.type}-${pg.pageNumber}`}
            page={pg}
            settings={settings}
            interactive={false}
          />
        ))}
      </div>
    </div>
  );
}
