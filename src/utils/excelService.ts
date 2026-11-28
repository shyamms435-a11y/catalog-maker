import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import {
  ColumnMapping,
  DEFAULT_COLUMN_MAPPING,
  DetectedColumn,
  PriceTier,
  Product,
  WorkbookInfo,
} from '../types/catalog';
import { basename, parsePriceNumber } from './pagination';

export function colToIndex(letter: string | null | undefined): number {
  const clean = String(letter ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
  if (!clean) return 0;
  let num = 0;
  for (let i = 0; i < clean.length; i++) {
    num = num * 26 + (clean.charCodeAt(i) - 64);
  }
  return num;
}

export function indexToCol(index: number): string {
  if (index <= 0) return '';
  let n = index;
  let col = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col;
}

export function cellToText(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val).trim();
  if (val instanceof Date) return val.toLocaleDateString();
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if (Array.isArray(obj.richText)) {
      return obj.richText
        .map((part: { text?: string }) => part?.text ?? '')
        .join('')
        .trim();
    }
    if (obj.result !== undefined && obj.result !== null) {
      return cellToText(obj.result);
    }
    if (typeof obj.text === 'string') {
      return obj.text.trim();
    }
    if (typeof obj.hyperlink === 'string') {
      return obj.hyperlink.trim();
    }
  }
  return String(val).trim();
}

function resolveZipPath(baseFile: string, target: string): string {
  if (target.startsWith('/')) return target.replace(/^\/+/, '');
  const baseParts = baseFile.split('/');
  baseParts.pop();
  const targetParts = target.split('/');
  for (const part of targetParts) {
    if (part === '.' || part === '') continue;
    if (part === '..') {
      baseParts.pop();
    } else {
      baseParts.push(part);
    }
  }
  return baseParts.join('/');
}

function mimeFromExt(pathStr: string): string {
  const ext = pathStr.split('.').pop()?.toLowerCase() ?? 'png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'svg') return 'image/svg+xml';
  return 'image/png';
}

/**
 * Extracts embedded images anchored to rows in the chosen worksheet from an .xlsx/.xlsm archive.
 * Maps 1-based Excel row numbers -> base64 data URIs.
 */
