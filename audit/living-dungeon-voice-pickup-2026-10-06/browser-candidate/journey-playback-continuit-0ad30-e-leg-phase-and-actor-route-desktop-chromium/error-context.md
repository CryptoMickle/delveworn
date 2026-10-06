# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: journey-playback-continuity.spec.ts >> pause and speed changes preserve the walking pose, leg phase and actor route
- Location: tests/e2e/journey-playback-continuity.spec.ts:6:5

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator:  locator('[data-person-id="player"]').locator('[data-character-motion]')
Expected: "walking"
Received: "idle"
Timeout:  10000ms

Call log:
  - Expect "toHaveAttribute" locator('[data-person-id="player"]').locator('[data-character-motion]') with timeout 10000ms
  - waiting for locator('[data-person-id="player"]').locator('[data-character-motion]')
    24 × locator resolved to <span aria-hidden="true" data-acting="speaking" data-reaction="speech" data-character="player" data-action-motion="full" data-motion-paused="true" data-character-motion="idle" data-character-facing="right" class="character-motion-module__UJxHKa__actor">…</span>
       - unexpected value "idle"

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - main [ref=e2]:
    - navigation [ref=e3]:
      - link "← Delveworn" [ref=e4] [cursor=pointer]:
        - /url: /
      - generic [ref=e5]: EARLIER SAVED GAME
      - link "Saved games" [ref=e6] [cursor=pointer]:
        - /url: /living-dungeon/journeys
    - generic [ref=e7]:
      - generic [ref=e8]:
        - paragraph [ref=e9]: YOUR IDEAS CHANGE THE JOURNEY
        - heading "Try something of your own." [level=1] [ref=e10]
      - img "Tilly, your fairy companion" [ref=e11]
    - paragraph [ref=e12]: Tell Tilly your idea. Watch what changes, then choose your next move.
    - generic [ref=e13]:
      - button "Enter room view" [ref=e14] [cursor=pointer]
      - button "How to play" [ref=e15] [cursor=pointer]
      - list "Your journey" [ref=e16]:
        - listitem [ref=e17]: 1The Watch Room
        - listitem [ref=e18]: 2Kevin’s Stores
        - listitem [ref=e19]: 3The Listening Archive
        - listitem [ref=e20]: 4Echo’s Threshold
      - generic [ref=e21]:
        - button "Hide guidance" [ref=e22] [cursor=pointer]
        - generic [ref=e23]: Separate practice. Your expedition is unchanged.
    - region "Learn by trying" [ref=e24]:
      - paragraph [ref=e25]: YOUR IDEA IS THE STARTING POINT
      - heading "Build on what actually happened." [level=2] [ref=e26]
      - paragraph [ref=e27]: Look at what changed. What would you try next?
      - paragraph [ref=e28]: Bring Milo out with you. Talk, bargain, fight, combine materials or try a distraction. Describe what you do and what you hope it achieves. There is no required phrase or single solution.
      - list [ref=e29]:
        - listitem [ref=e30]: Tap a person or object to inspect it. Tap clear floor to walk. Both are free.
        - listitem [ref=e31]: Write to Tilly, dictate into the writing box, or tap her portrait to speak.
        - listitem [ref=e32]: “Try this” or sending your recording starts the attempt. Watch the room respond and the turn counter advance.
        - listitem [ref=e33]: If something is unclear, Tilly asks for a detail before acting. Check what changed, then choose your next idea.
      - paragraph [ref=e34]: Materials, health and promises matter. A risky idea can fail. Carried belongings follow you; things left in a room stay there.
      - paragraph [ref=e35]:
        - text: This earlier practice keeps its saved progress. You can
        - link "return to Living Dungeon" [ref=e36] [cursor=pointer]:
          - /url: /living-dungeon
        - text: at any time.
    - generic [ref=e37]:
      - text: Free Milo and find a way past Gary.
      - paragraph [ref=e38]: Milo insists his map is right. Gary insists nobody leaves. Tilly wants to hear your idea.
    - generic [ref=e39]:
      - region "Room and belongings" [ref=e40]:
        - region "How to play" [ref=e41]:
          - generic [ref=e42]:
            - generic [ref=e43]: HOW TO PLAY · 1 OF 3
            - heading "Your idea changes the room." [level=2] [ref=e44]
            - paragraph [ref=e45]: I’m Tilly. Tell me what you want your character to try, and why. Talk, bargain, fight, build, or use things creatively. People can refuse, plans can fail. Sending starts your attempt; the room keeps its changes.
            - text: Separate practice save. Other journeys are unchanged.
          - generic [ref=e46]:
            - button "Continue introduction" [ref=e47] [cursor=pointer]: Continue
            - button "Hear this" [ref=e48] [cursor=pointer]
            - button "Skip introduction" [ref=e49] [cursor=pointer]: Skip
        - generic "The room as it is now" [ref=e50]:
          - generic [ref=e51]:
            - generic [ref=e52]:
              - generic [ref=e53]: The Watch Room
              - generic [ref=e54]: Turn 1 · Suspicion 0/5
            - group "Room floor. Tap clear floor to walk. Use arrow keys or WASD when focused." [ref=e55]:
              - group "Worktable":
                - button "Inspect Water jug" [ref=e56] [cursor=pointer]:
                  - generic: WATER 2
                - button "Inspect Brass bell" [ref=e57] [cursor=pointer]:
                  - generic: BELL
                - generic: WORKSPACE
              - button "Inspect You" [ref=e58] [cursor=pointer]
              - button "Inspect Gary" [ref=e59] [cursor=pointer]
              - button "Inspect Milo Wrongturn" [ref=e60] [cursor=pointer]
              - generic [aria-hidden]: You
              - generic [aria-hidden]: Gary
              - generic [aria-hidden]:
                - text: Milo
                - generic: Chained · locked
              - generic: ENTRANCE
              - button "Inspect Exit gate" [ref=e61] [cursor=pointer]:
                - generic: CLOSED
              - button "Inspect Wall torch" [ref=e62] [cursor=pointer]:
                - generic: WALL TORCH
              - button "Inspect Coil of rope" [ref=e63] [cursor=pointer]:
                - generic: Coil of rope
              - button "Inspect Old cloak" [ref=e64] [cursor=pointer]:
                - generic: Old cloak
              - status "Room action":
                - generic:
                  - generic: You
                  - generic: Gary, can you tell me about Milo?
          - generic [ref=e65]:
            - generic "Room playback" [ref=e66]:
              - generic [ref=e67]: 2/3 · You speak
              - generic [ref=e68]:
                - button "Playback speed" [ref=e69] [cursor=pointer]: 1×
                - button "Play" [active] [ref=e70] [cursor=pointer]
                - button "Next" [ref=e71] [cursor=pointer]
                - button "Done" [ref=e72] [cursor=pointer]
            - group [ref=e74]:
              - generic "Materials · 1" [ref=e75] [cursor=pointer]
            - generic [ref=e76]: 2 water measures left
            - generic [ref=e79]: Locked iron chain. The Iron key opens the shackle; a suitable tool can force it in a bold attempt.
            - generic [ref=e80]: Belongs to Gary.
            - generic "Room conditions" [ref=e89]:
              - generic [ref=e90]: Lit
              - generic [ref=e91]: Free Milo and find a way past Gary.
            - generic [ref=e92]:
              - text: Find a person or object
              - combobox "Find a person or object" [ref=e93]:
                - option "Choose something to inspect" [selected]
                - option "Water jug — Workspace"
                - option "You — Near Milo"
                - option "Gary — Near Milo"
                - option "Milo Wrongturn — Near you"
                - option "Iron key — Carried by Gary"
                - option "Exit gate — Exit"
                - option "Coil of rope — Workspace"
                - option "Old cloak — Workspace"
                - option "Loose planks — Workspace"
                - option "Brass bell — Workspace"
                - option "Wrapped cheese — Your satchel"
                - option "Chalk — Your satchel"
                - option "Wall torch — Back wall"
            - generic [ref=e94]: Looking costs nothing. Carried belongings are also in the list. Open Materials in the room to see the remaining loose items.
        - generic "Room outcome" [ref=e95]:
          - generic [ref=e96]: WHAT ACTUALLY HAPPENED
          - paragraph [ref=e97]: "Gary: “I caught him measuring the exit.”"
          - button "Full details" [ref=e98] [cursor=pointer]
        - region "Your health and combat" [ref=e99]:
          - generic [ref=e100]:
            - generic [ref=e101]: "You: 24/24 health"
            - generic [ref=e102]: Sword equipped
        - generic [ref=e103]:
          - heading "What you can work with" [level=2] [ref=e104]
          - paragraph [ref=e105]: Only carried belongings follow you. Everything else stays here until you return.
          - generic [ref=e106]:
            - button "Water jug Worktable 2 water measures left" [ref=e107] [cursor=pointer]:
              - generic [ref=e108]: Water jug
              - generic [ref=e109]: Worktable
              - generic [ref=e110]: 2 water measures left
            - button "Iron key Gary carries Belongs to Gary." [ref=e111] [cursor=pointer]:
              - generic [ref=e112]: Iron key
              - generic [ref=e113]: Gary carries
              - generic [ref=e114]: Belongs to Gary.
            - button "Exit gate Exit gate" [ref=e115] [cursor=pointer]:
              - generic [ref=e116]: Exit gate
              - generic [ref=e117]: Exit gate
            - button "Coil of rope Worktable" [ref=e118] [cursor=pointer]:
              - generic [ref=e119]: Coil of rope
              - generic [ref=e120]: Worktable
            - button "Old cloak Worktable" [ref=e121] [cursor=pointer]:
              - generic [ref=e122]: Old cloak
              - generic [ref=e123]: Worktable
            - button "Loose planks Worktable" [ref=e124] [cursor=pointer]:
              - generic [ref=e125]: Loose planks
              - generic [ref=e126]: Worktable
            - button "Brass bell Worktable" [ref=e127] [cursor=pointer]:
              - generic [ref=e128]: Brass bell
              - generic [ref=e129]: Worktable
            - button "Wrapped cheese Your satchel" [ref=e130] [cursor=pointer]:
              - generic [ref=e131]: Wrapped cheese
              - generic [ref=e132]: Your satchel
            - button "Chalk Your satchel" [ref=e133] [cursor=pointer]:
              - generic [ref=e134]: Chalk
              - generic [ref=e135]: Your satchel
            - button "Wall torch Back wall · burning" [ref=e136] [cursor=pointer]:
              - generic [ref=e137]: Wall torch
              - generic [ref=e138]: Back wall · burning
      - region "Your next attempt" [ref=e139]:
        - generic [ref=e140]:
          - region "Latest result" [ref=e141]:
            - status [ref=e142]:
              - paragraph [ref=e143]: WHAT ACTUALLY HAPPENED
              - paragraph [ref=e144]: "Gary: “I caught him measuring the exit.”"
            - group [ref=e145]:
              - generic "Last outcome" [ref=e146] [cursor=pointer]
          - heading "What do you try?" [level=2] [ref=e147]
          - generic [ref=e148]: Describe your action and what you hope it will do.
          - textbox "Describe your action and what you hope it will do." [ref=e149]:
            - /placeholder: Ask Gary what he wants in exchange for freeing Milo.
          - button "Try this" [disabled] [ref=e150]
          - button "🎙 Dictate your idea" [ref=e152] [cursor=pointer]
          - paragraph [ref=e153]: “Try this” sends your idea to Tilly. You can give several steps at once; they queue in order. She asks when something is unclear.
          - group [ref=e154]:
            - generic "What is sent and saved?" [ref=e155] [cursor=pointer]
          - group [ref=e156]:
            - generic "Need a starting idea?" [ref=e157] [cursor=pointer]
          - region "Action queue" [ref=e158]:
            - button "Queue next" [ref=e159] [cursor=pointer]
        - region "Travel between rooms" [ref=e160]:
          - paragraph [ref=e161]: TAKE YOUR CHOICES WITH YOU
          - heading "Beyond this room" [level=2] [ref=e162]
          - group "Travel to Kevin’s Stores" [ref=e163]:
            - paragraph [ref=e164]: Opening a watched gate is a bold attempt; win the watcher’s help or divert them first.
            - button "Go to Kevin’s Stores" [ref=e165] [cursor=pointer]
          - paragraph [ref=e166]: Travel advances time. Carried belongings come with you.
        - region "Your journey record" [ref=e167]:
          - region "Tilly’s lasting memories" [ref=e168]:
            - heading "What Tilly keeps in mind" [level=2] [ref=e169]
            - paragraph [ref=e170]: Preferences guide Tilly. They do not rewrite what happened.
            - text: A preference or correction
            - textbox "A preference or correction" [ref=e171]:
              - /placeholder: Avoid fire; I want to spare the guards.
            - button "Remember this · no turn" [disabled] [ref=e172]
          - paragraph [ref=e173]: Your belongings, promises and actual outcomes travel with you.
          - region "Journey memories" [ref=e174]:
            - group [ref=e175]:
              - generic "Important events" [ref=e176] [cursor=pointer]
            - group [ref=e177]:
              - generic "Recent outcomes" [ref=e178] [cursor=pointer]
            - group [ref=e179]:
              - generic "Words and advice" [ref=e180] [cursor=pointer]
            - group [ref=e181]:
              - generic "Full journey · 0 recorded outcomes" [ref=e182] [cursor=pointer]
            - group [ref=e183]:
              - generic "All words and advice · 2 entries" [ref=e184] [cursor=pointer]
    - generic [ref=e185]:
      - generic [ref=e186]:
        - text: Your own way through four rooms.
        - paragraph [ref=e187]: Dialogue, combat, materials and consequences. Some ideas need abilities this world does not yet have. Sending your action starts the attempt. Tilly asks when something is unclear.
        - paragraph [ref=e188]:
          - link "Saved games" [ref=e189] [cursor=pointer]:
            - /url: /living-dungeon/journeys
      - button "Start another approach" [ref=e191] [cursor=pointer]
    - complementary "Speak with Tilly":
      - button "Speak with Tilly" [ref=e192] [cursor=pointer]:
        - generic [ref=e193]: Speak with Tilly ✧
  - alert [ref=e194]
