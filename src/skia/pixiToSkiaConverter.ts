import { Container, Graphics, Sprite, type DisplayObject } from 'pixi.js-legacy';
import type { Canvas, CanvasKit, Paint } from '@rollerbird/canvaskit-wasm-pdf';
import { drawGraphics } from './graphicsConverter';
import { drawSprite } from './spriteConverter';

/** Рекурсивная отрисовка дерева PIXI на Skia (worldTransform для каждого листа). */
export class PixiToSkiaConverter {
  constructor(
    private readonly canvasKit: CanvasKit,
    private readonly fillPaint: Paint,
    private readonly strokePaint: Paint,
    private readonly imagePaint: Paint
  ) {}

  async drawContainer(root: Container): Promise<void> {
    root.updateTransform();
    for (const child of root.children) {
      await this.drawOne(child);
    }
  }

  private async drawOne(obj: DisplayObject): Promise<void> {
    if (!obj.visible || obj.alpha <= 0) {
      return;
    }

    if (obj instanceof Graphics) {
      this.drawWithTransform(obj, (c) =>
        drawGraphics(this.canvasKit, c, obj, this.fillPaint, this.strokePaint)
      );
      return;
    }

    if (obj instanceof Sprite) {
      await this.drawWithTransformAsync(obj, (c) =>
        drawSprite(this.canvasKit, c, obj, this.imagePaint)
      );
      return;
    }

    if (obj instanceof Container) {
      for (const child of obj.children) {
        await this.drawOne(child);
      }
    }
  }

  private drawWithTransform(obj: DisplayObject, draw: (canvas: Canvas) => void): void {
    const canvas = this.getActiveCanvas();
    if (!canvas) return;
    const wt = obj.worldTransform;
    canvas.save();
    canvas.concat([wt.a, wt.c, wt.tx, wt.b, wt.d, wt.ty, 0, 0, 1]);
    draw(canvas);
    canvas.restore();
  }

  private async drawWithTransformAsync(
    obj: DisplayObject,
    draw: (canvas: Canvas) => Promise<void>
  ): Promise<void> {
    const canvas = this.getActiveCanvas();
    if (!canvas) return;
    const wt = obj.worldTransform;
    canvas.save();
    canvas.concat([wt.a, wt.c, wt.tx, wt.b, wt.d, wt.ty, 0, 0, 1]);
    await draw(canvas);
    canvas.restore();
  }

  private activeCanvas: Canvas | null = null;

  setActiveCanvas(canvas: Canvas): void {
    this.activeCanvas = canvas;
  }

  private getActiveCanvas(): Canvas | null {
    return this.activeCanvas;
  }
}
