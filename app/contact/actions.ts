"use server";

import { headers } from "next/headers";
import { sendSubmission } from "@/lib/email";
import { tooManyRequests } from "@/lib/rate-limit";
import { inquirySchema } from "@/lib/schemas";

export type FormState = { status: "sent" } | { status: "error"; message: string; fieldErrors?: Record<string, string> };

const toEnv = { general: "EMAIL_TO_GENERAL", catering: "EMAIL_TO_CATERING", event: "EMAIL_TO_EVENT", "notify-ofallon": "EMAIL_TO_GENERAL" } as const;
const typeLabel = { general: "General question", catering: "Catering", event: "Event", "notify-ofallon": "O'Fallon opening" } as const;

export async function submitInquiry(input: unknown): Promise<FormState> {
  const raw = (input ?? {}) as Record<string, unknown>;
  // Honeypot: real visitors never see this field. Pretend success so bots learn nothing.
  if (typeof raw.website === "string" && raw.website.trim()) return { status: "sent" };

  const parsed = inquirySchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (tooManyRequests(`inquiry:${ip}`)) return { status: "error", message: "Too many messages. Please try again in a few minutes." };

  const d = parsed.data;
  const result = await sendSubmission({
    toEnv: toEnv[d.type],
    subject: `[Website] ${typeLabel[d.type]} inquiry from ${d.firstName} ${d.lastName}`,
    replyTo: d.email,
    rows: [
      ["Type", typeLabel[d.type]],
      ["Name", `${d.firstName} ${d.lastName}`],
      ["Email", d.email],
      ["Phone", d.phone],
      ["Location", d.location],
      ["Event date", d.eventDate],
      ["Guests", d.guestCount?.toString()],
      ["Message", d.message],
    ],
  });
  if (!result.ok) return { status: "error", message: "We couldn't send your message. Please try again or call your nearest location." };
  return { status: "sent" };
}
