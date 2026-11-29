import { _runToolForTests as run } from "../src/lib/copilot";
(async () => {
  const P: never[] = [];
  const r1 = await run("query_database", { query: "select industry, count(*) n from brands group by 1 order by 2 desc" }, P); console.log(JSON.stringify(r1).slice(0, 300));
  for (const q of ["delete from tasks", "select 1; drop table tasks", "with x as (delete from tasks returning *) select * from x"]) {
    try { await run("query_database", { query: q }, P); console.log("NOT BLOCKED", q); } catch (e) { console.log("blocked:", (e as Error).message); }
  }
  const r2 = await run("get_pipeline", { stalled_only: true }, P) as { count: number }; console.log("stalled", r2.count);
  const r3 = await run("propose_task", { title: "x", description: "y", owner_id: "T01" }, P); console.log(r3, P);
  process.exit(0);
})();
