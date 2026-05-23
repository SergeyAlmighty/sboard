import * as PIXI from 'pixi.js-legacy';
import { PIXI_BACKGROUND, SCENE_HEIGHT, SCENE_WIDTH } from '../config/constants';

/**
 * PIXI.Application: legacy 7.2.4, forceCanvas: true.
 */
export function createPixiApp(host: HTMLElement): PIXI.Application {
  const app = new PIXI.Application({
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    backgroundColor: PIXI_BACKGROUND,
    forceCanvas: true,
    antialias: true,
  });

  host.appendChild(app.view as HTMLCanvasElement);
  return app;
}
