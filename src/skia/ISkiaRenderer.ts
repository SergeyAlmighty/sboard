import type { Container } from 'pixi.js-legacy';
import type { Canvas, CanvasKit } from '@rollerbird/canvaskit-wasm-pdf';

/** Интерфейс обёртки Skia: принимает PIXI.Container и рисует на Skia Canvas. */
export interface ISkiaRenderer {
  readonly canvasKit: CanvasKit;
  /** Отрисовка контейнера Pixi на целевой Skia-canvas. */
  renderContainer(container: Container, target: Canvas, width: number, height: number): void;
}
