import * as PIXI from 'pixi.js-legacy';
import { enableInteractive } from '../events/interactionManager';

/** Демо-сцена и контейнер для динамических фигур. */
export interface DemoScene {
  mainContainer: PIXI.Container;
  dynamicLayer: PIXI.Container;
}

export function buildDemoScene(): DemoScene {
  const mainContainer = new PIXI.Container();
  const subContainer = new PIXI.Container();
  const dynamicLayer = new PIXI.Container();
  dynamicLayer.name = 'dynamicLayer';

  const g1 = new PIXI.Graphics();
  g1.name = 'g1';
  g1.beginFill(0xff0000).drawEllipse(0, 0, 200, 100).endFill();
  g1.position.set(200, 100);
  g1.angle = 30;
  enableInteractive(g1);

  const g2 = new PIXI.Graphics();
  g2.name = 'g2';
  g2.beginFill(0x0000ff).drawRect(-50, -75, 100, 150).endFill();
  g2.position.set(120, 60);
  g2.angle = 15;
  g2.scale.set(1.5, 1.7);
  enableInteractive(g2);

  const g3 = new PIXI.Graphics();
  g3.name = 'g3';
  g3.lineStyle(10, 0xffffff, 1).moveTo(0, 0).lineTo(150, 100);
  g3.angle = -20;
  enableInteractive(g3);

  const g4 = new PIXI.Graphics();
  g4.name = 'g4';
  g4.lineStyle(10, 0xffff00, 1).moveTo(0, 70).lineTo(150, -30);
  g4.angle = 20;
  enableInteractive(g4);

  subContainer.position.set(75, 50);
  subContainer.addChild(g3, g4);

  mainContainer.addChild(subContainer, g1, g2, dynamicLayer);

  return { mainContainer, dynamicLayer };
}
