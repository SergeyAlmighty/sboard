import type { Container } from 'pixi.js-legacy';
import type { Canvas, CanvasKit, Paint, Surface } from '@rollerbird/canvaskit-wasm-pdf';
import type { ISkiaRenderer } from './ISkiaRenderer';
import { PixiToSkiaConverter } from './pixiToSkiaConverter';

/**
 * Обёртка Skia: принимает PIXI.Container, конвертирует дерево отображения
 * и рисует на CanvasKit canvas / surface.
 */
export class SkiaRenderer implements ISkiaRenderer {
  private readonly fillPaint: Paint;
  private readonly strokePaint: Paint;
  private readonly imagePaint: Paint;
  private readonly converter: PixiToSkiaConverter;
  private surface: Surface | null = null;

  constructor(readonly canvasKit: CanvasKit) {
    this.fillPaint = new canvasKit.Paint();
    this.strokePaint = new canvasKit.Paint();
    this.imagePaint = new canvasKit.Paint();
    this.converter = new PixiToSkiaConverter(
      canvasKit,
      this.fillPaint,
      this.strokePaint,
      this.imagePaint
    );
  }

  bindHtmlCanvas(element: HTMLCanvasElement): void {
    if (this.surface) {
      this.surface.delete();
    }
    this.surface = this.canvasKit.MakeSWCanvasSurface(element) ?? null;
  }

  /** Отрисовка на привязанный HTML canvas (превью Skia). */
  async renderToSurface(container: Container, width: number, height: number): Promise<void> {
    if (!this.surface) {
      return;
    }
    const canvas = this.surface.getCanvas();
    this.converter.setActiveCanvas(canvas);
    await this.renderContainerAsync(container, canvas, width, height);
    this.surface.flush();
  }

  renderContainer(
    container: Container,
    target: Canvas,
    width: number,
    height: number
  ): void {
    void this.renderContainerAsync(container, target, width, height);
  }

  async renderContainerAsync(
    container: Container,
    target: Canvas,
    _width: number,
    _height: number
  ): Promise<void> {
    container.updateTransform();
    target.clear(this.canvasKit.Color4f(1, 1, 1, 1));
    this.converter.setActiveCanvas(target);
    await this.converter.drawContainer(container);
  }

  dispose(): void {
    this.fillPaint.delete();
    this.strokePaint.delete();
    this.imagePaint.delete();
    this.surface?.delete();
    this.surface = null;
  }
}