export async function extractEmbeddedImages(
  arrayBuffer: ArrayBuffer,
  sheetIndex: number,
): Promise<Map<number, string>> {
  const rowImages = new Map<number, string>();
  try {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const parser = new DOMParser();

    const wbFile = zip.file('xl/workbook.xml');
    const wbRelsFile = zip.file('xl/_rels/workbook.xml.rels');
    if (!wbFile || !wbRelsFile) return rowImages;

    const wbDoc = parser.parseFromString(await wbFile.async('text'), 'application/xml');
    const wbRelsDoc = parser.parseFromString(await wbRelsFile.async('text'), 'application/xml');

    const sheets = Array.from(wbDoc.getElementsByTagName('sheet'));
    const targetSheet = sheets[sheetIndex] ?? sheets[0];
    if (!targetSheet) return rowImages;

    const sheetRelId =
      targetSheet.getAttribute('r:id') ||
      targetSheet.getAttributeNS(
        'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
        'id',
      );
    if (!sheetRelId) return rowImages;

    const wbRels = Array.from(wbRelsDoc.getElementsByTagName('Relationship'));
    const sheetRel = wbRels.find((r) => r.getAttribute('Id') === sheetRelId);
    const sheetTarget = sheetRel?.getAttribute('Target');
    if (!sheetTarget) return rowImages;

    const sheetPath = resolveZipPath('xl/workbook.xml', sheetTarget);
    const sheetName = sheetPath.split('/').pop() ?? '';
    const sheetDir = sheetPath.slice(0, sheetPath.length - sheetName.length);
    const sheetRelsPath = `${sheetDir}_rels/${sheetName}.rels`;

    const sheetRelsFile = zip.file(sheetRelsPath);
    if (!sheetRelsFile) return rowImages;

    const sheetRelsDoc = parser.parseFromString(await sheetRelsFile.async('text'), 'application/xml');
    const sheetRels = Array.from(sheetRelsDoc.getElementsByTagName('Relationship'));
    const drawingRels = sheetRels.filter((r) =>
      (r.getAttribute('Type') || '').toLowerCase().includes('/drawing'),
    );

    for (const drawingRel of drawingRels) {
      const drawingTarget = drawingRel.getAttribute('Target');
      if (!drawingTarget) continue;

      const drawingPath = resolveZipPath(sheetPath, drawingTarget);
      const drawingFile = zip.file(drawingPath);
      if (!drawingFile) continue;

      const drawingFileName = drawingPath.split('/').pop() ?? '';
      const drawingDir = drawingPath.slice(0, drawingPath.length - drawingFileName.length);
      const drawingRelsFile = zip.file(`${drawingDir}_rels/${drawingFileName}.rels`);
      if (!drawingRelsFile) continue;

      const drawingDoc = parser.parseFromString(await drawingFile.async('text'), 'application/xml');
      const drawingRelsDoc = parser.parseFromString(
        await drawingRelsFile.async('text'),
        'application/xml',
      );

      const relMap = new Map<string, string>();
      for (const rel of Array.from(drawingRelsDoc.getElementsByTagName('Relationship'))) {
        const id = rel.getAttribute('Id');
        const tgt = rel.getAttribute('Target');
        if (id && tgt) relMap.set(id, resolveZipPath(drawingPath, tgt));
      }

      const anchors = [
        ...Array.from(drawingDoc.getElementsByTagName('xdr:oneCellAnchor')),
        ...Array.from(drawingDoc.getElementsByTagName('xdr:twoCellAnchor')),
        ...Array.from(drawingDoc.getElementsByTagName('oneCellAnchor')),
        ...Array.from(drawingDoc.getElementsByTagName('twoCellAnchor')),
      ];

      for (const anchor of anchors) {
        const fromNode =
          anchor.getElementsByTagName('xdr:from')[0] ?? anchor.getElementsByTagName('from')[0];
        const rowNode =
          fromNode?.getElementsByTagName('xdr:row')[0] ?? fromNode?.getElementsByTagName('row')[0];
        const blip =
          anchor.getElementsByTagName('a:blip')[0] ?? anchor.getElementsByTagName('blip')[0];
        if (!rowNode || !blip) continue;

        const embedId =
          blip.getAttribute('r:embed') ||
          blip.getAttributeNS(
            'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
            'embed',
          );
        if (!embedId) continue;

        const mediaPath = relMap.get(embedId);
        if (!mediaPath) continue;
        const mediaFile = zip.file(mediaPath);
        if (!mediaFile) continue;

        const excelRow = Number(rowNode.textContent) + 1;
        if (!Number.isFinite(excelRow)) continue;

        const base64 = await mediaFile.async('base64');
        const mime = mimeFromExt(mediaPath);
        if (!rowImages.has(excelRow)) {
          rowImages.set(excelRow, `data:${mime};base64,${base64}`);
        }
      }
    }
  } catch {
    // Graceful fallback if workbook has no drawings or non-standard XML
  }
  return rowImages;
}

