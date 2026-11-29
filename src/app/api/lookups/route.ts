import { handle } from "@/lib/api";
import { getLookups } from "@/lib/metrics";
export const dynamic = "force-dynamic";
export const GET = () => handle(() => getLookups());
