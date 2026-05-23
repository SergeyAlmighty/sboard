import * as PIXI from 'pixi.js-legacy';
import { enableInteractive } from '../events/interactionManager';

const COLORS = [0xff6b6b, 0x4ecdc4, 0xffe66d, 0x95e1d3, 0xaa96da, 0xfcbad3];

/** Добавляет случайную фигуру или линию в слой. */
export function addRandomShape(
  layer: PIXI.Container,
  onCreated?: (shape: PIXI.Graphics) => void
): PIXI.Graphics {
  const g = new PIXI.Graphics();
  g.name = `random_${Date.now()}`;

  const x = 80 + Math.random() * 520;
  const y = 80 + Math.random() * 300;
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];

  g.position.set(x, y);
  g.angle = Math.random() * 60 - 30;
  g.scale.set(0.6 + Math.random() * 0.8);

  if (Math.random() > 0.5) {
    const w = 40 + Math.random() * 120;
    const h = 30 + Math.random() * 90;
    if (Math.random() > 0.5) {
      g.beginFill(color, 0.85).drawEllipse(0, 0, w, h).endFill();
    } else {
      g.beginFill(color, 0.85).drawRect(-w / 2, -h / 2, w, h).endFill();
    }
  } else {
    const w = 8 + Math.random() * 12;
    g.lineStyle(w, color, 1)
      .moveTo(0, 0)
      .lineTo(80 + Math.random() * 120, Math.random() * 80 - 40);
  }

  // Линии без endFill() остаются в currentPath до render — фиксируем сразу
  g.finishPoly();
  enableInteractive(g);

  layer.addChild(g);
  onCreated?.(g);
  return g;
}
