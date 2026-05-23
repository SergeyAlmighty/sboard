import type { CanvasKit, Paint } from '@rollerbird/canvaskit-wasm-pdf';

/** Преобразует цвет Pixi (число 0xRRGGBB) и альфу в Skia Color4f. */
export function pixiColorToSkia(
  canvasKit: CanvasKit,
  color: number,
  alpha: number
): Float32Array {
  const r = ((color >> 16) & 0xff) / 255;
  const g = ((color >> 8) & 0xff) / 255;
  const b = (color & 0xff) / 255;
  return canvasKit.Color4f(r, g, b, alpha);
}

export function applyFillPaint(
  canvasKit: CanvasKit,
  paint: Paint,
  color: number,
  alpha: number
): void {
  paint.setStyle(canvasKit.PaintStyle.Fill);
  paint.setColor(pixiColorToSkia(canvasKit, color, alpha));
  paint.setAntiAlias(true);
}

export function applyStrokePaint(
  canvasKit: CanvasKit,
  paint: Paint,
  color: number,
  alpha: number,
  width: number
): void {
  paint.setStyle(canvasKit.PaintStyle.Stroke);
  paint.setColor(pixiColorToSkia(canvasKit, color, alpha));
  paint.setStrokeWidth(width);
  paint.setAntiAlias(true);
}
