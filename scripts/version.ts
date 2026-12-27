// Runs before every build: public/version.json says when the newest version was made and what it brings. Every page carries the same moment (next.config.ts, app/[lang]/layout.tsx),
// so an app that is open can tell that the site has something newer (lib/useUpdate.ts).
import { writeFileSync } from "node:fs";
import { RELEASE } from "../content/release.ts";

writeFileSync("public/version.json", JSON.stringify({ at: Date.now(), what: RELEASE }));
