import test from 'node:test';
import assert from 'node:assert/strict';
import { newLivingSave, restoreSave, continueDeeperSave, type Save } from '../app/living-dungeon/journey/engine';
import { newSideSave, newExpandedSave, newDeeperSave, newHeartSave, newOpeningSave, newCampaignSave } from '../app/living-dungeon/journey/side-trip';
import { SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY, OPENING_SAVE_KEY, CAMPAIGN_SAVE_KEY } from '../app/living-dungeon/journey/save-keys';
import { endingSaveKey } from '../app/living-dungeon/journey/return-journey';
import { exportJourneyTransfer, parseJourneyTransfer, previewJourneyTransfer, restoreJourneyTransfer, transferSlot, JOURNEY_TRANSFER_FORMAT, MAX_TRANSFER_ENTRIES, MAX_TRANSFER_RAW_BYTES, MAX_TRANSFER_BYTES, type JourneyTransfer } from '../app/living-dungeon/journey/journey-transfer';
import { compactSave } from '../app/living-dungeon/journey/save-archive';
import { expandedSave } from './fixtures/expanded-journey';
function storage(initial: [string,string][] = []) {
  const data = new Map(initial), reads: string[] = [], writes: string[] = [];
  return { data, reads, writes, get length(){ return data.size; }, key:(index:number)=>[...data.keys()][index] ?? null, getItem:(key:string)=>{reads.push(key);return data.get(key) ?? null;}, setItem:(key:string,value:string)=>{writes.push(key);data.set(key,value);},removeItem:(key:string)=>{data.delete(key);} };
}
const raw = (save = newLivingSave()) => JSON.stringify(save, null, 2);
const pack = (entries: JourneyTransfer['entries']): JourneyTransfer => ({ format:JOURNEY_TRANSFER_FORMAT, version:1, entries });
const both = () => pack([{key:SAVE_KEY,raw:raw()},{key:GUIDE_SAVE_KEY,raw:raw()}]);
test('all eight supported journeys round-trip as exact strings, without reading unrelated browser values', () => {
  const saves: [string,string][] = [[SAVE_KEY,raw()],[GUIDE_SAVE_KEY,raw()],[EXPEDITION_SAVE_KEY,raw(newExpandedSave())],[DEEPER_SAVE_KEY,raw(newDeeperSave())],[HEART_SAVE_KEY,raw(newHeartSave())],[SIDE_SAVE_KEY,raw(newSideSave())],[OPENING_SAVE_KEY,raw(newOpeningSave())],[CAMPAIGN_SAVE_KEY,raw(newCampaignSave())]];
  const source = storage([...saves,['auth-token','not-game-data'],['delveworn:journey:v1:ending:bad','unrecognized']]);
  const bundle = exportJourneyTransfer(source);
  assert.deepEqual(bundle.entries, saves.map(([key,raw])=>({key,raw})));
  assert.ok(!source.reads.includes('auth-token')); assert.ok(!source.reads.includes('delveworn:journey:v1:ending:bad')); assert.equal(source.writes.length,0);
  const destination = storage();
  const valid = parseJourneyTransfer(JSON.stringify(bundle));
  assert.deepEqual(restoreJourneyTransfer(destination,valid),{added:8,unchanged:0});
  assert.deepEqual([...destination.data],saves);
});
test('unreadable original strings are exported verbatim but cannot be imported or replaced',()=>{
  const source=storage([[SAVE_KEY,'{broken but must be kept']]);
  const before=[...source.data],bundle=exportJourneyTransfer(source);
  assert.equal(bundle.entries[0].raw,before[0][1]);
  assert.throws(()=>parseJourneyTransfer(JSON.stringify(bundle)),/cannot be read/);
  assert.deepEqual([...source.data],before); assert.equal(source.writes.length,0);
});
test('completed endings carry their precise slot, run identity and turn',()=>{
  const ending=expandedSave('won',false),key=endingSaveKey(EXPEDITION_SAVE_KEY,ending),value=raw(ending);
  const bundle=exportJourneyTransfer(storage([[key,value]]));
  assert.equal(transferSlot(key)?.key,EXPEDITION_SAVE_KEY);
  const destination=storage();restoreJourneyTransfer(destination,parseJourneyTransfer(JSON.stringify(bundle)));
  assert.equal(destination.getItem(key),value);
  assert.throws(()=>parseJourneyTransfer(JSON.stringify(pack([{key:key.replace(/:\d+$/,':99999'),raw:value}]))),/ending does not match/);
  const active=newExpandedSave();
  assert.throws(()=>parseJourneyTransfer(JSON.stringify(pack([{key:endingSaveKey(EXPEDITION_SAVE_KEY,active),raw:raw(active)}]))),/ending does not match/);
});
test('preview is read-only and reports identical copies separately from empty and conflicting slots',()=>{
  const bundle=both(),destination=storage([[SAVE_KEY,bundle.entries[0].raw],[HEART_SAVE_KEY,'existing-unreadable']]);
  assert.deepEqual(previewJourneyTransfer(destination,bundle).map(item=>item.status),['identical','new']);assert.equal(destination.writes.length,0);
  assert.deepEqual(restoreJourneyTransfer(destination,bundle),{added:1,unchanged:1});
  assert.deepEqual(destination.writes,[GUIDE_SAVE_KEY]);assert.equal(destination.getItem(HEART_SAVE_KEY),'existing-unreadable');
});
test('one conflicting slot prevents every write, including unrelated empty slots in the bundle',()=>{
  const bundle=both(),destination=storage([[GUIDE_SAVE_KEY,'different or unreadable original']]),before=[...destination.data];
  assert.deepEqual(previewJourneyTransfer(destination,bundle).map(item=>item.status),['new','conflict']);
  assert.throws(()=>restoreJourneyTransfer(destination,bundle),/different journey is already saved/);
  assert.deepEqual([...destination.data],before); assert.equal(destination.writes.length,0);
});
test('a save added since preview is not overwritten when Restore is pressed',()=>{
  const bundle=both(),destination=storage();previewJourneyTransfer(destination,bundle);
  destination.data.set(SAVE_KEY,'newer');
  assert.throws(()=>restoreJourneyTransfer(destination,bundle),/different journey/);
  assert.deepEqual([...destination.data],[[SAVE_KEY,'newer']]);assert.equal(destination.writes.length,0);
});
test('quota failure rolls back new additions while leaving existing and unrelated values untouched',()=>{
  const bundle=both(),destination=storage([[HEART_SAVE_KEY,'protected'],['unrelated','keep']]),before=[...destination.data];
  const set=destination.setItem;destination.setItem=(key,value)=>{if(key===GUIDE_SAVE_KEY)throw new Error('quota');set(key,value);};
  assert.throws(()=>restoreJourneyTransfer(destination,bundle),/new copies were removed/);
  assert.deepEqual([...destination.data],before);
});
test('a write that partially succeeds before throwing is included in rollback',()=>{
  const bundle=both(),destination=storage(),set=destination.setItem;
  destination.setItem=(key,value)=>{set(key,value);if(key===GUIDE_SAVE_KEY)throw new Error('late failure');};
  assert.throws(()=>restoreJourneyTransfer(destination,bundle),/new copies were removed/);assert.equal(destination.data.size,0);
});
test('rollback failures are explicit and never remove a changed value from another writer',()=>{
  const bundle=both(),destination=storage(),set=destination.setItem;
  destination.setItem=(key,value)=>{if(key===GUIDE_SAVE_KEY){destination.data.set(SAVE_KEY,'another tab changed this');throw new Error('quota');}set(key,value);};
  assert.throws(()=>restoreJourneyTransfer(destination,bundle),/some new copies could not be removed/);
  assert.equal(destination.getItem(SAVE_KEY),'another tab changed this');
});
test('a storage implementation that silently drops writes cannot claim restoration',()=>{
  const bundle=both(),destination=storage();destination.setItem=()=>{};
  assert.throws(()=>restoreJourneyTransfer(destination,bundle),/could not finish/);assert.equal(destination.data.size,0);
});
test('bundle format rejects unknown keys, duplicate slots, extra fields and unexpected versions',()=>{
  const bundle=both(),entry=bundle.entries[0];
  for(const value of [{...bundle,version:2},{...bundle,format:'another-game'},{...bundle,unexpected:true},pack([{...entry,key:'auth-token'}]),pack([entry,entry]),pack([{...entry,extra:true} as typeof entry]),{...bundle,entries:[null]},{...bundle,entries:'wrong'}])assert.throws(()=>parseJourneyTransfer(JSON.stringify(value)));
  assert.throws(()=>parseJourneyTransfer('not-json'));
});
test('valid saves cannot be placed into another journey slot or turn campaign into a historical opening',()=>{
  for(const [key,save] of [[HEART_SAVE_KEY,newOpeningSave()],[OPENING_SAVE_KEY,newCampaignSave()],[CAMPAIGN_SAVE_KEY,newOpeningSave()],[SAVE_KEY,newHeartSave()],[EXPEDITION_SAVE_KEY,newDeeperSave()],[SIDE_SAVE_KEY,newExpandedSave()]] as const){
    assert.throws(()=>parseJourneyTransfer(JSON.stringify(pack([{key,raw:raw(save)}]))),/different journey/);
  }
});
test('bounds reject oversized strings and excessive entries before applying anything',()=>{
  assert.throws(()=>parseJourneyTransfer(' '.repeat(MAX_TRANSFER_BYTES+1)),/too large/);
  assert.throws(()=>exportJourneyTransfer(storage([[SAVE_KEY,'x'.repeat(MAX_TRANSFER_RAW_BYTES+1)]])),/too large/);
  assert.throws(()=>parseJourneyTransfer(JSON.stringify(pack(Array.from({length:MAX_TRANSFER_ENTRIES+1},()=>({key:SAVE_KEY,raw:raw()}))))),/supported/);
  const endings=Array.from({length:MAX_TRANSFER_ENTRIES+1},(_,i)=>[`${SAVE_KEY}:ending:run-number-${i}:0`,'raw'] as [string,string]);
  assert.throws(()=>exportJourneyTransfer(storage(endings)),/too many/);
});
test('an empty backup does not create a new game or alter any preference',()=>{
  const source=storage([['delveworn-room-view-v1','page']]);assert.deepEqual(exportJourneyTransfer(source).entries,[]);
  assert.deepEqual(restoreJourneyTransfer(source,pack([])),{added:0,unchanged:0});assert.deepEqual([...source.data],[['delveworn-room-view-v1','page']]);
});

