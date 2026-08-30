import PDFDocument from 'pdfkit';
import type { Response } from 'express';

export interface PdfColumn {
  header: string;
  key: string;
  width: number;
}

/**
 * Génère un PDF simple (titre + tableau) à partir de colonnes + lignes,
 * et l'envoie directement dans la réponse HTTP en téléchargement.
 */
export function streamPdf(
  res: Response,
  filename: string,
  title: string,
  subtitle: string | undefined,
  columns: PdfColumn[],
  rows: Record<string, any>[],
) {
  const doc = new PDFDocument({ size: 'A4', margin: 40, layout: 'landscape' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
  doc.pipe(res);

  doc.fontSize(16).fillColor('#000').text(title);
  if (subtitle) {
    doc.fontSize(9).fillColor('#555').text(subtitle);
  }
  doc.moveDown(1);

  const startX = doc.page.margins.left;
  let y = doc.y;
  const rowHeight = 20;

  const drawHeader = () => {
    let x = startX;
    doc.fontSize(9).fillColor('#fff');
    doc.rect(startX, y, columns.reduce((s, c) => s + c.width, 0), rowHeight).fill('#1F2937');
    doc.fillColor('#fff');
    columns.forEach((c) => {
      doc.text(c.header, x + 4, y + 6, { width: c.width - 8, ellipsis: true });
      x += c.width;
    });
    y += rowHeight;
    doc.fillColor('#000');
  };

  drawHeader();

  rows.forEach((row, idx) => {
    if (y > doc.page.height - doc.page.margins.bottom - rowHeight) {
      doc.addPage();
      y = doc.page.margins.top;
      drawHeader();
    }

    if (idx % 2 === 0) {
      doc.rect(startX, y, columns.reduce((s, c) => s + c.width, 0), rowHeight).fill('#F3F4F6');
      doc.fillColor('#000');
    }

    let x = startX;
    doc.fontSize(8).fillColor('#000');
    columns.forEach((c) => {
      const val = row[c.key];
      doc.text(val === undefined || val === null ? '' : String(val), x + 4, y + 6, {
        width: c.width - 8,
        ellipsis: true,
      });
      x += c.width;
    });
    y += rowHeight;
  });

  doc.end();
}
