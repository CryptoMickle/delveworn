import type {Thing} from './engine';

export const heartProp=(t:Thing)=>['foundry-forge','foundry-basin','foundry-patch','foundry-metal','foundry-tongs','office-register','control-seal','heart-manifold','heart-governor'].includes(t.id);
/** Uses the established material palette; every moving part reflects actual state. */
export function HeartPropArt({thing:t,id}:{thing:Thing;id:string}){
 const broken=t.tags.includes('broken'),open=t.tags.includes('open');
 return <svg viewBox="0 0 120 100" aria-hidden="true" data-prop-shape={t.id} data-prop-condition={broken?'broken':open?'open':t.tags.includes('wet')?'cooled':'intact'}>
  <defs><linearGradient id={`${id}-iron`} x2="1" y2="1"><stop stopColor="#b1b9ad"/><stop offset=".35" stopColor="#59665b"/><stop offset=".8" stopColor="#25352f"/><stop offset="1" stopColor="#8a967c"/></linearGradient><linearGradient id={`${id}-brass`} x2="1" y2="1"><stop stopColor="#dfc28a"/><stop offset=".45" stopColor="#8f6f45"/><stop offset="1" stopColor="#3e3324"/></linearGradient></defs>
  <ellipse cx="60" cy="93" rx="49" ry="6" fill="#08120db0"/>
  <g stroke="#263029" strokeWidth="3" strokeLinejoin="round" fill={`url(#${id}-iron)`}>
   {t.id==='foundry-patch'&&<><path d="m14 42 65-17 25 38-65 20Z"/><path d="m14 42 25 36v5L14 47ZM39 78l65-20v5L39 83Z" fill="#263a32"/><path d="m25 46 49-13 18 25-49 16Z" fill="none" stroke="#b6bdab" strokeWidth="2"/>{[[28,46],[72,34],[47,68],[91,57]].map(([cx,cy])=><circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3" fill="#14231e"/>)}</>}
   {t.id==='foundry-metal'&&<><path d="m14 57 72-28 18 22-72 29Z"/><path d="m32 80 72-29v10L32 90ZM14 57l18 23v10L14 67Z" fill="#31443a"/><path d="m25 57 58-22" fill="none" stroke="#bcc2ae" strokeWidth="2"/><path d="m46 65 45-18" fill="none" stroke="#7c8d7d" strokeWidth="2"/></>}
   {t.id==='foundry-tongs'&&<><path d="m29 90 26-37-19-29 5-12 15 17 6 16 19-18 3-15 10 9-4 15-23 20 16 34-9 4-15-31-22 34Z"/><path d="m34 88 26-36-21-28m39 63L62 52l25-21" fill="none" stroke="#a3ae99" strokeWidth="2"/><circle cx="60" cy="53" r="6" fill={`url(#${id}-brass)`}/></>}
   {broken&&['foundry-patch','foundry-metal','foundry-tongs'].includes(t.id)&&<path d="m68 38-12 10 11 8-12 12" fill="none" stroke="#101c17" strokeWidth="4"/>}
   {t.id==='foundry-forge'&&<><path d="M20 90V41q0-23 40-24 40 0 40 24v49Z"/><path d="M35 76V48q0-16 25-16 25 0 25 16v28Z" fill={broken?'#351c15':'#784821'}/><path d="M29 82h62v8H29Z" fill={`url(#${id}-brass)`}/><path d="M38 76h45" stroke="#b7a67d" strokeWidth="5"/>{broken?<path d="m78 22-11 15 12 8-10 21" stroke="#131d18" strokeWidth="5" fill="none"/>:<path d="M71 24h19v23H71Z" fill={`url(#${id}-brass)`}/>}</>}
   {t.id==='foundry-basin'&&<><path d="M15 57q4 33 45 33 41 0 45-33Z"/><ellipse cx="60" cy="57" rx="45" ry="13" fill={t.tags.includes('wet')?'#3d8584':'#242c25'}/>{t.tags.includes('wet')&&<path d="M30 58q15-8 30 0t31-1" stroke="#9dc5b4" fill="none"/>}</>}
   {t.id==='control-seal'&&<><path d="M49 20q11-10 23 0l-4 22H53Z" fill={`url(#${id}-brass)`}/><path d="m47 42-15 29 27 15 29-14-13-30Z"/><path d="m46 63 15-9 15 9-15 10Z" fill={`url(#${id}-brass)`}/></>}
   {t.id==='office-register'&&<><path d="M20 84V29h80v55Z"/><path d="m23 31 37-17 37 17Z" fill={`url(#${id}-brass)`}/><path d="M41 46h39v26H41Z" fill="#18281f"/><path d="M51 54h18v10H51Z" fill={`url(#${id}-brass)`}/><path d="M5 82h20m70 0h22" stroke="#8f815c" strokeWidth="6"/></>}
   {(t.id==='heart-manifold'||t.id==='heart-governor')&&<><path d="M15 83h90v9H15ZM24 81V35h72v46Z"/><path d="M2 54h24m69 0h24" stroke={`url(#${id}-brass)`} strokeWidth="12"/><circle cx="60" cy="49" r="24" fill="#21352e" stroke={`url(#${id}-brass)`} strokeWidth="6"/><g transform={`rotate(${open?45:0} 60 49)`}><path d="M38 49h44M60 28v42" stroke="#d1bd8c" strokeWidth="4"/></g><circle cx="60" cy="49" r="7" fill={broken?'#40221b':t.id==='heart-governor'?(open?'#a9d6b4':'#394638'):(open?'#a9d6b4':'#b68c4e')}/>{broken&&<path d="m78 30-17 15 12 10-20 15" stroke="#171d18" fill="none" strokeWidth="5"/>}</>}
  </g>
 </svg>;
}
