"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Typography } from "@/components/ui/typography";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  useFormField
} from "@/components/ui/form";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { createNewLead } from "@/lib/db/actions";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { socialLinks } from "@/lib/content/about";
import { Reveal } from "@/components/ui/scroll-reveal";
import { SectionHeading } from "@/components/home/section-heading";
import { FilmStrips, FilmStripHorizontal } from "./film-strips";
import {
  CONTACT_LIMITS,
  HONEYPOT_FIELD,
  contactSchema,
  type ContactFormInput,
  type ContactFormValues
} from "@/lib/contact/schema";
import { OR_CONSTANTS } from "@/lib/constants/or.constants";
import { getEmailLink } from "@/lib/utils/links.utils";

/** Monotonic clock for the fill-time check; read only in handlers */
const clock = () => performance.now();

/** A field's error, from the shared schema's message key */
function FieldError() {
  const t = useTranslations();
  const { error, formMessageId } = useFormField();
  if (!error?.message) return null;
  return (
    <p id={formMessageId} className='mt-2 text-xs font-medium text-[#F2A7A0]'>
      {t(error.message)}
    </p>
  );
}

const fieldClasses =
  "bg-transparent dark:bg-transparent border-0 border-b border-[#6B6255] dark:border-[#6B6255] rounded-none px-0 py-3 text-[17px] text-[#EDE6D8] placeholder:text-[#8F887C] focus-visible:ring-0 focus-visible:border-[#D4AF37] dark:focus-visible:border-[#D4AF37] transition-colors font-sans w-full touch-manipulation";

const labelClasses =
  "text-[#A39B8D] dark:text-[#A39B8D] uppercase tracking-[0.14em] text-xs font-semibold font-sans mb-2 block";

type ContactProps = {
  /** Merged onto the section; the landing page clears its fill */
  className?: string;
  /** h1 on the contact page, h2 as a section of the landing page */
  headingAs?: "h1" | "h2";
};

