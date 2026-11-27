// Run from any directory with node frontend/scripts/room-art/bake.mjs.
// Wall inserts use the same pixels and light as the room. Only a changed
// aperture needs another image; a room with two doors never swaps both.
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { rooms } from './rooms.mjs';

const relative = file => fileURLToPath(new URL(file, import.meta.url));
const root = relative('../../public/living-dungeon/');
const dest = root + 'architecture/';
await mkdir(dest, {recursive:true});
const svg = (width,height,body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`);
const textures = {};
for (const [i,key] of ['wood','iron','tunnel','stairs'].entries()) {
  textures[key] = await sharp(relative('passage-materials.webp')).extract({left:416*(i%2)+2,top:416*Math.floor(i/2)+2,width:412,height:412}).png().toBuffer();
}
const manifest = {};
const aperture = {
  arch:'M6 97V41C6 0 94 0 94 41V97Z',
  'low-arch':'M4 98V24Q49 -8 96 24V98Z',
  square:'M2 0H98V99H2Z',
  stairs:'M25 0H99L82 96 2 98Z',
  side:'M5 45Q18 27 44 14Q69 -2 82 7Q96 18 97 36L96 62Q95 74 82 82L14 98Z',
  left:'M5 10Q8 0 19 3L75 24Q94 34 96 48L95 98 6 81Z',
  hatch:'M22 10 93 17 76 91 4 79Z',
  breach:'M5 91 15 67 7 57 24 43 19 29 38 26 44 10 64 17 72 10 77 31 92 35 86 54 98 65 84 86 59 90 36 99Z',
  mouth:'M24 83Q38 72 48 76Q60 70 75 83L77 96Q52 106 22 95Z',
};
const scaleBox = ([x,y,w,h]) => ({left:2*x,top:2*y,width:2*w,height:2*h});
async function paintState(original, gate, state) {
  const box=scaleBox(gate.box), {width:w,height:h}=box;
  const native=await sharp(original).extract(box).png().toBuffer();
  if (state === 'native') return native;
  const shape = aperture[state === 'mouth' ? 'mouth' : gate.shape ?? 'arch'];
  const svgPart = body => svg(w,h,`<g transform="scale(${w/100} ${h/100})">${body}</g>`);
  if (state === 'crack' || state === 'seam') {
    const fissure = state === 'crack' ? 'M18 7l14 13 -6 11 15 6 -4 16 10 5 -4 18 13 7 -2 12M39 42l16 -3 8 -15 10 1 4 -8M44 73l-17 -5 -8 7' : shape;
    return sharp(native).composite([{input:svgPart(`<path d="${fissure}" fill="none" stroke="#b49b72" opacity=".38" stroke-width="1.25" transform="translate(.6 .8)"/><path d="${fissure}" fill="none" stroke="#191813" opacity=".85" stroke-width="1.3"/>`)}]).png().toBuffer();
  }
  const texture=state === 'mouth' || state === 'breach' ? 'tunnel' : state;
  // Sloping jambs and floor hatches have a different vanishing direction.
  const transform=gate.shape === 'side' ? 'matrix(1,-.63,0,1.08,0,52)' : gate.shape === 'left' ? 'matrix(1,.37,0,1,0,-11)' : '';
  const light = new Set(['works-exit','heart-exit','alcove-return','supply-hatch','face-return','hidden-court-door','conduit']).has(gate.id) ? '#345649' : '#713d18';
  const art=svgPart(`<defs><clipPath id="hole"><path d="${shape}"/></clipPath><linearGradient id="depth" x2=".16" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#080b0e" stop-opacity=".45"/><stop offset=".73" stop-color="#100d0a" stop-opacity=".04"/><stop offset="1" stop-color="${light}" stop-opacity=".18"/></linearGradient></defs>
    ${gate.rim ? `<path d="${shape}" fill="none" stroke="#17140e" stroke-opacity=".7" stroke-width="6.5"/><path d="${shape}" fill="none" stroke="#99836a" stroke-opacity=".46" stroke-width="3.6"/>` : ''}
    <g clip-path="url(#hole)"><rect width="100" height="100" fill="#10120f"/>
    <g transform="${transform}"><image xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="data:image/png;base64,${textures[texture].toString('base64')}" x="0" y="${transform ? -30 : 0}" width="100" height="${transform ? 160 : 100}" preserveAspectRatio="none"/></g>
    <rect width="100" height="100" fill="${light}" opacity=".13"/><rect width="100" height="100" fill="url(#depth)"/>
    <path d="${shape}" fill="none" stroke="#080a09" stroke-width="5" opacity=".77"/></g>`);
  return sharp(native).composite([{input:art}]).png().toBuffer();
}

for (const [id,name,gates] of rooms) {
  const original=root+name+'-v1.webp';
  const layers=[], portals={};
  for (const gate of gates) {
    const base = gate.optional ? 'native' : gate.hidden ? gate.hidden : gate.open === 'native' ? 'native' : gate.closed;
    const box=scaleBox(gate.box);
    if (base !== 'native') layers.push({input:await paintState(original,gate,base),left:box.left,top:box.top});
    const states={};
    for (const kind of ['closed','open','broken','hidden']) {
      const material=gate[kind];
      if (!material || material===base) continue;
      const file=gate.id+'-'+material+'.webp';
      if (!Object.values(states).includes(file)) {
        const art=await paintState(original,gate,material);
        await sharp(art).webp({quality:91}).toFile(dest+file);
      }
      states[kind]=file;
    }
    portals[gate.id]={box:gate.box,...(gate.hit?{hit:gate.hit}:{}),states};
  }
  const asset = id < 12 ? 'items/workbench-v1.webp' : id===15 ? 'discovery/throne-v1.webp' : null;
  let furniture;
  if (asset) {
    const bench=id<12, width=bench?460:216, height=bench?192:260;
    const left=bench?446:660, top=bench?361:12;
    const warm=[0,2,7,9,15].includes(id);
    // The contact and cast shadows belong to the floor, not to a UI filter.
    const cx=left+width*.5, cy=top+height*.93;
    const shadow=svg(1536,1024,`<defs><radialGradient id="s"><stop stop-color="#0d0c09" stop-opacity=".85"/><stop offset=".55" stop-color="#14120c" stop-opacity=".46"/><stop offset="1" stop-color="#15120e" stop-opacity="0"/></radialGradient></defs><ellipse cx="${cx+width*.035}" cy="${cy+5}" rx="${width*.55}" ry="${height*.15}" fill="url(#s)"/>`);
    layers.push({input:shadow,left:0,top:0});
    const pixels=await sharp(root+asset).resize(width,height,{fit:'fill'}).modulate({brightness:warm?.79:.69,saturation:warm?.79:.6}).png().toBuffer();
    layers.push({input:pixels,left,top});
    furniture={box:[left/2,top/2,width/2,height/2],mask:asset};
  }
  // Original painted passages that never change need no overlay or duplicate backdrop.
  const background=layers.length?'architecture/'+id+'-room.webp':name+'-v1.webp';
  if(layers.length) await sharp(original).composite(layers).webp({quality:86,effort:5}).toFile(root+background);
  manifest[id]={background,portals,...(furniture?{furniture}:{})};
}
await writeFile(relative('../../app/living-dungeon/journey/room-architecture.json'),JSON.stringify(manifest,null,2)+'\n');
