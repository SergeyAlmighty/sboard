import type { Application, Container } from 'pixi.js-legacy';
import { SCENE_HEIGHT, SCENE_WIDTH } from '../config/constants';
import { InteractionManager } from '../events/interactionManager';
import { PdfExporter } from '../pdf/pdfExporter';
import { buildDemoScene } from '../scene/demoScene';
import { addRandomShape } from '../scene/randomShape';
import { loadCanvasKit, SkiaRenderer } from '../skia';
import type { StatusLog } from '../ui/statusLog';
import { createPixiApp } from './createPixiApp';
import { SkiaRefreshQueue } from './SkiaRefreshQueue';

/**
 * Сборка приложения: Pixi + Skia + PDF + UI + события pointer.
 * Точка композиции модулей (main.ts только запускает DemoApp).
 */
export class DemoApp {
  private app!: Application;
  private mainContainer!: Container;
  private dynamicLayer!: Container;
  private skiaRenderer!: SkiaRenderer;
  private skiaQueue!: SkiaRefreshQueue;
  private interaction!: InteractionManager;

  constructor(
    private readonly pixiHost: HTMLElement,
    private readonly skiaCanvas: HTMLCanvasElement,
    private readonly ui: StatusLog
  ) {}

  async start(): Promise<void> {
    this.ui.setStatus('Загрузка CanvasKit WASM…');

    const canvasKit = await loadCanvasKit();
    this.skiaRenderer = new SkiaRenderer(canvasKit);
    this.skiaRenderer.bindHtmlCanvas(this.skiaCanvas);

    this.app = createPixiApp(this.pixiHost);
    const scene = buildDemoScene();
    this.mainContainer = scene.mainContainer;
    this.dynamicLayer = scene.dynamicLayer;
    this.app.stage.addChild(this.mainContainer);

    const pixiCanvas = this.app.view as HTMLCanvasElement;
    this.interaction = new InteractionManager(
      this.app,
      this.mainContainer,
      pixiCanvas,
      this.skiaCanvas,
      (msg) => this.ui.log(msg)
    );
    this.interaction.registerPixiEvents();
    this.interaction.bindPixiCanvas();
    this.interaction.bindSkiaCanvas();

    this.skiaQueue = new SkiaRefreshQueue(
      this.skiaRenderer,
      this.mainContainer,
      SCENE_WIDTH,
      SCENE_HEIGHT,
      () => this.interaction.syncTransforms()
    );

    const pdfExporter = new PdfExporter(canvasKit, this.skiaRenderer);
    this.bindToolbar(pdfExporter);

    await this.skiaQueue.refresh();
    this.ui.setStatus('Готово');
  }

  private bindToolbar(pdfExporter: PdfExporter): void {
    document.getElementById('btn-random')!.addEventListener('click', async () => {
      addRandomShape(this.dynamicLayer, (shape) => {
        this.interaction.attachPointerEvents(shape);
      });
      this.app.render();
      await this.skiaQueue.refresh();
      this.ui.setStatus('Добавлена случайная фигура');
    });

    document.getElementById('btn-refresh-skia')!.addEventListener('click', async () => {
      await this.skiaQueue.refresh();
      this.ui.setStatus('Skia обновлён');
    });

    document.getElementById('btn-export-pdf')!.addEventListener('click', async () => {
      try {
        this.ui.setStatus('Экспорт PDF…');
        this.app.render();
        this.mainContainer.updateTransform();
        await pdfExporter.exportScene(this.mainContainer, SCENE_WIDTH, SCENE_HEIGHT);
        this.ui.setStatus('PDF сохранён');
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        this.ui.setStatus(`Ошибка PDF: ${msg}`);
        this.ui.log(`PDF error: ${msg}`);
      }
    });

    document.getElementById('btn-clear')!.addEventListener('click', async () => {
      this.dynamicLayer.removeChildren();
      this.app.render();
      await this.skiaQueue.refresh();
      this.ui.setStatus('Динамические фигуры удалены');
    });
  }
}
