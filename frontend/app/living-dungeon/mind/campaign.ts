import type { CampaignId, Family, Room, Run } from "./types";

export const FIRST_EXPEDITION: CampaignId = "first-expedition-v1";
export const EXPEDITION_SAVE_KEY = "delveworn:mind-beneath:expedition-v1";
type ChapterRoom = {
  family: Family; goal: Room["goal"]; title: string; subtitle: string; objective: string; label: string;
  reports: boolean; adaptive: boolean; deadline: number;
  event?: "reports" | "adaptation" | "choice";
};

/** Scenario identities are immutable once published. Old journals omit campaign. */
export const FIRST_CHAPTER: readonly ChapterRoom[] = [
  { family: "bell", goal: "rescue", label: "Milo", title: "Milo Took a Wrong Turn", subtitle: "“The map says this is a shortcut.” Milo has had better ideas.", objective: "Free Milo. Decide how much of your rescue the guard gets to see.", reports: false, adaptive: false, deadline: 0 },
  { family: "kiln", goal: "rescue", label: "Kevin", title: "A Favour in the Furnace", subtitle: "Kevin knows the supply passages. Help him, and he can help you later.", objective: "Free Kevin. A witness can carry your actions to the dungeon; close the conduit if you want to keep them private.", reports: true, adaptive: false, deadline: 0, event: "reports" },
  { family: "archive", goal: "evidence", label: "Nell", title: "The Record That Went Missing", subtitle: "Nell hid a record beside her cell. The dungeon preferred a simpler story.", objective: "Read the witness seal beside Nell to recover the missing record. Freeing Nell is your choice.", reports: true, adaptive: false, deadline: 0 },
  { family: "garden", goal: "story", label: "The report", title: "Who Gets to Tell It?", subtitle: "Something may have arrived ahead of you. Look for what the room expects.", objective: "Choose the report’s fate: close the conduit, or let a witness deliver something it actually saw.", reports: true, adaptive: true, deadline: 0, event: "adaptation" },
  { family: "bridge", goal: "escort", label: "Rook’s choice", title: "The Other Side of the Promise", subtitle: "Rook remembers your rules. Now they have a cost. Kevin may still owe you a favour.", objective: "Free the bridge builder and escort them to the stairs. They begin losing health after 16 turns unless protected.", reports: true, adaptive: true, deadline: 16, event: "choice" },
  { family: "echo", goal: "echo", label: "Echo", title: "Certain About the Wrong Person", subtitle: "The Echo prepared for the story that reached it. Your private lessons stayed with Rook.", objective: "Break the Echo. Inspect its defences and the reports behind them. Free Milo’s Echo to break any hostage thread.", reports: true, adaptive: true, deadline: 0 },
];

export const chapterRoom = (campaign: CampaignId | undefined, index: number) => campaign === FIRST_EXPEDITION ? FIRST_CHAPTER[index] : undefined;
export const chapterLength = (run: Pick<Run, "campaign">) => run.campaign === FIRST_EXPEDITION ? FIRST_CHAPTER.length : 12;
export const reportsStart = (run: Pick<Run, "campaign">) => run.campaign === FIRST_EXPEDITION ? 1 : 4;
export const favorsStart = (run: Pick<Run, "campaign">) => run.campaign === FIRST_EXPEDITION ? 2 : 4;
export function chapterEvent(campaign: CampaignId | undefined, index: number) {
  if (campaign) return chapterRoom(campaign, index)?.event;
  return index === 2 ? "misunderstanding" : index === 4 ? "reports" : index === 6 ? "adaptation" : index === 8 || index === 9 ? "choice" : undefined;
}
