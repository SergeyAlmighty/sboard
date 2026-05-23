import { Graphics, Point, Sprite, type DisplayObject } from 'pixi.js-legacy';
import { prepareGraphicsGeometry } from '../skia/graphicsConverter';

const _local = new Point();
const _shapeLocal = new Point();

interface GraphicsDataLike {
  shape: { type: number; contains?: (x: number, y: number) => boolean };
  fillStyle: { visible?: boolean; alpha?: number };
  lineStyle: { visible?: boolean; width?: number; alpha?: number };
  matrix?: { applyInverse: (p: Point, out: Point) => Point } | null;
  points?: number[];
}

/**
 * Hit-test Graphics в тех же координатах, что и отрисовка Skia:
 * fill — shape.contains, stroke — расстояние до отрезков линии.
 */
export function graphicsContainsGlobalPoint(graphics: Graphics, global: Point): boolean {
  prepareGraphicsGeometry(graphics);
  const geometry = graphics.geometry;
  if (!geometry?.graphicsData?.length) {
    return false;
  }

  graphics.worldTransform.applyInverse(global, _local);

  for (const raw of geometry.graphicsData as GraphicsDataLike[]) {
    if (raw.matrix) {
      raw.matrix.applyInverse(_local, _shapeLocal);
    } else {
      _shapeLocal.copyFrom(_local);
    }

    const fillVisible =
      raw.fillStyle?.visible !== false && (raw.fillStyle?.alpha ?? 0) > 0;
    if (fillVisible && raw.shape?.contains?.(_shapeLocal.x, _shapeLocal.y)) {
      return true;
    }

    const lineVisible =
      raw.lineStyle?.visible !== false &&
      (raw.lineStyle?.width ?? 0) > 0 &&
      (raw.lineStyle?.alpha ?? 0) > 0;
    const pts = raw.points;
    if (lineVisible && pts && pts.length >= 4) {
      const half = (raw.lineStyle?.width ?? 1) / 2;
      if (hitPolyline(pts, _shapeLocal.x, _shapeLocal.y, half)) {
        return true;
      }
    }
  }

  return false;
}

function hitPolyline(
  points: number[],
  x: number,
  y: number,
  tolerance: number
): boolean {
  const tol2 = tolerance * tolerance;
  for (let i = 0; i < points.length - 2; i += 2) {
    const x1 = points[i];
    const y1 = points[i + 1];
    const x2 = points[i + 2];
    const y2 = points[i + 3];
    if (distToSegmentSq(x, y, x1, y1, x2, y2) <= tol2) {
      return true;
    }
  }
  return false;
}

function distToSegmentSq(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const ox = px - x1;
    const oy = py - y1;
    return ox * ox + oy * oy;
  }
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  const ox = px - cx;
  const oy = py - cy;
  return ox * ox + oy * oy;
}

export function displayObjectContainsGlobalPoint(
  obj: DisplayObject,
  global: Point
): boolean {
  if (obj instanceof Graphics) {
    return graphicsContainsGlobalPoint(obj, global);
  }

  if (obj instanceof Sprite) {
    return obj.containsPoint(global);
  }

  return false;
}
