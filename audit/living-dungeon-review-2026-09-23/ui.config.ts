import {defineConfig,devices} from '../../frontend/node_modules/@playwright/test';
if(!process.env.LIVING_PUBLIC_BASE) throw new Error('Set explicitly authorized public URL.');
export default defineConfig({testDir:'.',testMatch:'ui-probe.spec.ts',outputDir:'ui-probe-rerun',workers:1,timeout:45000,expect:{timeout:10000},reporter:'list',use:{baseURL:process.env.LIVING_PUBLIC_BASE,trace:'retain-on-failure'},projects:[{name:'small-iphone-webkit',use:{...devices['iPhone SE']}}]});
