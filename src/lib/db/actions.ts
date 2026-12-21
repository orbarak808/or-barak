"use server";

import { Resend } from "resend";
import type { ContactFormValues, ContactSignals } from "../contact/schema";
import { submitLead, subjectSafe, type LeadStore, type SubmitResult } from "../contact/submit";
import { OR_CONSTANTS } from "../constants/or.constants";

// Resend's shared sender — works without a verified domain.
const NOTIFICATION_FROM = "onboarding@resend.dev";

/** Escape LIKE wildcards so an email matches only itself (case ignored) */
const likeExact = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

async function db() {
  // Loaded on use, so a missing key fails this request, not the page
  return (await import("./supabase")).supabase;
}

const store: LeadStore = {
  async countByEmailSince(email, since) {
    const { count, error } = await (await db())
      .from("leads")
      .select("id", { count: "exact", head: true })
      .ilike("email", likeExact(email))
      .gte("created_at", since.toISOString());
    if (error) throw error;
    return count ?? 0;
  },
  async countSince(since) {
    const { count, error } = await (await db())
      .from("leads")
      .select("id", { count: "exact", head: true })
      .gte("created_at", since.toISOString());
    if (error) throw error;
    return count ?? 0;
  },
  async insert(lead) {
    const { error } = await (await db()).from("leads").insert({
      name: lead.name,
      email: lead.email,
      description: lead.description
    });
    if (error) throw error;
  },
  async notify(lead: ContactFormValues) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: NOTIFICATION_FROM,
      to: OR_CONSTANTS.EMAIL,
      subject: `New inquiry from ${subjectSafe(lead.name)}`,
      replyTo: lead.email,
      text: [
        `Name: ${lead.name}`,
        `Email: ${lead.email}`,
        "",
        "Message:",
        lead.description || "(no message)"
      ].join("\n")
    });
    if (error) throw error;
  },
  log(message, detail) {
    if (detail === undefined) console.warn(message);
    else console.warn(message, detail);
  },
  now: () => new Date()
};

/** The contact form's server action. Everything is checked again here. */
export async function createNewLead(
  lead: unknown,
  signals: ContactSignals
): Promise<SubmitResult> {
  return submitLead(lead, signals ?? {}, store);
}
