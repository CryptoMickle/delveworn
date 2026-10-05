import type {Metadata} from 'next';
import JourneyClient from '../journey/client';
export const metadata:Metadata={robots:{index:false,follow:false},title:'The Dungeon Heart · The Living Dungeon · Delveworn',description:'Follow your own route through the Foundry or the Overseer’s Office. Decide what becomes of the Dungeon Heart.',alternates:{canonical:'/living-dungeon/heart'}};
export default function HeartJourneyPage(){return <JourneyClient heart/>;}
