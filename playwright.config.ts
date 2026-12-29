import {defineConfig} from "@playwright/test";
export default defineConfig({testDir:"tests",testMatch:"**/*.spec.ts",timeout:45000,workers:1,use:{channel:process.env.CHROME_CHANNEL||"chrome",baseURL:"http://localhost:4100",reducedMotion:"reduce"},webServer:{command:"npm start",url:"http://localhost:4100",reuseExistingServer:true}})
