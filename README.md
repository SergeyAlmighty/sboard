# Pixi.js + Skia — тестовое задание

Приложение на **TypeScript**, объединяющее **pixi.js-legacy 7.2.4** (`forceCanvas: true`) и **Skia (CanvasKit WASM)**:

- обёртка `SkiaRenderer` / `PixiToSkiaConverter` — рендер `PIXI.Container` на Skia с учётом трансформаций;
- поддержка `PIXI.Graphics` (заливки, линии, `drawRect`, `drawEllipse`, `moveTo`/`lineTo`) и `PIXI.Sprite`;
- **векторный экспорт в PDF** через Skia PDF backend (`MakePDFDocument`);
- события `pointerdown` / `pointerup` на канвасе Pixi и на канвасе Skia (hit-test);
- кнопка «Случайная фигура» для проверки интерактивности.

## Требования

- Node.js 18+
- npm

## Запуск

```bash
npm install
npm run dev
```

Откройте адрес из консоли (обычно http://localhost:5173).

Сборка:

```bash
npm run build
npm run preview
```

## Структура проекта

```
src/
  main.ts                 — точка входа, UI
  scene/                  — демо-сцена из задания
  skia/
    ISkiaRenderer.ts      — интерфейс обёртки
    SkiaRenderer.ts       — реализация
    PixiToSkiaConverter.ts
    graphicsConverter.ts
    spriteConverter.ts
  pdf/pdfExporter.ts      — экспорт PDF
  events/
    interactionManager.ts
    graphicsHitTest.ts  — кастомный hit-test для Graphics
public/
  canvaskit-pdf.wasm      — копируется при npm install
```

## WASM (Skia)

При `npm install` скрипт `postinstall` копирует `canvaskit-pdf.wasm` из пакета `html2pdf-skia` (сборка `@rollerbird/canvaskit-wasm-pdf` с поддержкой PDF) в `public/`.

## Использование API

```typescript
import { loadCanvasKit } from './skia/canvasKitLoader';
import { SkiaRenderer } from './skia/SkiaRenderer';

const canvasKit = await loadCanvasKit();
const renderer = new SkiaRenderer(canvasKit);
renderer.bindHtmlCanvas(document.getElementById('skia-canvas'));
await renderer.renderToSurface(pixiContainer, 800, 500);
```

Конвертация контейнера (как в задании):

```typescript
const convertPixiContainerToSkia = async (container: PIXI.Container) => {
  await renderer.renderToSurface(container, width, height);
};
```

## Допущения

### Hit-test и события pointer

События `pointerdown` / `pointerup` на **обоих** канвасах обрабатываются через общий кастомный hit-test (`src/events/graphicsHitTest.ts`, `InteractionManager`), а не через полностью штатные механизмы ни Pixi, ни Skia:

| Подход | Почему не используется в демо |
|--------|-------------------------------|
| **Pixi** `eventMode = 'static'` + встроенный EventSystem (`container.interactive` в v7) | Для **линий** (`moveTo` / `lineTo`) и **узких** фигур встроенный hit-test опирается на `getBounds()` / `hitArea`. Без явного `hitArea` линии и тонкие прямоугольники часто не попадают под курсор и клик. Ручной `hitArea` на каждый сегмент линии — громоздко и дублирует геометрию. |
| **CanvasKit** (`canvaskit-wasm-pdf`) `path.contains(x, y)` | Для **заливок** (rect, ellipse) `contains` работает предсказуемо. Для **обводок-линий** (stroke без замкнутой заливки) попадание по клику через `contains` **не соответствует** ожидаемой «толщине линии» — фактически не пригодно для hit-test линий из задания (`g3`, `g4`, случайные линии). |

**Что сделано вместо этого:** hit-test по данным `PIXI.Graphics.geometry` — заливка через `shape.contains`, обводка — расстояние от точки до отрезков полилинии с учётом `lineStyle.width`. Один и тот же алгоритм обслуживает Pixi-канвас и Skia-канвас (координаты сцены совпадают с размером 800×500).

Интерактивные объекты помечаются `enableInteractive()` (`eventMode = 'none'`, чтобы не дублировать обработку со встроенным EventSystem Pixi). Обработчики `.on('pointerdown'|'pointerup')` вешаются явно; для **новых** случайных фигур — `attachPointerEvents()` после добавления на сцену.

### Рендер Skia

- Skia-канвас **не** синхронизируется с каждым кадром Pixi ticker — перерисовка по действиям пользователя (добавление/очистка фигур, кнопка «Обновить Skia»). Это упрощение демо, не требование задания.
- Конвертация Pixi → Skia идёт по `graphicsData` / путям, а не через снимок Pixi-canvas.

### Прочее

- Версия Pixi: **pixi.js-legacy@7.2.4** (как в задании `7.2.4-legacy`) с `forceCanvas: true`.
- PDF содержит векторные пути (не растровый снимок canvas).
- Для спрайтов нужны загруженные текстуры (PNG); демо-сцена построена на `Graphics`.
