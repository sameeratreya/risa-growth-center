import { handle } from "@/lib/api";
import { createTask, updateTask, deleteTask } from "@/lib/mutations";
import { getTasks } from "@/lib/metrics";
export const dynamic = "force-dynamic";
export const GET = () => handle(() => getTasks());
export const POST = async (req: Request) => handle(async () => createTask(await req.json()));
export const PATCH = async (req: Request) => handle(async () => { const b = await req.json(); return updateTask(Number(b.task_id), b); });
export const DELETE = async (req: Request) => handle(async () => { const b = await req.json(); await deleteTask(Number(b.task_id)); return { ok: true }; });
