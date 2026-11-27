// Coordinates are measured on the 768 × 512 proof of each original painting.
// A native state leaves the original masonry, stairs or gate exactly as painted.
const gate = (id, box, closed, open, detail = {}) => ({ id, box, closed, open, ...detail });
const side = (id, closed = 'iron', open = 'native') => gate(id,[690,124,63,166],closed,open,{shape:'side'});
export const rooms = [
  [0,'milo-room',[
    gate('door',[629,2,74,76],'iron','tunnel',{rim:true}),
    gate('discovery-stairs',[40,208,86,64],'wood','stairs',{shape:'hatch',optional:true}),
    gate('discovery-wall',[66,2,66,71],'crack','breach',{optional:true,broken:'breach',shape:'breach'}),
    gate('discovery-face',[332,0,100,77],'native','mouth',{optional:true})]],
  [1,'kevin-room',[
    gate('stores-door',[333,0,104,68],'native','tunnel',{shape:'low-arch'}),
    gate('supply-hatch',[55,3,55,65],'iron','stairs',{rim:true,optional:true})]],
  [2,'archive-room',[
    gate('archive-door',[652,0,57,91],'wood','tunnel',{rim:true}),
    gate('conduit',[76,9,41,56],'wood','iron',{rim:true,optional:true,broken:'breach'})]],
  [3,'echo-room',[gate('echo-door',[643,1,65,77],'iron','tunnel',{rim:true})]],
  [5,'overgrown-room',[gate('alcove-return',[650,3,64,72],'iron','stairs',{rim:true})]],
  [6,'flooded-works',[side('works-exit')]],
  [7,'beast-pens',[gate('pens-exit',[565,0,125,93],'native','tunnel',{shape:'square'})]],
  [8,'old-lift',[gate('lift-exit',[326,0,114,128],'iron','native',{shape:'square'})]],
  [9,'broken-foundry',[side('foundry-exit')]],
  [10,'overseer-office',[side('office-exit','native','tunnel')]],
  [11,'dungeon-heart',[side('heart-exit')]],
  [12,'discovery/undercroft',[gate('undercroft-return',[87,0,104,150],'iron','native',{shape:'stairs'})]],
  [13,'discovery/safari-river',[gate('safari-return',[58,15,41,78],'wood','native',{shape:'square',hit:[35,0,99,117]})]],
  [14,'discovery/face-passage',[
    gate('face-return',[131,47,73,65],'iron','native',{shape:'low-arch',hit:[113,20,111,99]}),
    gate('hidden-court-door',[581,0,82,91],'seam','tunnel',{hidden:'native',shape:'low-arch'})]],
  [15,'discovery/hidden-court',[gate('court-return',[21,90,59,114],'wood','tunnel',{shape:'left',rim:true})]]
];
