/**
 * Точка входа: запуск демо-приложения (Pixi + Skia + PDF).
 * @see DemoApp — композиция модулей
 */
import { DemoApp } from './app/DemoApp';
import { StatusLog } from './ui/statusLog';

const ui = new StatusLog(
  document.getElementById('status')!,
  document.getElementById('event-log')!
);

const app = new DemoApp(
  document.getElementById('pixi-host')!,
  document.getElementById('skia-canvas') as HTMLCanvasElement,
  ui
);

app.start().catch((err) => {
  ui.setStatus(`Ошибка: ${err}`);
  console.error(err);
});
