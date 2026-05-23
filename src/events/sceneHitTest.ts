import { Container, Point, type DisplayObject } from 'pixi.js-legacy';
import { displayObjectContainsGlobalPoint } from './graphicsHitTest';
import { isInteractiveTarget } from './enableInteractive';

const _globalPoint = new Point();

/**
 * Hit-test по дереву контейнера: сверху вниз, с учётом видимости и интерактивности.
 */
export function hitTestScene(
  root: Container,
  canvasX: number,
  canvasY: number
): DisplayObject | null {
  _globalPoint.set(canvasX, canvasY);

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

    if (!isInteractiveTarget(obj)) {
      return null;
    }

    return displayObjectContainsGlobalPoint(obj, _globalPoint) ? obj : null;
  };

  for (let i = root.children.length - 1; i >= 0; i--) {
    const found = testNode(root.children[i]);
    if (found) {
      return found;
    }
  }

  return null;
}
