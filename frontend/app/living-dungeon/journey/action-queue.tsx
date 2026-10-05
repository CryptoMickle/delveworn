"use client";
import {useMemo,useRef,useState} from 'react';
import styles from './action-queue.module.css';

export type QueuedIdea={id:number;text:string;selected:string|null;reference:string;planned?:boolean};
type QueueState={items:QueuedIdea[];draft:string;editing:number|null;paused:string|null};
const initial=():QueueState=>({items:[],draft:'',editing:null,paused:null});
/** Unsent intentions only. Never written into a saved journey or sent in parallel. */
export function useActionQueue(){
  const [state,setState]=useState<QueueState>(initial);
  const current=useRef(state),serial=useRef(0),cancelled=useRef(0);
  const actions=useMemo(()=>{
    const update=(fn:(s:QueueState)=>QueueState)=>{const next=fn(current.current);current.current=next;setState(next);};
    return {
      ticket:()=>cancelled.current,
      hasPlan:()=>current.current.items.some(item=>item.planned),
      adopt:(texts:string[],ticket:number):'added'|'cancelled'|'full'|'invalid'=>{
        if(ticket!==cancelled.current)return 'cancelled';
        if(!Array.isArray(texts)||texts.length>4||texts.some(text=>typeof text!=='string'||text.trim().length<2||text.length>1000))return 'invalid';
        if(current.current.items.length+texts.length>5)return 'full';
        // Later steps have explicit names in their text, not the old clicked reference.
        const items=texts.map(text=>({id:++serial.current,text:text.trim(),selected:null,reference:'',planned:true}));
        update(s=>({...s,items:[...items,...s.items]}));
        return 'added';
      },
      draft:(text:string)=>update(s=>({...s,draft:text})),
      add:(selected:string|null,reference:string,blocked:string|null)=>{
        update(s=>{
          const text=s.draft.trim();if(!text||text.length>1000||(!s.editing&&s.items.length>=5))return s;
          const items=s.editing?s.items.map(i=>i.id===s.editing?{...i,text}:i):[...s.items,{id:++serial.current,text,selected,reference}];
          return {...s,items,draft:'',editing:null,paused:s.paused??blocked};
        });
      },
      edit:(id:number)=>update(s=>{const item=s.items.find(i=>i.id===id);return item?{...s,editing:id,draft:item.text,paused:'Finish editing, then resume when you are ready.'}:s;}),
      remove:(id:number)=>update(s=>({...s,items:s.items.filter(i=>i.id!==id),...(s.editing===id?{editing:null,draft:''}:{})})),
      clearReference:(id:number)=>update(s=>({...s,items:s.items.map(i=>i.id===id?{...i,selected:null,reference:''}:i),paused:'Check the edited idea, then resume when ready.'})),
      pause:(reason='Resume when you are ready.')=>update(s=>s.items.length||s.draft?{...s,paused:reason}:s),
      resume:()=>update(s=>s.editing?s:{...s,paused:null}),
      clear:()=>{cancelled.current++;update(initial);},
      take:()=>{
        const s=current.current;if(s.paused||s.editing||!s.items.length)return null;
        const first=s.items[0];update(s=>({...s,items:s.items.slice(1)}));return first;
      },
      peek:()=>current.current.items[0],
      hasDraft:()=>!!current.current.draft.trim()||current.current.editing!==null,
    };
  },[]);
  return {state,...actions};
}
export function ActionQueue({queue,mobile,busy,selected,reference,blocked,expanded,onExpanded}:{queue:ReturnType<typeof useActionQueue>;mobile:boolean;busy:boolean;selected:string|null;reference:string;blocked:string|null;expanded:boolean|null;onExpanded:(open:boolean)=>void}){
  const {state}=queue;
  const open=expanded??(!mobile&&(busy||state.items.length>0||!!state.draft));
  return <section className={styles.queue} aria-label="Action queue">
    <button type="button" aria-expanded={open} aria-controls="queued-ideas" onClick={()=>onExpanded(!open)}>{state.items.length?`Queue · ${state.items.length} waiting`:'Queue next'}</button>
    {open&&<div id="queued-ideas">
      <p>Give Tilly several steps in one request, or add ideas while she thinks. Each step runs after the previous result, using what actually changed in the room.</p>
      {state.paused&&<p role="status">{state.paused}</p>}
      <ol>{state.items.map((item,index)=><li key={item.id}><span>{item.text}</span>{item.reference&&<small>About {item.reference}</small>}<div><button onClick={()=>queue.edit(item.id)} aria-label={`Edit queued idea ${index+1}`}>Edit</button><button onClick={()=>queue.remove(item.id)} aria-label={`Remove queued idea ${index+1}`}>Remove</button>{item.reference&&<button onClick={()=>queue.clearReference(item.id)} aria-label={`Clear queued reference ${index+1}`}>Clear reference</button>}</div></li>)}</ol>
      <label htmlFor="queue-draft">{state.editing?'Edit queued idea':'Next idea'}</label>
      <textarea id="queue-draft" aria-describedby="queue-draft-help" rows={2} maxLength={1000} value={state.draft} onChange={e=>queue.draft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();queue.add(selected,reference,blocked);}}}/>
      {!state.editing&&reference&&<small>About {reference}</small>}
      <div className={styles.buttons}><button disabled={!state.draft.trim()||!state.editing&&state.items.length>=5} onClick={()=>queue.add(selected,reference,blocked)}>{state.editing?'Save queued idea':'Add to queue'}</button>
      {state.items.length>0&&<><button disabled={!!state.editing||!!blocked} onClick={()=>state.paused?queue.resume():queue.pause()}>{state.paused?'Resume queue':'Pause queue'}</button><button onClick={queue.clear}>Clear queue</button></>}</div>
      <small id="queue-draft-help">Enter adds a new line. Ctrl+Enter or ⌘+Enter adds to the queue. Up to 5 waiting ideas. Questions, counteroffers or failed attempts pause the queue. You can also say “Pause queue”, “Resume queue” or “Clear queue”. Pausing the queue stops waiting ideas, not an action already underway. Unsent ideas clear when you leave or reload.</small>
    </div>}
  </section>;
}
