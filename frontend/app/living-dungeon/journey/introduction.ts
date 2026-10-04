/** Interface learning is deliberately separate from every saved world/replay. */
export const INTRODUCTION_KEY = 'delveworn-living-introduction-v1';
export type IntroductionStep = 'premise' | 'controls' | 'try';
export const INTRODUCTION_STEPS: IntroductionStep[] = ['premise', 'controls', 'try'];
export function introductionCopy(step: IntroductionStep, handsFree: boolean) {
  if (step === 'premise') return { title: 'Your idea changes the room.', text: 'I’m Tilly. Tell me what you want your character to try, and why. Talk, bargain, fight, build, or use things creatively. People can refuse, plans can fail. Sending starts your attempt; the room keeps its changes.' };
  if (step === 'controls') return { title: 'Know when you are acting.', text: 'Looking, walking and my advice are free. Actions and talking to people can spend turns. I ask if I need a detail; otherwise, sending it starts the attempt.', control: handsFree ? 'Choose Start voice play and allow the microphone. Speak when Listening appears; a pause sends your words. Say “Stop” to interrupt. Completed actions stay.' : 'Write and press Enter or Try this. Or tap Tilly to record, then tap to send. Stop cancels a pending request. Completed actions stay.' };
  return { title: 'Try something of your own.', text: 'Look at anything that interests you, or tell me what you want to try. Describe your action and what you hope it will achieve. Watch what changes, then choose your next move.', control: 'For example: “Ask Gary what he wants.” Change it or try another approach. You can ask Tilly for help whenever you need it.' };
}
