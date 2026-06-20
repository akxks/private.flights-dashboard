import fs from "node:fs";
import path from "node:path";

const outputPath = path.resolve("assets/js/runtime-config.js");

const config = {
  apiBaseUrl: process.env.DASHBOARD_API_URL || "https://api.private.flights",
  dashboardApiPrefix: process.env.DASHBOARD_API_PREFIX || "/dashboard",
  appBaseUrl: process.env.DASHBOARD_APP_URL || "https://dashboard.private.flights"
};

const contents = `window.PRIVATE_FLIGHTS_DASHBOARD_CONFIG = ${JSON.stringify(config, null, 2)};\n`;

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, contents, "utf8");

console.log(`Wrote runtime config to ${outputPath}`);
