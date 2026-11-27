// One scheduler tick, for system cron:  * * * * *  cd /path/to/site && npm run jobs
import "./env";
import { closeDb } from "../src/db";
import { runDueWork } from "../src/lib/jobs";
(async () => { console.log(await runDueWork()); await closeDb(); })().catch((e) => { console.error(e.message); process.exit(1); });
