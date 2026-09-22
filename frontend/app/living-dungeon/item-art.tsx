/** Shared painted item art for the room and its inspection panel. */
export function WaterJugArtwork({ className, label }: { className?: string; label?: string }) {
  return <svg className={className} viewBox="185 34 965 1187" role={label ? "img" : undefined} aria-label={label} aria-hidden={!label}>
    <image href="/living-dungeon/items/water-jug-v1.webp" width="1254" height="1254" />
  </svg>;
}

export const WORKBENCH_WIDTH = 360;
export const WORKBENCH_ASPECT = 1942 / 809;
export function WorkbenchArtwork() {
  return <svg viewBox="0 0 1942 809" aria-hidden="true">
    <image href="/living-dungeon/items/workbench-v1.webp" width="1942" height="809" />
  </svg>;
}

/** Fixed room fixtures stay on the floor; loose water vessels and bells sit on the bench. */
export function onWorkbench(item: { place: string; id: string; water?: number }) {
  return item.place === "table" && (item.water !== undefined || item.id === "bell");
}
