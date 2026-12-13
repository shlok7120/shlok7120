// Draws the last year of contributions as a signal trace with a sweeping scan line.
import { writeFileSync } from "node:fs";

const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
  weeks{contributionDays{contributionCount}}}}}}`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "content-type": "application/json" },
  body: JSON.stringify({ query, variables: { login: "shlok7120" } }),
});
const { data, errors } = await response.json();
if (errors) throw new Error(JSON.stringify(errors));

const year = data.user.contributionsCollection.contributionCalendar.weeks.map((week) =>
  week.contributionDays.reduce((total, day) => total + day.contributionCount, 0),
);
// Start just before the first active week, so a quiet start doesn't flatten the trace
const first = year.findIndex((count) => count > 0);
const weeks = year.slice(Math.max(0, Math.min(first < 0 ? 0 : first - 2, year.length - 12)));
// A square-root scale keeps quiet weeks visible next to busy ones
const peak = Math.sqrt(Math.max(...weeks, 1));
const points = weeks.map((count, i) => [24 + (i * 852) / (weeks.length - 1), 150 - (Math.sqrt(count) / peak) * 96]);
const line = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 170" width="900" height="170" role="img" aria-label="Weekly GitHub contributions over the last ${weeks.length} weeks">
<style>
.m{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px}
.trace{stroke-dasharray:4000;animation:draw 9s ease-in-out infinite}
@keyframes draw{0%{stroke-dashoffset:4000}55%,100%{stroke-dashoffset:0}}
.scan{animation:scan 9s linear infinite}
@keyframes scan{from{transform:translateX(0)}to{transform:translateX(852px)}}
@media (prefers-reduced-motion:reduce){.trace{animation:none}.scan{display:none}}
</style>
<rect x=".5" y=".5" width="899" height="169" rx="12" fill="#06080b" stroke="#1d2631"/>
<text class="m" x="24" y="30" fill="#4fd8ff">COMMIT SIGNAL</text>
<text class="m" x="876" y="30" fill="#8d9bad" text-anchor="end">last ${weeks.length} weeks</text>
<path d="M24 54H876M24 102H876M24 150H876" stroke="#141b24"/>
<path d="${line}L876 150L24 150Z" fill="#4fd8ff" opacity=".12"/>
<path class="trace" d="${line}" fill="none" stroke="#4fd8ff" stroke-width="2" stroke-linejoin="round"/>
<rect class="scan" x="24" y="44" width="1.5" height="106" fill="#bff0ff" opacity=".7"/>
</svg>`;

writeFileSync("assets/signal.svg", svg);
console.log(`drew ${weeks.length} weeks`);
