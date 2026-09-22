/** Shared painted item art for the room and its inspection panel. */
export function WaterJugArtwork({ className, label }: { className?: string; label?: string }) {
  return <svg className={className} viewBox="185 34 965 1187" role={label ? "img" : undefined} aria-label={label} aria-hidden={!label}>
    <image href="/living-dungeon/items/water-jug-v1.webp" width="1254" height="1254" />
  </svg>;
}
