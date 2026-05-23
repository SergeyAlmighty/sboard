import { SHAPES } from '@pixi/core';
import type { Graphics } from 'pixi.js-legacy';
import type { Canvas, CanvasKit, Paint, Path } from '@rollerbird/canvaskit-wasm-pdf';
import { applyFillPaint, applyStrokePaint } from './colorUtils';

/** Сбрасывает незавершённый path и заполняет points в geometry (нужно до чтения для Skia). */
export function prepareGraphicsGeometry(graphics: Graphics): void {
  graphics.finishPoly();
  const geometry = graphics.geometry;
  if (geometry.graphicsData.length > 0) {
    geometry.updateBatches();
  }
}

interface GraphicsDataLike {
  shape: {
    type: number;
    x: number;
    y: number;
    width: number;
    height: number;
    radius?: number;
    points?: number[];
    closeStroke?: boolean;
  };
  fillStyle: { color: number; alpha: number; visible?: boolean };
  lineStyle: { width: number; color: number; alpha: number; visible?: boolean };
  matrix?: { a: number; b: number; c: number; d: number; tx: number; ty: number } | null;
  points?: number[];
}

/** Рисует один PIXI.Graphics на Skia-canvas (локальные координаты, без world matrix). */
export function drawGraphics(
  canvasKit: CanvasKit,
  canvas: Canvas,
  graphics: Graphics,
  fillPaint: Paint,
  strokePaint: Paint
): void {
  prepareGraphicsGeometry(graphics);

  const geometry = graphics.geometry;
  if (!geometry?.graphicsData?.length) {
    return;
  }

  for (const raw of geometry.graphicsData as GraphicsDataLike[]) {
    const data = raw;
    canvas.save();

    if (data.matrix) {
      const m = data.matrix;
      canvas.concat([m.a, m.c, m.tx, m.b, m.d, m.ty, 0, 0, 1]);
    }

    const path = buildPathFromShape(canvasKit, data);
    if (!path) {
      canvas.restore();
      continue;
    }

    const fillVisible = data.fillStyle?.visible !== false && data.fillStyle?.alpha > 0;
    const lineVisible =
      data.lineStyle?.visible !== false &&
      data.lineStyle?.width > 0 &&
      data.lineStyle?.alpha > 0;

    if (fillVisible) {
      applyFillPaint(canvasKit, fillPaint, data.fillStyle.color, data.fillStyle.alpha);
      canvas.drawPath(path, fillPaint);
    }

    if (lineVisible) {
      applyStrokePaint(
        canvasKit,
        strokePaint,
        data.lineStyle.color,
        data.lineStyle.alpha,
        data.lineStyle.width
      );
      canvas.drawPath(path, strokePaint);
    }

    path.delete();
    canvas.restore();
  }
}

function getPolylinePoints(data: GraphicsDataLike): number[] | null {
  const shapePts = data.shape.points;
  if (shapePts && shapePts.length >= 4) {
    return shapePts;
  }
  if (data.points && data.points.length >= 4) {
    return data.points;
  }
  return null;
}

function buildPathFromShape(canvasKit: CanvasKit, data: GraphicsDataLike): Path | null {
  const shape = data.shape;
  const path = new canvasKit.Path();

  switch (shape.type) {
    case SHAPES.RECT: {
      path.addRect([shape.x, shape.y, shape.x + shape.width, shape.y + shape.height]);
      break;
    }
    case SHAPES.CIRC: {
      path.addCircle(shape.x, shape.y, shape.radius ?? 0);
      break;
    }
    case SHAPES.ELIP: {
      // Pixi Ellipse: width/height — полуоси (см. drawEllipse в @pixi/graphics)
      path.addOval([
        shape.x - shape.width,
        shape.y - shape.height,
        shape.x + shape.width,
        shape.y + shape.height,
      ]);
      break;
    }
    case SHAPES.RREC: {
      const r = shape.radius ?? 0;
      path.addRRect(
        canvasKit.RRectXY(
          canvasKit.LTRBRect(
            shape.x,
            shape.y,
            shape.x + shape.width,
            shape.y + shape.height
          ),
          r,
          r
        )
      );
      break;
    }
    case SHAPES.POLY: {
      const pts = getPolylinePoints(data);
      if (!pts) {
        path.delete();
        return null;
      }
      path.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) {
        path.lineTo(pts[i], pts[i + 1]);
      }
      const closeStroke = (shape as { closeStroke?: boolean }).closeStroke;
      if (closeStroke !== false && pts.length >= 6) {
        path.close();
      }
      break;
    }
    default:
      path.delete();
      return null;
  }

  return path;
}
