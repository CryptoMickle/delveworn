/** Shared geometry for rendering and floor navigation, without UI imports. */
export const WALL_TORCH_POSITION = { left: 34.5, top: 15.5 };
export const WORKBENCH_WIDTH = 300;
export const WORKBENCH_ASPECT = 1942 / 809;
export function onWorkbench(item: { place: string; id: string; water?: number }) {
  return item.place === "table" && (item.water !== undefined || item.id === "bell" || item.id === "archive-thud-record");
}
