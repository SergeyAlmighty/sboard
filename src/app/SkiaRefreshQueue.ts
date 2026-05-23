import type { Container } from 'pixi.js-legacy';
import type { SkiaRenderer } from '../skia/SkiaRenderer';

type SyncTransformsFn = () => void;

/**
 * Очередь перерисовки Skia-канваса (асинхронный renderToSurface).
 * Исключает параллельные вызовы и повторяет отложенный запрос после завершения.
 */
export class SkiaRefreshQueue {
  private rendering = false;
  private pending = false;

  constructor(
    private readonly renderer: SkiaRenderer,
    private readonly container: Container,
    private readonly width: number,
    private readonly height: number,
    private readonly syncTransforms: SyncTransformsFn
  ) {}

  async refresh(): Promise<void> {
    if (this.rendering) {
      this.pending = true;
      return;
    }
    this.rendering = true;
    do {
      this.pending = false;
      this.syncTransforms();
      await this.renderer.renderToSurface(this.container, this.width, this.height);
    } while (this.pending);
    this.rendering = false;
  }
}
