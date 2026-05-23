import { Point, type DisplayObject } from 'pixi.js-legacy';

export type PointerPhase = 'pointerdown' | 'pointerup';

/**
 * Имитация pointer-события для слушателей .on() на DisplayObject.
 * Кастомный hit-test на канвасе → emit для слушателей .on().
 */
export function emitPointerEvent(
  target: DisplayObject,
  phase: PointerPhase,
  canvasX: number,
  canvasY: number
): void {
  const emitter = target as DisplayObject & {
    emit?: (event: string, payload?: object) => void;
  };
  if (typeof emitter.emit !== 'function') {
    return;
  }

  emitter.emit(phase, {
    type: phase,
    global: new Point(canvasX, canvasY),
    pointerType: 'mouse',
  });
}
