type SafariDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };
type SafariElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

export function fullscreenElement(doc: Document = document): Element | null {
  return doc.fullscreenElement ?? (doc as SafariDocument).webkitFullscreenElement ?? null;
}
export async function enterFullscreen(element: HTMLElement): Promise<boolean> {
  if (element.requestFullscreen) { await element.requestFullscreen(); return true; }
  const safari = element as SafariElement;
  if (safari.webkitRequestFullscreen) { await safari.webkitRequestFullscreen(); return true; }
  return false;
}
export async function exitFullscreen(doc: Document = document): Promise<void> {
  if (doc.exitFullscreen) await doc.exitFullscreen();
  else await (doc as SafariDocument).webkitExitFullscreen?.();
}
export function standaloneDisplay(): boolean {
  return window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