function detectColumns(ws: ExcelJS.Worksheet, headerRowNum: number): {
  columns: DetectedColumn[];
  suggestedMapping: Partial<ColumnMapping>;
  detectedAny: boolean;
} {
  const headerRow = ws.getRow(headerRowNum);
  const sampleRow = ws.getRow(headerRowNum + 1);
  const columns: DetectedColumn[] = [];
  const suggested: Partial<ColumnMapping> = {};
  let detectedAny = false;

  const maxCol = Math.max(ws.columnCount || 0, 16);
  for (let c = 1; c <= maxCol; c++) {
    const header = cellToText(headerRow.getCell(c).value);
    const sample = cellToText(sampleRow.getCell(c).value);
    if (!header && !sample) continue;

    const letter = indexToCol(c);
    columns.push({
      letter,
      index: c,
      header: header || `Column ${letter}`,
      sampleValue: sample,
    });

    const norm = header.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!norm) continue;

    if (/^(category|cat|section|group|department)$/.test(norm)) {
      suggested.catCol = letter;
      detectedAny = true;
    } else if (/^(product name|product|item name|item|name|title)$/.test(norm)) {
      suggested.nameCol = letter;
      detectedAny = true;
    } else if (/^(description|desc|details|notes)$/.test(norm)) {
      suggested.descCol = letter;
    } else if (/^(sku|code|item code|product code)$/.test(norm)) {
      suggested.skuCol = letter;
    } else if (/(image|photo|picture|img|filename)/.test(norm)) {
      suggested.imgCol = letter;
      detectedAny = true;
    } else if (/^(qty|quantity|pack|size|weight)\s*1$/.test(norm)) {
      suggested.qtyCol1 = letter;
      detectedAny = true;
    } else if (/^(price|selling price|sale price|offer price|rate)\s*1$/.test(norm)) {
      suggested.tierPriceCol1 = letter;
      suggested.priceCol = letter;
      detectedAny = true;
    } else if (/^(mrp|list price|retail price)\s*1$/.test(norm)) {
      suggested.tierMrpCol1 = letter;
      suggested.mrpCol = letter;
      detectedAny = true;
    } else if (/^(qty|quantity|pack|size|weight)\s*2$/.test(norm)) {
      suggested.qtyCol2 = letter;
      detectedAny = true;
    } else if (/^(price|selling price|sale price|offer price|rate)\s*2$/.test(norm)) {
      suggested.tierPriceCol2 = letter;
      detectedAny = true;
    } else if (/^(mrp|list price|retail price)\s*2$/.test(norm)) {
      suggested.tierMrpCol2 = letter;
      detectedAny = true;
    } else if (/^(qty|quantity|pack|size|weight)\s*3$/.test(norm)) {
      suggested.qtyCol3 = letter;
      detectedAny = true;
    } else if (/^(price|selling price|sale price|offer price|rate)\s*3$/.test(norm)) {
      suggested.tierPriceCol3 = letter;
      detectedAny = true;
    } else if (/^(mrp|list price|retail price)\s*3$/.test(norm)) {
      suggested.tierMrpCol3 = letter;
      detectedAny = true;
    } else if (/^(price|selling price|sale price|offer price|rate)$/.test(norm) && !suggested.priceCol) {
      suggested.priceCol = letter;
      detectedAny = true;
    } else if (/^(mrp|list price|retail price)$/.test(norm) && !suggested.mrpCol) {
      suggested.mrpCol = letter;
      detectedAny = true;
    }
  }

  return { columns, suggestedMapping: suggested, detectedAny };
}

export interface ParsedWorkbookResult {
  products: Product[];
  workbookInfo: WorkbookInfo;
  resolvedMapping: ColumnMapping;
}

