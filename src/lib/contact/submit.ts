import { contactSchema, MIN_FILL_MS, type ContactSignals, type ContactFormValues } from "./schema.ts";

/**
 * What the visitor's browser hears back. Deliberately coarse: no database
 * or validation detail ever leaves the server.
 */
export type SubmitResult = { ok: true } | { ok: false; error: "invalid" | "busy" | "failed" };

/** Everything the submission touches outside itself, so it can be tested */
export interface LeadStore {
  /** Leads with this email (case ignored) created since `since` */
  countByEmailSince(email: string, since: Date): Promise<number>;
  /** All leads created since `since` */
  countSince(since: Date): Promise<number>;
  insert(lead: ContactFormValues): Promise<void>;
  notify(lead: ContactFormValues): Promise<void>;
  log(message: string, detail?: unknown): void;
  now(): Date;
}

export const SAME_EMAIL_WINDOW_MS = 10 * 60 * 1000;
export const GLOBAL_WINDOW_MS = 60 * 60 * 1000;
export const GLOBAL_MAX = 20;

/** Single line, so it can't add headers or spill out of the email subject */
export const subjectSafe = (text: string) => text.replace(/[\r\n\u2028\u2029]+/g, " ").trim();

export async function submitLead(
  input: unknown,
  signals: ContactSignals,
  store: LeadStore
): Promise<SubmitResult> {
  // Bots: answer as if it worked, keep nothing
  if (typeof signals.honeypot === "string" && signals.honeypot.trim() !== "") {
    store.log("contact: honeypot filled, dropped");
    return { ok: true };
  }
  const elapsed = Number(signals.elapsedMs);
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) {
    store.log("contact: submitted too fast, dropped", { elapsedMs: signals.elapsedMs });
    return { ok: true };
  }

  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    store.log("contact: invalid input", {
      fields: parsed.error.issues.map((issue) => issue.path.join("."))
    });
    return { ok: false, error: "invalid" };
  }
  const lead = parsed.data;
  const now = store.now().getTime();

  try {
    const [sameEmail, total] = await Promise.all([
      store.countByEmailSince(lead.email, new Date(now - SAME_EMAIL_WINDOW_MS)),
      store.countSince(new Date(now - GLOBAL_WINDOW_MS))
    ]);
    if (sameEmail > 0) {
      store.log("contact: same email within 10 minutes, refused");
      return { ok: false, error: "busy" };
    }
    if (total >= GLOBAL_MAX) {
      store.log("contact: hourly limit reached, refused", { total });
      return { ok: false, error: "busy" };
    }
  } catch (error) {
    // The limit can't be checked: let a real message through rather than
    // losing it, and say so in the logs
    store.log("contact: rate limit check failed, allowing", errorSummary(error));
  }

  try {
    await store.insert(lead);
  } catch (error) {
    store.log("contact: insert failed", errorSummary(error));
    return { ok: false, error: "failed" };
  }

  // The lead is saved; a notification failure must not fail the submission
  try {
    await store.notify(lead);
  } catch (error) {
    store.log("contact: notification failed", errorSummary(error));
  }
  return { ok: true };
}

/** Error name and message only: never the visitor's text */
function errorSummary(error: unknown) {
  if (error instanceof Error) return { name: error.name, message: error.message };
  if (error && typeof error === "object" && "message" in error) {
    return { message: String((error as { message: unknown }).message) };
  }
  return { error: String(error) };
}
