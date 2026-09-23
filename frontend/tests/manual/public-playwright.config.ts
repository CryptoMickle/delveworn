import {defineConfig} from '@playwright/test';
import base from '../../playwright.config';
if(!process.env.LIVING_PUBLIC_BASE)throw new Error('Set an explicitly authorized public URL.');
export default defineConfig({...base,testDir:'../e2e',outputDir:'../../../audit/living-dungeon-2026-09-23/living-world/public-browser',webServer:undefined,use:{...base.use,baseURL:process.env.LIVING_PUBLIC_BASE},projects:base.projects?.filter(p=>['desktop-chromium','small-iphone-webkit'].includes(p.name??''))});
