import { handle } from "@/lib/api";
import { chat } from "@/lib/copilot";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
export const POST = async (req: Request) => handle(async () => {
  const { messages } = await req.json();
  if (!Array.isArray(messages) || !messages.length) throw new Error("messages required");
  return chat(messages);
});
