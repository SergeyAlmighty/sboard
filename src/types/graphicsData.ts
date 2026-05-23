/**
 * Упрощённое описание элемента graphicsData из PIXI.Graphics.
 * Используется конвертером Skia и кастомным hit-test.
 */
export interface PixiGraphicsDataLike {
  shape: {
    type: number;
    x: number;
    y: number;
    width: number;
    height: number;
    radius?: number;
    points?: number[];
    closeStroke?: boolean;
    contains?: (x: number, y: number) => boolean;
  };
  fillStyle: { color: number; alpha: number; visible?: boolean };
  lineStyle: { width: number; color: number; alpha: number; visible?: boolean };
  matrix?: {
    a: number;
    b: number;
    c: number;
    d: number;
    tx: number;
    ty: number;
    applyInverse?: (p: { x: number; y: number }, out: { x: number; y: number }) => { x: number; y: number };
  } | null;
  points?: number[];
}
