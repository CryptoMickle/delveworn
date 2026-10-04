/** Interface learning is deliberately separate from every saved world/replay. */
export const INTRODUCTION_KEY = 'delveworn-living-introduction-v1';
export type IntroductionStep = 'premise' | 'controls' | 'try';
export const INTRODUCTION_STEPS: IntroductionStep[] = ['premise', 'controls', 'try'];
export function introductionCopy(step: IntroductionStep, handsFree: boolean) {
  if (step === 'premise') return { title: 'Your idea changes the room.', text: 'I’m Tilly. Tell me what you want your character to try, and what you hope will happen. Talk, bargain, fight, build, or find your own use for what’s here. People can refuse, plans can fail, and the room keeps the changes you make. Sending an action starts the attempt; I ask if I need a detail.' };
  if (step === 'controls') return { title: 'Know when you are acting.', text: 'Looking, walking and asking me for advice are free. Actions and conversations with people can spend turns. I’ll ask if your idea is unclear; otherwise, sending it starts the attempt.', control: handsFree ? 'Choose Start voice play and allow the microphone. When Listening is shown, speak naturally. A pause sends your words. You can interrupt me or say “Stop”. A completed action cannot be undone by stopping my voice.' : 'Write an idea and press Enter or Try this. For voice, tap Tilly to record and tap again to send. You can stop a pending request; a completed action stays.' };
  return { title: 'Try something of your own.', text: 'Look at anything that interests you, or tell me what you want to try. Describe your action and what you hope it will achieve. Watch what changes, then choose your next move.', control: 'For example: “Ask Gary what he wants.” Change it or try another approach. You can ask Tilly for help whenever you need it.' };
}