export async function parseWorkbookBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  sheetIndex: number,
  currentMapping: ColumnMapping,
  autoDetectHeaders: boolean,
): Promise<ParsedWorkbookResult> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);

  const sheetNames = wb.worksheets.map((s) => s.name);
  const safeSheetIndex = Math.max(0, Math.min(sheetIndex, wb.worksheets.length - 1));
  const ws = wb.worksheets[safeSheetIndex];
  if (!ws) {
    throw new Error('This workbook does not contain any readable worksheets.');
  }

  const headerRowNum = Math.max(1, Number(currentMapping.headerRow) || 1);
  const { columns, suggestedMapping, detectedAny } = detectColumns(ws, headerRowNum);

  const resolvedMapping: ColumnMapping = autoDetectHeaders && detectedAny
    ? {
        ...DEFAULT_COLUMN_MAPPING,
        ...currentMapping,
        ...suggestedMapping,
        headerRow: headerRowNum,
      }
    : { ...currentMapping, headerRow: headerRowNum };

  // If auto-detected a single-price workbook without Qty 1/2/3 columns, clear tier columns so single-price renders cleanly
  if (autoDetectHeaders && detectedAny && !suggestedMapping.qtyCol1 && !suggestedMapping.tierPriceCol1) {
    resolvedMapping.qtyCol1 = '';
    resolvedMapping.tierPriceCol1 = '';
    resolvedMapping.tierMrpCol1 = '';
    resolvedMapping.qtyCol2 = '';
    resolvedMapping.tierPriceCol2 = '';
    resolvedMapping.tierMrpCol2 = '';
    resolvedMapping.qtyCol3 = '';
    resolvedMapping.tierPriceCol3 = '';
    resolvedMapping.tierMrpCol3 = '';
  }

  const embeddedImages = await extractEmbeddedImages(buffer, safeSheetIndex);

  const cCat = colToIndex(resolvedMapping.catCol);
  const cName = colToIndex(resolvedMapping.nameCol);
  const cDesc = colToIndex(resolvedMapping.descCol);
  const cSku = colToIndex(resolvedMapping.skuCol);
  const cPrice = colToIndex(resolvedMapping.priceCol);
  const cMrp = colToIndex(resolvedMapping.mrpCol);
  const cImg = colToIndex(resolvedMapping.imgCol);

  const tierCols = [
    {
      qty: colToIndex(resolvedMapping.qtyCol1),
      price: colToIndex(resolvedMapping.tierPriceCol1),
      mrp: colToIndex(resolvedMapping.tierMrpCol1),
    },
    {
      qty: colToIndex(resolvedMapping.qtyCol2),
      price: colToIndex(resolvedMapping.tierPriceCol2),
      mrp: colToIndex(resolvedMapping.tierMrpCol2),
    },
    {
      qty: colToIndex(resolvedMapping.qtyCol3),
      price: colToIndex(resolvedMapping.tierPriceCol3),
      mrp: colToIndex(resolvedMapping.tierMrpCol3),
    },
  ];

  const products: Product[] = [];

  for (let r = headerRowNum + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const name = cName ? cellToText(row.getCell(cName).value) : '';
    const category = cCat ? cellToText(row.getCell(cCat).value) : '';
    if (!name && !category) continue;
    if (!name) continue;

    const description = cDesc ? cellToText(row.getCell(cDesc).value) : '';
    const sku = cSku ? cellToText(row.getCell(cSku).value) : '';
    const imagePath = cImg ? cellToText(row.getCell(cImg).value) : '';

    const tiers: PriceTier[] = [];
    for (const tc of tierCols) {
      const qtyText = tc.qty ? cellToText(row.getCell(tc.qty).value) : '';
      const tPrice = tc.price ? parsePriceNumber(cellToText(row.getCell(tc.price).value)) : null;
      const tMrp = tc.mrp ? parsePriceNumber(cellToText(row.getCell(tc.mrp).value)) : null;
      if (qtyText || tPrice !== null) {
        tiers.push({ qty: qtyText, price: tPrice, mrp: tMrp });
      }
    }

    const legacyPrice = cPrice ? parsePriceNumber(cellToText(row.getCell(cPrice).value)) : null;
    const legacyMrp = cMrp ? parsePriceNumber(cellToText(row.getCell(cMrp).value)) : null;

    const embedded = embeddedImages.get(r) ?? null;

    products.push({
      id: `excel-${safeSheetIndex}-${r}`,
      row: r,
      category,
      name,
      description: description || undefined,
      sku: sku || undefined,
      price: tiers.length > 0 ? (tiers[0].price ?? legacyPrice) : legacyPrice,
      mrp: tiers.length > 0 ? (tiers[0].mrp ?? legacyMrp) : legacyMrp,
      tiers,
      imagePath,
      image: embedded,
      imageSource: embedded ? 'embedded' : undefined,
      imageSourceName: embedded ? `Embedded (Row ${r})` : undefined,
    });
  }

  return {
    products,
    resolvedMapping,
    workbookInfo: {
      fileName,
      sheetNames,
      activeSheetIndex: safeSheetIndex,
      rowCount: products.length,
      embeddedImageCount: embeddedImages.size,
      detectedColumns: columns,
      autoDetectedMapping: autoDetectHeaders && detectedAny,
    },
  };
}

