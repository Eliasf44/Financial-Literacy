import { z } from "zod";
import { planSchema } from "@/lib/plan";
import { readPlan, writePlan } from "@/lib/plan-store";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function GET() {
  try { return json(await readPlan()); }
  catch { return json({ error: "We couldn’t load your saved information. Please try again. Your saved data has not been replaced." }, 500); }
}
export async function PUT(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "This request came from a different website." }, 403);
  if (!request.headers.get("content-type")?.includes("application/json")) return json({ error: "Expected JSON data." }, 415);
  if (Number(request.headers.get("content-length")) > 262144) return json({ error: "This plan is too large to save." }, 413);
  let raw: unknown;
  try {
    const body = await request.text();
    if (body.length > 262144) return json({ error: "This plan is too large to save." }, 413);
    raw = JSON.parse(body);
  } catch { return json({ error: "The submitted data could not be read." }, 400); }
  const result = z.object({ plan: planSchema, revision: z.number().int().min(0) }).strict().safeParse(raw);
  if (!result.success) return json({ error: "Please check the highlighted information.", issues: result.error.issues }, 400);
  try {
    const saved = await writePlan(result.data.plan, result.data.revision);
    return saved ? json(saved) : json({ error: "This plan was changed in another tab. Download a copy of your edits before reloading to see the newer version." }, 409);
  } catch { return json({ error: "We couldn’t save your changes. Keep this page open and try again." }, 500); }
}
