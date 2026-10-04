from pathlib import Path
from PIL import Image,ImageOps,ImageDraw
import json
base=Path('/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/audit/living-dungeon-campaign-2026-10-04')
order=['opening','stores','stores-repaired','alcove','archive','archive-closed','archive-read','echo','works','works-powered','pens','pens-freed','lift','lift-ready','lift-read','thud-home','foundry','foundry-ready','office','office-authorized','heart','manifold-open','surface-short','surface-heart']
manifest={'purpose':'Diagnostic contact sheets of captured rendered UI; source screenshots and artwork unchanged. Later gallery-final images supersede corresponding gallery captures.','baseRuntime':'2474fcb','changedStateRuntime':'d2dfe5e','screens':[]}
for platform in ['desktop-chromium','small-iphone-webkit']:
 files={}
 for dirname in ['gallery','gallery-final']:
  for path in (base/dirname).rglob('*.png'):
   if platform in str(path) and path.stem!='test-failed-1':files[path.stem]=path
 tiles=[]
 for checkpoint in order:
  path=files.get(checkpoint)
  if not path: raise ValueError('Missing '+platform+' '+checkpoint)
  im=Image.open(path).convert('RGB');tile=Image.new('RGB',(460,300),'#eeeae1')
  thumb=ImageOps.contain(im,(450,268));tile.paste(thumb,((460-thumb.width)//2,28+(268-thumb.height)//2))
  final='gallery-final' in str(path);ImageDraw.Draw(tile).text((8,8),checkpoint+(' [rechecked]' if final else '')+' | '+str(im.size),fill='black')
  tiles.append(tile);manifest['screens'].append({'platform':platform,'checkpoint':checkpoint,'source':str(path.relative_to(base)),'rechecked':final,'sourcePixels':im.size})
 sheet=Image.new('RGB',(460*4,300*6),'#bbb')
 for i,tile in enumerate(tiles):sheet.paste(tile,((i%4)*460,(i//4)*300))
 out='/tmp/campaign-contact-'+platform+'-final.png';sheet.save(out);print(out,len(tiles))
Path('/tmp/campaign-contact-manifest.json').write_text(json.dumps(manifest,indent=2))
