/// <reference types="vite/client" />

declare module '@rollerbird/canvaskit-wasm-pdf/bin/canvaskit-pdf.js' {
  import type { CanvasKit } from '@rollerbird/canvaskit-wasm-pdf';
  export default function CanvasKitInit(options?: {
    locateFile?: (file: string) => string;
  }): Promise<CanvasKit>;
}
