"use server";

import { headers } from "next/headers";
import { sendSubmission } from "@/lib/email";
import { tooManyRequests } from "@/lib/rate-limit";
import { eventRequestSchema } from "@/lib/schemas";
import type { FormState } from "../contact/actions";

export async function submitEventRequest(input: unknown): Promise<FormState> {
  const raw = (input ?? {}) as Record<string, unknown>;
  if (typeof raw.website === "string" && raw.website.trim()) return { status: "sent" };

  const parsed = eventRequestSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (tooManyRequests(`event:${ip}`)) return { status: "error", message: "Too many requests. Please try again in a few minutes." };

  const d = parsed.data;
  const label = d.type === "catering" ? "Catering" : "Dine-In Party";
  const result = await sendSubmission({
    toEnv: "EMAIL_TO_OFALLON",
    subject: `[Website] O'Fallon ${label} request from ${d.firstName} ${d.lastName}`,
    replyTo: d.email,
    rows: [
      ["Request", `${label} (O'Fallon)`],
      ["Name", `${d.firstName} ${d.lastName}`],
      ["Email", d.email],
      ["Phone", d.phone],
      ["Date", d.eventDate],
      ["Time", d.eventTime],
      ["Guests", String(d.guestCount)],
      ["Fulfillment", d.fulfillment],
      ["Menu", d.package],
      ["Notes", d.notes],
    ],
  });
  if (!result.ok) return { status: "error", message: "We couldn't send your request. Please try again or call us." };
  return { status: "sent" };
}