const Contact = ({ className, headingAs = "h2" }: ContactProps) => {
  const t = useTranslations();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  // Spam signals: a hidden field people leave empty, and how long the form
  // has been on screen (people take more than a few seconds)
  const honeypotRef = useRef<HTMLInputElement>(null);
  const shownAt = useRef(0);
  const sending = useRef(false);

  useEffect(() => {
    shownAt.current = clock();
  }, []);

  const form = useForm<ContactFormInput, unknown, ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      description: null
    },
    mode: "onSubmit",
    reValidateMode: "onChange"
  });

  const onSubmit = async (data: ContactFormValues) => {
    // One submission at a time, even on a fast double click
    if (sending.current) return;
    sending.current = true;
    setIsLoading(true);
    setFailed(false);

    try {
      const result = await createNewLead(data, {
        honeypot: honeypotRef.current?.value ?? "",
        elapsedMs: Math.round(clock() - shownAt.current)
      });
      if (!result.ok) {
        setFailed(true);
        return;
      }
      setIsSubmitted(true);
      form.reset();
      shownAt.current = clock();
      toast.success(t("contact_form_success"));
    } catch {
      setFailed(true);
    } finally {
      sending.current = false;
      setIsLoading(false);
    }
  };

  return (
    <section
      className={cn(
        "contact-atmosphere isolate bg-black dark:bg-black py-10 sm:py-12 md:py-16 px-4 sm:px-6 max-w-full",
        className
      )}
    >
      <FilmStrips />
      {/* Below lg: one strip across the top, full bleed */}
      <FilmStripHorizontal className='-mx-4 mb-10 sm:-mx-6' />
      <div className='container mx-auto max-w-lg w-full'>
        <div className='mb-10 space-y-5 text-center'>
          <SectionHeading
            as={headingAs}
            align='center'
            eyebrow={t("contact_header")}
            title={t("contact_heading")}
          />
          <Reveal>
            <p className='text-[17px] leading-[1.65] text-[#B5AD9F]'>
              {t("contact_intro")}
            </p>
          </Reveal>
        </div>

        <Reveal>
          <Form {...form}>
            <form
              onSubmit={(event) => form.handleSubmit(onSubmit)(event)}
              className='space-y-4 sm:space-y-5'
              noValidate
            >
              {isSubmitted && (
                <div className='p-3 sm:p-4 rounded-lg bg-zinc-900 border border-zinc-800'>
                  <Typography
                    variant='body2'
                    className='text-zinc-300 dark:text-zinc-300 text-sm sm:text-base'
                  >
                    {t("contact_form_success")}
                  </Typography>
                </div>
              )}

              <FormField
                control={form.control}
                name='name'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClasses}>
                      {t("contact_form_name_label")}
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        className={fieldClasses}
                        placeholder=''
                        autoComplete='name'
                        maxLength={CONTACT_LIMITS.name}
                      />
                    </FormControl>
                    <FieldError />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='email'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClasses}>
                      {t("contact_form_email_label")}
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type='email'
                        className={fieldClasses}
                        placeholder=''
                        autoComplete='email'
                        maxLength={CONTACT_LIMITS.email}
                      />
                    </FormControl>
                    <FieldError />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='description'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClasses}>
                      {t("contact_form_message_label")}
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value ?? ""}
                        rows={4}
                        maxLength={CONTACT_LIMITS.message}
                        className={cn(
                          fieldClasses,
                          "py-2 resize-none min-h-[80px] sm:min-h-[100px]"
                        )}
                        placeholder=''
                      />
                    </FormControl>
                    <FieldError />
                  </FormItem>
                )}
              />

              {/* Honeypot: off screen and out of the tab order; bots fill it */}
              <div aria-hidden='true' className='absolute -left-[10000px] top-auto h-px w-px overflow-hidden'>
                <label>
                  Leave this field empty
                  <input
                    ref={honeypotRef}
                    type='text'
                    name={HONEYPOT_FIELD}
                    tabIndex={-1}
                    autoComplete='off'
                    defaultValue=''
                  />
                </label>
              </div>

              {failed && (
                <p role='alert' className='text-sm leading-relaxed text-[#F2A7A0]'>
                  {t.rich("contact_form_error", {
                    email: (chunks) => (
                      <a
                        href={getEmailLink(OR_CONSTANTS.EMAIL)}
                        className='underline underline-offset-4 hover:text-[#EDE6D8]'
                      >
                        {chunks}
                      </a>
                    )
                  })}
                </p>
              )}

              <Button
                type='submit'
                disabled={isLoading}
                aria-busy={isLoading}
                className={cn(
                  "w-full border border-[#D4AF37] dark:border-[#D4AF37] bg-transparent dark:bg-transparent hover:bg-[#D4AF37]/10 dark:hover:bg-[#D4AF37]/10 text-[#EDE6D8] font-sans text-[13px] font-semibold uppercase tracking-[0.22em] py-5 sm:py-6 rounded-none transition-colors min-h-[52px] touch-manipulation",
                  "active:bg-[#D4AF37]/20"
                )}
              >
                {isLoading ? (
                  <span className='flex items-center gap-2'>
                    <span aria-hidden className='animate-spin motion-reduce:animate-none'>⟳</span>
                    {t("contact_form_submit")}
                  </span>
                ) : (
                  t("contact_form_submit")
                )}
              </Button>

              <p className='text-center text-[13px] leading-relaxed text-[#A39B8D]'>
                {t.rich("contact_form_privacy_notice", {
                  link: (chunks) => (
                    <Link
                      href='/privacy'
                      className='underline decoration-[#D4AF37]/60 underline-offset-4 hover:text-[#EDE6D8]'
                    >
                      {chunks}
                    </Link>
                  )
                })}
              </p>
            </form>
          </Form>
        </Reveal>

        <Reveal className='flex flex-wrap justify-center gap-4 sm:gap-6 mt-8 sm:mt-10'>
          {socialLinks.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              target='_blank'
              rel='noopener noreferrer'
              className='text-[#B5AD9F] dark:text-[#B5AD9F] uppercase tracking-[0.14em] text-[13px] font-sans hover:text-[#D4AF37] dark:hover:text-[#D4AF37] transition-colors py-2 touch-manipulation'
            >
              {t(link.name)}
            </Link>
          ))}
        </Reveal>
      </div>
    </section>
  );
};

export default Contact;
