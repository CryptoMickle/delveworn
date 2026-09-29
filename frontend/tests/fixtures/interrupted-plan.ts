import {effect as e,proposal as p} from './journey';
export const interruptedGatePlan=p([
 e({kind:'tag',target:'door',tag:'open',enabled:true}),
 e({kind:'wait',target:''}),
 e({kind:'brace',target:'door',materials:['planks']})
],{risk:'bold',understanding:'Open the gate, wait, then brace it with the planks.'});
export const correctedGatePlan=p([
 e({kind:'tag',target:'door',tag:'open',enabled:true}),
 e({kind:'brace',target:'door',materials:['planks']})
],{risk:'bold',understanding:'Open the gate and immediately support it with the planks.'});
export const blockedGateReason='Open the gate first, then support it with available wood or a constructed barrier.';
