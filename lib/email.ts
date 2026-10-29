import { Resend } from "resend";

export type SendResult = { ok: true } | { ok: false; error: string };

type Message = {
  /** Env var that holds the recipient list for this message (comma separated). Falls back to EMAIL_TO_DEFAULT. */
  toEnv: string;
  subject: string;
  replyTo: string;
  /** Label / value rows rendered in both the plain text and HTML bodies. */
  rows: [label: string, value: string | undefined][];
};

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const recipients = (toEnv: string) =>
  (process.env[toEnv] || process.env.EMAIL_TO_DEFAULT || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/** Sends a submission to the team inbox through Resend. Never throws: callers get a result they can show to the visitor. */
export async function sendSubmission({ toEnv, subject, replyTo, rows }: Message): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = recipients(toEnv);
  if (!apiKey || !from || to.length === 0) {
    console.error("[email] RESEND_API_KEY, EMAIL_FROM or recipients are not configured");
    return { ok: false, error: "not-configured" };
  }

  const filled = rows.filter((r): r is [string, string] => Boolean(r[1]?.trim()));
  const text = filled.map(([label, value]) => `${label}: ${value}`).join("\n");
  const html = `<table cellpadding="6" style="font-family:system-ui,sans-serif;font-size:15px">${filled
    .map(([label, value]) => `<tr><td valign="top"><strong>${escapeHtml(label)}</strong></td><td style="white-space:pre-wrap">${escapeHtml(value)}</td></tr>`)
    .join("")}</table>`;

  try {
    const { error } = await new Resend(apiKey).emails.send({ from, to, replyTo, subject, text, html });
    if (error) {
      console.error("[email] Resend rejected the message", error);
      return { ok: false, error: "send-failed" };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] Resend request failed", err);
    return { ok: false, error: "send-failed" };
  }
}
