import { getTasks, getLookups } from "@/lib/metrics";
import TaskBoard from "@/components/TaskBoard";
import { PageHeader } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Tasks() {
  const [tasks, lk] = await Promise.all([getTasks(), getLookups()]);
  return (
    <div>
      <PageHeader title="Execution: tasks & action items" />
      <TaskBoard tasks={tasks as never} lookups={lk as never} />
    </div>
  );
}
