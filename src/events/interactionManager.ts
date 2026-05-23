import { Container, type Application, type DisplayObject } from 'pixi.js-legacy';
import { clientToCanvasCoords } from '../utils/canvasCoords';
import { emitPointerEvent, type PointerPhase } from './pointerEmitter';
import { hitTestScene } from './sceneHitTest';

/**
 * События pointerdown / pointerup на Pixi- и Skia-канвасах.
 * Единый кастомный hit-test (линии и узкие фигуры) — см. README «Допущения».
 */
export class InteractionManager {
  private activeTarget: DisplayObject | null = null;

  constructor(
    private readonly app: Application,
    private readonly root: Container,
    private readonly pixiCanvas: HTMLCanvasElement,
    private readonly skiaCanvas: HTMLCanvasElement,
    private readonly onLog: (message: string) => void
  ) {}

  /** .on('pointerdown'|'pointerup') для объектов, уже на сцене при старте. */
  registerPixiEvents(): void {
    this.walk(this.root, (obj) => this.attachPointerEvents(obj));
  }

  /** Подключить обработчики к объекту, добавленному после старта (случайные фигуры). */
  attachPointerEvents(obj: DisplayObject): void {
    const emitter = obj as DisplayObject & {
      on?: (event: string, fn: () => void) => void;
      _pointerHandlersAttached?: boolean;
    };
    if (typeof emitter.on !== 'function' || emitter._pointerHandlersAttached) {
      return;
    }
    emitter._pointerHandlersAttached = true;

    const name = this.label(obj);
    emitter.on('pointerdown', () => this.onLog(`${name} pointerdown!`));
    emitter.on('pointerup', () => this.onLog(`${name} pointerup!`));
  }

  bindPixiCanvas(): void {
    this.bindCanvas(this.pixiCanvas);
  }

  bindSkiaCanvas(): void {
    this.bindCanvas(this.skiaCanvas);
  }

  /** Синхронизация worldTransform перед Skia-рендером и hit-test. */
  syncTransforms(): void {
    this.app.render();
    this.root.updateTransform();
  }

  private bindCanvas(canvas: HTMLCanvasElement): void {
    canvas.style.touchAction = 'none';

    const handle = (phase: PointerPhase, e: PointerEvent) => {
      e.preventDefault();
      const { x, y } = clientToCanvasCoords(canvas, e.clientX, e.clientY);
      this.dispatchPointer(phase, x, y);
    };

    canvas.addEventListener('pointerdown', (e) => handle('pointerdown', e));
    canvas.addEventListener('pointerup', (e) => handle('pointerup', e));
    canvas.addEventListener('pointercancel', (e) => handle('pointerup', e));
    canvas.addEventListener('pointerleave', (e) => {
      if (this.activeTarget) {
        handle('pointerup', e);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      const { x, y } = clientToCanvasCoords(canvas, e.clientX, e.clientY);
      this.root.updateTransform();
      const hit = hitTestScene(this.root, x, y);
      canvas.style.cursor = hit ? 'pointer' : 'default';
    });
  }

  private dispatchPointer(phase: PointerPhase, x: number, y: number): void {
    this.root.updateTransform();

    if (phase === 'pointerdown') {
      const hit = hitTestScene(this.root, x, y);
      this.activeTarget = hit;
      if (hit) {
        emitPointerEvent(hit, phase, x, y);
      }
      return;
    }

    const target = this.activeTarget ?? hitTestScene(this.root, x, y);
    this.activeTarget = null;
    if (target) {
      emitPointerEvent(target, phase, x, y);
    }
  }

  private walk(node: Container, fn: (o: DisplayObject) => void): void {
    for (const child of node.children) {
      fn(child);
      if (child instanceof Container && child.children.length) {
        this.walk(child, fn);
      }
    }
  }

  private label(obj: DisplayObject): string {
    return (obj as DisplayObject & { name?: string }).name || obj.constructor.name;
  }
}

export { enableInteractive } from './enableInteractive';
