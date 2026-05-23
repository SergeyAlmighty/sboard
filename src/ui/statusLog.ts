/**
 * Простой UI: строка статуса и лог событий pointer.
 */
export class StatusLog {
  constructor(
    private readonly statusEl: HTMLElement,
    private readonly logEl: HTMLElement
  ) {}

  setStatus(text: string): void {
    this.statusEl.textContent = text;
  }

  log(message: string): void {
    const line = `[${new Date().toLocaleTimeString()}] ${message}\n`;
    this.logEl.textContent = line + this.logEl.textContent;
    console.log(message);
  }
}
