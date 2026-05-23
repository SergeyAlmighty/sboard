import * as PIXI from 'pixi.js-legacy';
import { loadCanvasKit } from './skia/canvasKitLoader';
import { SkiaRenderer } from './skia/SkiaRenderer';
import { PdfExporter } from './pdf/pdfExporter';
import { InteractionManager } from './events/interactionManager';
import { buildDemoScene } from './scene/demoScene';
import { addRandomShape } from './scene/randomShape';

const WIDTH = 800;
const HEIGHT = 500;

const statusEl = document.getElementById('status')!;
const logEl = document.getElementById('event-log')!;
const pixiHost = document.getElementById('pixi-host')!;
const skiaCanvas = document.getElementById('skia-canvas') as HTMLCanvasElement;

function log(message: string): void {
  const line = `[${new Date().toLocaleTimeString()}] ${message}\n`;
  logEl.textContent = line + logEl.textContent;
  console.log(message);
}

function setStatus(text: string): void {
  statusEl.textContent = text;
}

async function bootstrap(): Promise<void> {
  setStatus('Загрузка CanvasKit WASM…');

  const canvasKit = await loadCanvasKit();
  const skiaRenderer = new SkiaRenderer(canvasKit);
  skiaRenderer.bindHtmlCanvas(skiaCanvas);

  const app = new PIXI.Application({
    width: WIDTH,
    height: HEIGHT,
    backgroundColor: 0x2a2a3e,
    forceCanvas: true,
    antialias: true,
  });

  pixiHost.appendChild(app.view as HTMLCanvasElement);

  const { mainContainer, dynamicLayer } = buildDemoScene();
  app.stage.addChild(mainContainer);

  const pixiCanvas = app.view as HTMLCanvasElement;
  const interaction = new InteractionManager(
    app,
    mainContainer,
    pixiCanvas,
    skiaCanvas,
    log
  );
  interaction.registerPixiEvents();
  interaction.bindPixiCanvas();
  interaction.bindSkiaCanvas();

  const pdfExporter = new PdfExporter(canvasKit, skiaRenderer);

  let skiaRendering = false;
  let skiaRenderPending = false;

  const refreshSkia = async () => {
    if (skiaRendering) {
      skiaRenderPending = true;
      return;
    }
    skiaRendering = true;
    do {
      skiaRenderPending = false;
      interaction.syncTransforms();
      await skiaRenderer.renderToSurface(mainContainer, WIDTH, HEIGHT);
    } while (skiaRenderPending);
    skiaRendering = false;
  };

  await refreshSkia();
  setStatus('Готово');

  document.getElementById('btn-random')!.addEventListener('click', async () => {
    const shape = addRandomShape(dynamicLayer);
    interaction.attachPointerEvents(shape);
    app.render();
    await refreshSkia();
    setStatus('Добавлена случайная фигура');
  });

  document.getElementById('btn-refresh-skia')!.addEventListener('click', async () => {
    await refreshSkia();
    setStatus('Skia обновлён');
  });

  document.getElementById('btn-export-pdf')!.addEventListener('click', async () => {
    try {
      setStatus('Экспорт PDF…');
      app.render();
      mainContainer.updateTransform();
      await pdfExporter.exportScene(mainContainer, WIDTH, HEIGHT);
      setStatus('PDF сохранён');
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setStatus(`Ошибка PDF: ${msg}`);
      log(`PDF error: ${msg}`);
    }
  });

  document.getElementById('btn-clear')!.addEventListener('click', async () => {
    dynamicLayer.removeChildren();
    app.render();
    await refreshSkia();
    setStatus('Динамические фигуры удалены');
  });

  app.ticker.add(() => {
    /* Pixi обновляет сцену; Skia — по кнопке или после действий */
  });
}

bootstrap().catch((err) => {
  setStatus(`Ошибка: ${err}`);
  console.error(err);
});