test('every historical base version remains byte-identical through original and tutorial transfer',()=>{
  const milestones = [[5,'legacyEntries'],[6,'contactEntries'],[7,'materialEntries'],[8,'helperEntries'],[9,'reportEntries'],[10,'soundEntries'],[11,'spacingEntries']] as const;
  for(let version=1;version<=11;version++){
    const save:Save={version:version as Save['version'],runId:`historical-version-${version}`,entries:[]};
    for(const [since,field] of milestones)if(version>=since)save[field]=0;
    assert.ok(restoreSave(save));
    for(const key of [SAVE_KEY,GUIDE_SAVE_KEY]){
      const value=JSON.stringify(save,null,2),destination=storage();
      restoreJourneyTransfer(destination,pack([{key,raw:value}]));
      assert.equal(destination.getItem(key),value);
      assert.deepEqual(restoreSave(JSON.parse(destination.getItem(key)!)),restoreSave(save));
    }
  }
});
test('archived historical journals and continuation origins are never upgraded during transfer',()=>{
  const archived:Save=compactSave({version:4,runId:'archived-old-journey',entries:Array.from({length:51},()=>({walk:{left:20,top:82}}))});
  assert.ok(archived.archive);assert.ok(restoreSave(archived));
  const value=JSON.stringify(archived,null,2),destination=storage();
  restoreJourneyTransfer(destination,pack([{key:SAVE_KEY,raw:value}]));
  assert.equal(destination.getItem(SAVE_KEY),value);assert.equal(JSON.parse(destination.getItem(SAVE_KEY)!).version,4);
  const continued=continueDeeperSave(expandedSave('won',false)),continuedRaw=JSON.stringify(continued,null,2);
  restoreJourneyTransfer(destination,pack([{key:DEEPER_SAVE_KEY,raw:continuedRaw}]));
  assert.equal(destination.getItem(DEEPER_SAVE_KEY),continuedRaw);assert.deepEqual(JSON.parse(destination.getItem(DEEPER_SAVE_KEY)!).origin,continued.origin);
});

test('original save links to its archive route and keeps the original storage identity', () => {
  const original = transferSlot(SAVE_KEY);
  assert.equal(original?.key, SAVE_KEY);
  assert.equal(original?.href, '/living-dungeon/archive/original');
  const campaign = transferSlot(CAMPAIGN_SAVE_KEY);
  assert.equal(campaign?.key, CAMPAIGN_SAVE_KEY);
  assert.notEqual(original?.href, campaign?.href);
});
