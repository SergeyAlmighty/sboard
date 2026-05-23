import type { Container } from 'pixi.js-legacy';
import type { SkiaRenderer } from './SkiaRenderer';

/**
 * Конвертация и отрисовка PIXI.Container на Skia.
 *
 * @example
 * const convertPixiContainerToSkia = createPixiToSkiaConverter(renderer, 800, 500);
 * await convertPixiContainerToSkia(mainContainer);
 */
export function createPixiToSkiaConverter(
  renderer: SkiaRenderer,
  width: number,
  height: number
): (container: Container) => Promise<void> {
  return (container: Container) => renderer.renderToSurface(container, width, height);
}
