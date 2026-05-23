import type { Container } from 'pixi.js-legacy';
import type { CanvasKit } from '@rollerbird/canvaskit-wasm-pdf';
import type { SkiaRenderer } from '../skia/SkiaRenderer';

/** Экспорт сцены Pixi в векторный PDF через Skia PDF backend. */
export class PdfExporter {
  constructor(
    private readonly canvasKit: CanvasKit,
    private readonly skiaRenderer: SkiaRenderer
  ) {}

  async exportScene(
    container: Container,
    width: number,
    height: number,
    fileName = 'scene.pdf'
  ): Promise<void> {
    if (typeof this.canvasKit.MakePDFDocument !== 'function') {
      throw new Error('CanvasKit собран без поддержки PDF');
    }

    // rootTag обязателен для @rollerbird/canvaskit-wasm-pdf (иначе Missing field: "_rootTag")
    const doc = this.canvasKit.MakePDFDocument({
      title: 'Pixi + Skia Export',
      author: 'pixi-skia-pdf-demo',
      creator: 'Skia PDF Backend',
      producer: 'pixi-skia-pdf-demo',
      rootTag: {
        type: 'Document',
        id: 1,
        children: [],
      },
    });

    try {
      const pageCanvas = doc.beginPage(width, height);
      await this.skiaRenderer.renderContainerAsync(container, pageCanvas, width, height);
      doc.endPage();

      const pdfBytes = doc.close();
      if (!pdfBytes?.length) {
        throw new Error('PDF пустой — отрисовка не записалась');
      }

      const copy = new Uint8Array(pdfBytes);
      this.downloadBlob(new Blob([copy], { type: 'application/pdf' }), fileName);
    } catch (err) {
      try {
        doc.abort();
      } catch {
        /* ignore */
      }
      throw err;
    }
  }

  private downloadBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
