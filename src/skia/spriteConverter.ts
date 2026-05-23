import type { Sprite } from 'pixi.js-legacy';
import type { Canvas, CanvasKit, Paint } from '@rollerbird/canvaskit-wasm-pdf';

const imageCache = new WeakMap<object, Promise<unknown>>();

/** Рисует PIXI.Sprite через Skia (текстура → SkImage). */
export async function drawSprite(
  canvasKit: CanvasKit,
  canvas: Canvas,
  sprite: Sprite,
  paint: Paint
): Promise<void> {
  const texture = sprite.texture;
  if (!texture?.valid) {
    return;
  }

  const resource = texture.baseTexture.resource as {
    source?: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement;
  };
  const source = resource?.source;

  if (!source) {
    return;
  }

  const skImage = await getSkImage(canvasKit, source);
  if (!skImage) {
    return;
  }

  const frame = texture.frame;
  const sx = sprite.scale?.x ?? 1;
  const sy = sprite.scale?.y ?? 1;
  const w = frame.width * sx;
  const h = frame.height * sy;

  const src: [number, number, number, number] = [
    frame.x,
    frame.y,
    frame.x + frame.width,
    frame.y + frame.height,
  ];
  const dst: [number, number, number, number] = [0, 0, w, h];

  paint.setAntiAlias(true);
  canvas.drawImageRect(skImage, src, dst, paint, false);
  skImage.delete();
}

async function getSkImage(
  canvasKit: CanvasKit,
  source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
): Promise<ReturnType<CanvasKit['MakeImageFromCanvasImageSource']> | null> {
  let loadPromise = imageCache.get(source);
  if (!loadPromise) {
    loadPromise = ensureSourceReady(source).then(() => {
      return canvasKit.MakeImageFromCanvasImageSource(source);
    });
    imageCache.set(source, loadPromise);
  }
  return (await loadPromise) as ReturnType<CanvasKit['MakeImageFromCanvasImageSource']> | null;
}

function ensureSourceReady(
  source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
): Promise<void> {
  if (source instanceof HTMLImageElement) {
    if (source.complete) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      source.onload = () => resolve();
      source.onerror = () => reject(new Error('Image load failed'));
    });
  }
  return Promise.resolve();
}
