/** Shared painted item art for the room and its inspection panel. */
export function WaterJugArtwork({ className, label }: { className?: string; label?: string }) {
  return <svg className={className} viewBox="185 34 965 1187" role={label ? "img" : undefined} aria-label={label} aria-hidden={!label}>
    <image href="/living-dungeon/items/water-jug-v1.webp" width="1254" height="1254" />
  </svg>;
}

/** Both states share a frame, so the iron mounting stays fixed when the flame goes out. */
export function WallTorchArtwork({ lit, className, label }: { lit: boolean; className?: string; label?: string }) {
  return <svg className={className} viewBox="350 40 370 1400" role={label ? "img" : undefined} aria-label={label} aria-hidden={!label} data-torch-state={lit ? "lit" : "unlit"}>
    <image href={`/living-dungeon/items/wall-torch-${lit ? "lit" : "unlit"}-v1.webp`} width="1024" height="1536" />
  </svg>;
}

/** Bottom of the shaft, on the back wall above the floor seam in each room painting. */
export { WALL_TORCH_POSITION, WORKBENCH_WIDTH, WORKBENCH_ASPECT, onWorkbench } from "./item-layout";

export function WorkbenchArtwork() {
  return <svg viewBox="0 0 1942 809" aria-hidden="true">
    <image href="/living-dungeon/items/workbench-v1.webp" width="1942" height="809" />
  </svg>;
}
