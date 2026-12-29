import { z } from "zod";
import { STAGES } from "@/domain/order";
import { RuleError } from "@/domain/transitions";
import { changeOrder, ConflictError, NotFoundError } from "@/server/orders";

const body = z.object({
  action: z.discriminatedUnion("type", [
    z.object({ type: z.literal("ADVANCE") }),
    z.object({ type: z.literal("HOLD"), reason: z.string().max(500) }),
    z.object({ type: z.literal("RELEASE") }),
    z.object({ type: z.literal("CHASE"), note: z.string().max(500) }),
  ]),
  actor: z.string().trim().min(1, "Enter your name.").max(100),
  expectedStage: z.enum([...STAGES, "ON_HOLD"]),
});

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request, { params }: RouteContext<"/api/orders/[reference]/actions">) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return fail(400, issue?.path[0] === "actor" ? "Enter your name." : `Invalid request: ${issue?.path.join(".") || "body"}.`);
  }

  const { reference } = await params;
  try {
    return Response.json({ order: await changeOrder({ reference, ...parsed.data }) });
  } catch (error) {
    if (error instanceof NotFoundError) return fail(404, error.message);
    if (error instanceof ConflictError) return fail(409, error.message);
    if (error instanceof RuleError) return fail(422, error.message);
    throw error;
  }
}
