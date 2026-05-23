import CanvasKitInit from '@rollerbird/canvaskit-wasm-pdf/bin/canvaskit-pdf.js';
import type { CanvasKit } from '@rollerbird/canvaskit-wasm-pdf';

let canvasKitPromise: Promise<CanvasKit> | null = null;

/** Загрузка Skia CanvasKit (WASM с поддержкой PDF). */
export function loadCanvasKit(): Promise<CanvasKit> {
  if (!canvasKitPromise) {
    canvasKitPromise = CanvasKitInit({
      locateFile: (file: string) => {
        if (file.endsWith('.wasm')) {
          return '/canvaskit-pdf.wasm';
        }
        return file;
      },
    }) as Promise<CanvasKit>;
  }
  return canvasKitPromise;
}
