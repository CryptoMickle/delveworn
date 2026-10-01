/** Use the browser's displayed hit stack, including bench items and animated
 * sprites, rather than changing the saved room geometry to make things clickable. */
export function sceneInspectionTargets(room:HTMLElement, x:number, y:number):string[] {
  const ids=new Set<string>();
  for(const element of room.ownerDocument.elementsFromPoint(x,y)){
    const button=element.closest<HTMLButtonElement>('button[data-scene-target]');
    if(!button || !room.contains(button) || button.disabled)continue;
    const id=button.dataset.sceneTarget;
    if(id)ids.add(id);
  }
  return [...ids];
}
