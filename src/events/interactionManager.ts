import { Container, Point, type Application, type DisplayObject } from 'pixi.js-legacy';
import { displayObjectContainsGlobalPoint } from './graphicsHitTest';

type PointerPhase = 'pointerdown' | 'pointerup';

const interactiveTargets = new WeakSet<DisplayObject>();

/**
 * pointerdown / pointerup на обоих канвасах через единый hit-test
 * (не встроенный Pixi — он не видит линии и узкие фигуры).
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

  /** Обработчики .on('pointerdown'|'pointerup') на уже существующих объектах сцены. */
  registerPixiEvents(): void {
    this.walk(this.root, (obj) => this.attachPointerEvents(obj));
  }

  /** Подключить pointer-события к новому объекту (случайные фигуры и т.д.). */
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
    emitter.on('pointerdown', () => {
      this.onLog(`${name} pointerdown!`);
    });
    emitter.on('pointerup', () => {
      this.onLog(`${name} pointerup!`);
    });
  }

  bindPixiCanvas(): void {
    this.bindCanvas(this.pixiCanvas);
  }

  bindSkiaCanvas(): void {
    this.bindCanvas(this.skiaCanvas);
  }

  syncTransforms(): void {
    this.app.render();
    this.root.updateTransform();
  }

  private bindCanvas(canvas: HTMLCanvasElement): void {
    canvas.style.touchAction = 'none';

    const handle = (phase: PointerPhase, e: PointerEvent) => {
      e.preventDefault();
      const { x, y } = this.clientToCanvas(canvas, e.clientX, e.clientY);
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
      const { x, y } = this.clientToCanvas(canvas, e.clientX, e.clientY);
      const hit = this.hitTestScene(x, y);
      canvas.style.cursor = hit ? 'pointer' : 'default';
    });
  }

  private dispatchPointer(phase: PointerPhase, x: number, y: number): void {
    this.root.updateTransform();

    if (phase === 'pointerdown') {
      const hit = this.hitTestScene(x, y);
      this.activeTarget = hit;
      if (hit) {
        this.emitPointer(hit, phase, x, y);
      }
      return;
    }

    const target = this.activeTarget ?? this.hitTestScene(x, y);
    this.activeTarget = null;
    if (target) {
      this.emitPointer(target, phase, x, y);
    }
  }

  private emitPointer(target: DisplayObject, phase: PointerPhase, x: number, y: number): void {
    const emitter = target as DisplayObject & {
      emit?: (event: string, payload?: object) => void;
    };
    if (typeof emitter.emit !== 'function') {
      return;
    }

    emitter.emit(phase, {
      type: phase,
      global: new Point(x, y),
      pointerType: 'mouse',
    });
  }

  private clientToCanvas(
    canvas: HTMLCanvasElement,
    clientX: number,
    clientY: number
  ): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  private hitTestScene(x: number, y: number): DisplayObject | null {
    const global = new Point(x, y);

    const testNode = (obj: DisplayObject): DisplayObject | null => {
      if (!obj.visible || obj.alpha <= 0) {
        return null;
      }

      const container = obj as Container;
      if (container.children?.length) {
        for (let i = container.children.length - 1; i >= 0; i--) {
          const found = testNode(container.children[i]);
          if (found) {
            return found;
          }
        }
      }

      if (!this.isInteractive(obj)) {
        return null;
      }

      if (displayObjectContainsGlobalPoint(obj, global)) {
        return obj;
      }

      return null;
    };

    for (let i = this.root.children.length - 1; i >= 0; i--) {
      const found = testNode(this.root.children[i]);
      if (found) {
        return found;
      }
    }

    return null;
  }

  private isInteractive(obj: DisplayObject): boolean {
    return interactiveTargets.has(obj);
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

/** Помечаем объект интерактивным для нашего hit-test (не federated Pixi). */
export function enableInteractive(obj: DisplayObject): void {
  interactiveTargets.add(obj);
  obj.eventMode = 'none';
  obj.cursor = 'pointer';
}
