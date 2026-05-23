import type { Container } from 'pixi.js-legacy';
import type { SkiaRenderer } from './SkiaRenderer';

/**
 * Конвертация PIXI.Container в отрисовку Skia.
 */
export async function convertPixiContainerToSkia(
  container: Container,
  renderer: SkiaRenderer,
  width: number,
  height: number
): Promise<void> {
  await renderer.renderToSurface(container, width, height);
}
