import * as ExcelJS from 'exceljs';
import type { Response } from 'express';

export interface ExcelColumn {
  header: string;
  key: string;
  width?: number;
}

/**
 * Génère un classeur Excel à partir de colonnes + lignes, et l'envoie
 * directement dans la réponse HTTP en téléchargement.
 */
export async function streamExcel(
  res: Response,
  filename: string,
  sheetName: string,
  columns: ExcelColumn[],
  rows: Record<string, any>[],
  title?: string,
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'BusinessHub';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName);

  let headerRowIndex = 1;
  if (title) {
    sheet.mergeCells(1, 1, 1, columns.length);
    const titleCell = sheet.getCell(1, 1);
    titleCell.value = title;
    titleCell.font = { size: 14, bold: true };
    headerRowIndex = 3;
  }

  sheet.columns = columns.map((c) => ({ key: c.key, width: c.width ?? 20 }));

  const headerRow = sheet.getRow(headerRowIndex);
  columns.forEach((c, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = c.header;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1F2937' },
    };
  });
  headerRow.commit();

  rows.forEach((row) => {
    const values: Record<string, any> = {};
    columns.forEach((c) => (values[c.key] = row[c.key]));
    sheet.addRow(values);
  });

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);

  const buffer = await workbook.xlsx.writeBuffer();
  res.send(Buffer.from(buffer));
}