export function applyFolderImageMatches(
  products: Product[],
  folderImages: Map<string, string>,
): { products: Product[]; matchedCount: number } {
  let matchedCount = 0;
  const updated = products.map((product) => {
    if (product.imageSource === 'manual' && product.image) {
      return product;
    }
    const key = basename(product.imagePath);
    if (key && folderImages.has(key)) {
      matchedCount += 1;
      return {
        ...product,
        image: folderImages.get(key) ?? product.image,
        imageSource: 'folder' as const,
        imageSourceName: key,
      };
    }
    return product;
  });
  return { products: updated, matchedCount };
}

export async function downloadExampleTemplate(): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Catalog Studio';
  wb.subject = 'Product catalog import template';
  wb.created = new Date();

  const ws = wb.addWorksheet('Products');
  ws.columns = [
    { header: 'Category', key: 'category', width: 22 },
    { header: 'Product Name', key: 'name', width: 30 },
    { header: 'Description', key: 'description', width: 34 },
    { header: 'SKU', key: 'sku', width: 16 },
    { header: 'Qty 1', key: 'qty1', width: 12 },
    { header: 'Price 1', key: 'price1', width: 13 },
    { header: 'MRP 1', key: 'mrp1', width: 13 },
    { header: 'Qty 2', key: 'qty2', width: 12 },
    { header: 'Price 2', key: 'price2', width: 13 },
    { header: 'MRP 2', key: 'mrp2', width: 13 },
    { header: 'Qty 3', key: 'qty3', width: 12 },
    { header: 'Price 3', key: 'price3', width: 13 },
    { header: 'MRP 3', key: 'mrp3', width: 13 },
    { header: 'Image Filename', key: 'image', width: 34 },
  ];

  ws.addRows([
    {
      category: 'Pulses & Lentils',
      name: 'Ballar (Field Beans)',
      description: 'Premium quality pulses',
      sku: 'NS001',
      qty1: '250g',
      price1: 25,
      mrp1: 30,
      qty2: '500g',
      price2: 45,
      mrp2: 55,
      qty3: '1 KG',
      price3: 81,
      mrp3: 95,
      image: 'ballar.jpg',
    },
    {
      category: 'Pulses & Lentils',
      name: 'Black Masur',
      description: 'Premium quality lentils',
      sku: 'NS002',
      qty1: '250g',
      price1: 26,
      mrp1: 32,
      qty2: '500g',
      price2: 46,
      mrp2: 58,
      qty3: '1 KG',
      price3: 82,
      mrp3: 100,
      image: 'black-masur.jpg',
    },
    {
      category: 'Millets & Grains',
      name: 'Bajra',
      description: 'Pearl millet',
      sku: 'NS003',
      qty1: '250g',
      price1: 31,
      mrp1: 38,
      qty2: '500g',
      price2: 55,
      mrp2: 68,
      qty3: '1 KG',
      price3: 99,
      mrp3: 120,
      image: 'bajra.jpg',
    },
  ]);

  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = 'A1:N4';

  const head = ws.getRow(1);
  head.height = 26;
  head.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF174C3B' } };
    cell.alignment = { vertical: 'middle' };
  });

  for (const colIdx of [6, 7, 9, 10, 12, 13]) {
    ws.getColumn(colIdx).numFmt = '₹#,##0.00';
  }

  ws.eachRow((row, rowIndex) => {
    if (rowIndex > 1) {
      row.height = 22;
      row.eachCell((cell) => {
        cell.alignment = { vertical: 'middle' };
        if (rowIndex % 2 === 0) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F6F1' } };
        }
      });
    }
  });

  const guide = wb.addWorksheet('Read Me');
  guide.columns = [{ width: 25 }, { width: 95 }];
  guide.addRows([
    ['CATALOG STUDIO — EXCEL TEMPLATE', ''],
    ['Purpose', 'Fill one product per row in the Products worksheet, then upload the workbook in Catalog Studio.'],
    ['Category', 'Product category, for example Fresh Greens, Sprouts, Spices.'],
    ['Product Name', 'Name that should appear on the catalog card.'],
    ['Description', 'Optional product description.'],
    ['SKU', 'Optional internal product code.'],
    ['Qty 1 / Price 1 / MRP 1', 'First pack size, selling price and printed MRP. MRP is shown crossed out.'],
    ['Qty 2 / Price 2 / MRP 2', 'Second pack size, selling price and printed MRP. Optional.'],
    ['Qty 3 / Price 3 / MRP 3', 'Third pack size, selling price and printed MRP. Optional.'],
    ['Image Filename', 'Exact image filename, e.g. ballar.jpg. Keep matching images in a folder and select that folder in the app.'],
    ['Category tabs', 'Use the category names from your catalog. The app creates top tabs automatically from these values.'],
    ['Image note', 'This template uses image filenames. You can also use a workbook with embedded images; Catalog Studio extracts them automatically.'],
    ['Important', 'Do not delete or rename the column headers. Add one product per row. Remove the examples before using.'],
  ]);

  guide.mergeCells('A1:B1');
  guide.getCell('A1').font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
  guide.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF174C3B' } };
  guide.getRow(1).height = 28;
  guide.getColumn(1).font = { bold: true, color: { argb: 'FF174C3B' } };
  guide.eachRow((row, rowIndex) => {
    if (rowIndex > 1) row.height = 28;
    row.alignment = { vertical: 'middle', wrapText: true };
  });

  const buffer = await wb.xlsx.writeBuffer();
  triggerBlobDownload(
    buffer,
    'Catalog_Studio_Example_Excel_Template.xlsx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
}

