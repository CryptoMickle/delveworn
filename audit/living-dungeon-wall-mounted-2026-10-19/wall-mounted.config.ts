import {defineConfig} from '@playwright/test';
import base from '../../playwright.config';
const selected=base.projects!.filter(p=>['desktop-chromium','small-iphone-webkit'].includes(p.name!));
export default defineConfig({...base,testDir:'../e2e',testMatch:/journey-wall-mounted\.spec\.ts/,outputDir:'../../../audit/living-dungeon-wall-mounted-2026-10-19/local',webServer:undefined,use:{...base.use,baseURL:process.env.LIVING_WALL_BASE??'https://127.0.0.1:3179',ignoreHTTPSErrors:true},projects:[...selected,{...selected[1],name:'landscape-webkit',use:{...selected[1].use,viewport:{width:844,height:390}}}]});
