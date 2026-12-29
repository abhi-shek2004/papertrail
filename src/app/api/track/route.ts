import { z } from "zod";
import { toCustomerView } from "@/domain/customer-view";
import { today } from "@/server/clock";
import { findCustomerOrder } from "@/server/orders";

const body = z.object({ reference: z.string().max(50), email: z.string().max(320) });

// POST, so that email addresses don't end up in server logs or browser history.
export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  const order = parsed.success ? await findCustomerOrder(parsed.data.reference, parsed.data.email) : null;

  // One answer for "no such order" and "wrong email", so nobody can use this
  // page to find out which references exist.
  if (!order) {
    return Response.json(
      { error: "We couldn't find an order with that reference and email. Check both and try again." },
      { status: 404 },
    );
  }
  return Response.json(toCustomerView(order, today()));
}
