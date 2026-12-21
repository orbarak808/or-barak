import * as z from "zod";

// zod probes for eval support (new Function) to compile validators; the
// site's CSP forbids eval, so skip the probe instead of tripping the CSP
z.config({ jitless: true });

/**
 * The contact form's fields, checked the same way in the browser (for
 * friendly messages) and on the server (the only check that counts).
 * Messages are message keys, translated by the form.
 */
export const CONTACT_LIMITS = { name: 100, email: 200, message: 5000 } as const;

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "contact_form_name_required" })
    .max(CONTACT_LIMITS.name, { message: "contact_form_name_too_long" }),
  email: z
    .string()
    .trim()
    .min(1, { message: "contact_form_email_required" })
    .max(CONTACT_LIMITS.email, { message: "contact_form_email_invalid" })
    .pipe(z.email({ message: "contact_form_email_invalid" })),
  description: z
    .string()
    .trim()
    .max(CONTACT_LIMITS.message, { message: "contact_form_message_too_long" })
    .nullable()
    .transform((value) => (value ? value : null))
});

export type ContactFormInput = z.input<typeof contactSchema>;
export type ContactFormValues = z.output<typeof contactSchema>;

/** Spam signals sent with the form; never stored */
export interface ContactSignals {
  /** The hidden field; people leave it empty */
  honeypot?: unknown;
  /** Milliseconds between the form appearing and the submit */
  elapsedMs?: unknown;
}

/** Name of the hidden honeypot input */
export const HONEYPOT_FIELD = "leave_this_empty";
/** People take longer than this to fill the form in */
export const MIN_FILL_MS = 3000;
