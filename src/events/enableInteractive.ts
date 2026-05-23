import type { DisplayObject } from 'pixi.js-legacy';

/** Объекты, участвующие в кастомном hit-test (см. README, раздел «Допущения»). */
const interactiveTargets = new WeakSet<DisplayObject>();

/**
 * Помечает DisplayObject интерактивным для нашего hit-test.
 * eventMode = 'none' — отключает встроенный EventSystem Pixi (линии/узкие фигуры).
 */
export function enableInteractive(obj: DisplayObject): void {
  interactiveTargets.add(obj);
  obj.eventMode = 'none';
  obj.cursor = 'pointer';
}

export function isInteractiveTarget(obj: DisplayObject): boolean {
  return interactiveTargets.has(obj);
}