```

# Test source

```ts
  1  | import {test,expect} from '@playwright/test';
  2  | import {GUIDE_SAVE_KEY,SAVE_KEY,newLivingSave,restoreSave} from '../../app/living-dungeon/journey/engine';
  3  | import {proposal,effect} from '../fixtures/journey';
  4  | import {compose,actionStarted} from './journey-navigation';
  5  | 
  6  | test('pause and speed changes preserve the walking pose, leg phase and actor route',async({page},info)=>{
  7  |   const save=newLivingSave();
  8  |   const plan=proposal([effect({target:'player',text:'Gary, can you tell me about Milo?'}),effect({target:'gary',text:'I caught him measuring the exit.'})]);
  9  |   await page.addInitScript(({save,key,main})=>{localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'audit-main-sentinel');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{save,key:GUIDE_SAVE_KEY,main:SAVE_KEY});
  10 |   await page.route('**/api/living-dungeon/**',route=>route.abort('blockedbyclient'));
  11 |   await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:plan,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
  12 |   await page.goto('/living-dungeon/learn',{waitUntil:'networkidle'});
  13 |   await compose(page,'Speak with Gary.');await actionStarted(page);
  14 |   const player=page.locator('[data-person-id="player"]'), controls=page.getByLabel('Room playback');
  15 |   await expect(player).toHaveAttribute('data-walking','true');
  16 |   const walkingBody=player.locator('[data-character-motion]');
  17 |   await expect(walkingBody).toHaveAttribute('data-character-motion','walking');
  18 |   await expect.poll(()=>walkingBody.evaluate(el=>el.getAnimations({subtree:true}).length)).toBeGreaterThan(0);
  19 |   await player.evaluate(el=>{
  20 |     const body=el.querySelector('[data-character-motion]')!;
  21 |     (el as HTMLElement & {walkingAnimations?:Animation[]}).walkingAnimations=body.getAnimations({subtree:true});
  22 |   });
  23 |   await controls.getByRole('button',{name:'Pause',exact:true}).click();
> 24 |   await expect(walkingBody).toHaveAttribute('data-character-motion','walking');
     |                             ^ Error: expect(locator).toHaveAttribute(expected) failed
  25 |   await expect(player.locator('.dungeon-avatar-art.is-walking')).toHaveCount(1);
  26 |   await expect.poll(()=>walkingBody.evaluate(el=>el.getAnimations({subtree:true}).every(a=>a.playState==='paused'))).toBe(true);
  27 |   // Put the already paused browser animation halfway through its route so the
  28 |   // test is independent of network/UI click timing. This does not change saves.
  29 |   await player.evaluate(async el=>{const a=el.getAnimations()[0];await a.ready;a.currentTime=Number(a.effect!.getTiming().duration)*.5;});
  30 |   const read=()=>player.evaluate(el=>{const s=getComputedStyle(el),r=el.parentElement!.getBoundingClientRect();return{left:parseFloat(s.left)/r.width*100,top:parseFloat(s.top)/r.height*100,animations:el.getAnimations().map(a=>({state:a.playState,time:a.currentTime,duration:a.effect!.getTiming().duration}))};});
  31 |   const label=page.locator('[data-label-for="player"]');
  32 |   await expect.poll(async()=>{const a=(await label.boundingBox())!,b=(await player.boundingBox())!;return Math.abs(a.x+a.width/2-b.x-b.width/2);}).toBeLessThan(4);
  33 |   // Choose a visible leg frame after pause. A speed change must preserve that
  34 |   // phase and those animation objects, rather than restart or stand still.
  35 |   await walkingBody.evaluate(el=>{for(const animation of el.getAnimations({subtree:true}))animation.currentTime=Number(animation.effect!.getTiming().duration)*.32;});
  36 |   const readPose=()=>player.evaluate(el=>{
  37 |     const body=el.querySelector('[data-character-motion]')!,animations=body.getAnimations({subtree:true});
  38 |     const previous=(el as HTMLElement & {walkingAnimations?:Animation[]}).walkingAnimations??[];
  39 |     return{motion:body.getAttribute('data-character-motion'),body:getComputedStyle(body.lastElementChild!).transform,
  40 |       retained:previous.length>0&&previous.every(a=>animations.includes(a)),
  41 |       legs:Array.from(el.querySelectorAll('.dungeon-avatar-leg'),leg=>({transform:getComputedStyle(leg).transform})),
  42 |       animations:animations.map(a=>({state:a.playState,time:Number(a.currentTime),duration:Number(a.effect!.getTiming().duration)}))};
  43 |   });
  44 |   const poseBefore=await readPose();
  45 |   expect(poseBefore.retained).toBe(true);expect(poseBefore.legs.length).toBeGreaterThan(0);
  46 |   const labelBefore=await label.boundingBox();
  47 |   const before=await read();await page.screenshot({path:info.outputPath('paused-before-speed.png')});
  48 |   const journalBefore=await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  49 |   await controls.getByRole('button',{name:'Playback speed',exact:true}).click();
  50 |   await expect(controls.getByRole('button',{name:'Play',exact:true})).toBeVisible();
  51 |   const immediate=await read(),poseImmediate=await readPose();await page.waitForTimeout(450);const later=await read(),poseLater=await readPose();
  52 |   await page.screenshot({path:info.outputPath('paused-after-speed.png')});
  53 |   const finding={before,immediate,later,poseBefore,poseImmediate,poseLater,uiStillPaused:await controls.getByRole('button',{name:'Play',exact:true}).isVisible(),movedWhilePaused:Math.hypot(later.left-before.left,later.top-before.top)>.1,saveUnchanged:journalBefore===await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)};
  54 |   await info.attach('playback-observation',{body:JSON.stringify(finding,null,2),contentType:'application/json'});
  55 |   console.log(JSON.stringify({project:info.project.name,...finding}));
  56 |   const labelAfter=(await label.boundingBox())!;expect(Math.abs(labelAfter.x-labelBefore!.x)).toBeLessThan(1);expect(Math.abs(labelAfter.y-labelBefore!.y)).toBeLessThan(1);
  57 |   expect(finding.saveUnchanged).toBe(true);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('audit-main-sentinel');
  58 |   expect(finding.uiStillPaused).toBe(true);expect(finding.movedWhilePaused).toBe(false);expect(immediate.animations[0].state).toBe('paused');
  59 |   expect(poseImmediate.motion).toBe('walking');expect(poseLater.motion).toBe('walking');
  60 |   expect(poseImmediate.retained).toBe(true);expect(poseLater.retained).toBe(true);
  61 |   expect(poseImmediate.body).toBe(poseBefore.body);expect(poseLater.body).toBe(poseBefore.body);
  62 |   expect(poseImmediate.legs).toEqual(poseBefore.legs);expect(poseLater.legs).toEqual(poseBefore.legs);
  63 |   for(let i=0;i<poseBefore.animations.length;i++){
  64 |     const original=poseBefore.animations[i],changed=poseImmediate.animations[i],still=poseLater.animations[i];
  65 |     expect(changed.state).toBe('paused');expect(still.state).toBe('paused');
  66 |     expect(changed.duration).toBeCloseTo(original.duration/2,3);
  67 |     expect(changed.time/changed.duration).toBeCloseTo(original.time/original.duration,3);
  68 |     expect(still.time).toBeCloseTo(changed.time,3);
  69 |   }
  70 |   await controls.getByRole('button',{name:'Play',exact:true}).click();
  71 |   await expect.poll(async()=>{const next=await read();return Math.hypot(next.left-before.left,next.top-before.top);}).toBeGreaterThan(.1);
  72 | });
  73 | 
```