export async function exportCatalogToExcel(
  products: Product[],
  fileName = 'NutriStaples_Catalog_Export.xlsx',
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Catalog Studio';
  wb.created = new Date();

  const ws = wb.addWorksheet('Products');
  ws.columns = [
    { header: 'Category', key: 'category', width: 24 },
    { header: 'Product Name', key: 'name', width: 32 },
    { header: 'Description', key: 'description', width: 32 },
    { header: 'SKU', key: 'sku', width: 14 },
    { header: 'Qty 1', key: 'qty1', width: 12 },
    { header: 'Price 1', key: 'price1', width: 13 },
    { header: 'MRP 1', key: 'mrp1', width: 13 },
    { header: 'Qty 2', key: 'qty2', width: 12 },
    { header: 'Price 2', key: 'price2', width: 13 },
    { header: 'MRP 2', key: 'mrp2', width: 13 },
    { header: 'Qty 3', key: 'qty3', width: 12 },
    { header: 'Price 3', key: 'price3', width: 13 },
    { header: 'MRP 3', key: 'mrp3', width: 13 },
    { header: 'Image Filename', key: 'image', width: 30 },
  ];

  products.forEach((p) => {
    const t1 = p.tiers[0];
    const t2 = p.tiers[1];
    const t3 = p.tiers[2];
    ws.addRow({
      category: p.category,
      name: p.name,
      description: p.description ?? '',
      sku: p.sku ?? '',
      qty1: t1?.qty ?? '',
      price1: t1?.price ?? (p.tiers.length === 0 ? p.price : null),
      mrp1: t1?.mrp ?? (p.tiers.length === 0 ? p.mrp : null),
      qty2: t2?.qty ?? '',
      price2: t2?.price ?? null,
      mrp2: t2?.mrp ?? null,
      qty3: t3?.qty ?? '',
      price3: t3?.price ?? null,
      mrp3: t3?.mrp ?? null,
      image: p.imagePath || p.imageSourceName || '',
    });
  });

  ws.views = [{ state: 'frozen', ySplit: 1 }];
  const head = ws.getRow(1);
  head.height = 26;
  head.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF174C3B' } };
    cell.alignment = { vertical: 'middle' };
  });

  for (const colIdx of [6, 7, 9, 10, 12, 13]) {
    ws.getColumn(colIdx).numFmt = '₹#,##0.00';
  }

  const buffer = await wb.xlsx.writeBuffer();
  triggerBlobDownload(
    buffer,
    fileName,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
}

function triggerBlobDownload(data: ExcelJS.Buffer, filename: string, mimeType: string) {
  const blob = new Blob([data], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
