import {canReturnFromSurface,restoreSave,returnFromSurfaceProposal,type Save} from './engine';
import {prepareSave} from './save-commit';

type JourneyStorage=Pick<Storage,'getItem'|'setItem'>;
export const endingSaveKey=(key:string,save:Save)=>`${key}:ending:${save.runId}:${restoreSave(save)?.turn}`;

/** Keep the exact completed save before advancing the live slot. A failed
 * backup, quota error or stale tab must never silently reopen an unsaved run. */
export function commitSurfaceReturn(storage:JourneyStorage,key:string,expectedRaw:string) {
  if(storage.getItem(key)!==expectedRaw)throw new Error('This journey changed in another tab. Reload before returning.');
  const source=JSON.parse(expectedRaw) as Save,world=restoreSave(source);
  if(!world||!canReturnFromSurface(world))throw new Error('This journey cannot return from the surface here.');
  const prepared=prepareSave({...source,entries:[...source.entries,{proposal:returnFromSurfaceProposal(),roll:0}]});
  if(!prepared.ok)throw new Error(prepared.message);
  const backupKey=endingSaveKey(key,source),backup=storage.getItem(backupKey);
  if(backup!==null&&backup!==expectedRaw)throw new Error('A different completed ending is already saved here. Download this journey before continuing.');
  if(backup===null)storage.setItem(backupKey,expectedRaw);
  if(storage.getItem(backupKey)!==expectedRaw)throw new Error('The completed ending could not be kept safely. Your journey is unchanged.');
  if(storage.getItem(key)!==expectedRaw)throw new Error('This journey changed in another tab. Reload before returning.');
  storage.setItem(key,prepared.raw);
  return {...prepared,backupKey};
}
