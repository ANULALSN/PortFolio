import { ArrowDown, ArrowUpRight, Mail } from "lucide-react";
import {
  ChapterLabel,
  DecorativeAssetLayer,
  EditorialHeading,
  GlassSurface,
  HandwrittenNote,
  PrimaryButton,
  ScrollReveal,
  SecondaryButton,
} from "@/components/primitives";
import type { ContactContentData } from "@/types/portfolio";
import { CopyEmailButton } from "./contact/CopyEmailButton";

interface ContactSectionProps {
  data: ContactContentData;
}

/**
 * Chapter 06 — Connection (Contact Section).
 * Natural Paper & Glass continuation with pressed-leaf decoration,
 * localized vermilion/sage diffusion, direct email action, copy button,
 * and CMS-configurable social/resume links.
 */
export function ContactSection({ data }: ContactSectionProps) {
  const socialLinks = [
    { label: "GitHub", href: data.githubUrl },
    { label: "LinkedIn", href: data.linkedinUrl },
    { label: "Instagram", href: data.instagramUrl },
  ].filter((item): item is { label: string; href: string } =>
    Boolean(item.href && item.href.trim().length > 0)
  );

  const hasEmail = Boolean(data.email && data.email.trim().length > 0);
  const hasResume = Boolean(data.resumeUrl && data.resumeUrl.trim().length > 0);

  return (
    <section
      id="contact"
      aria-label="Contact"
      className="relative w-full scroll-mt-24 overflow-x-clip px-5 py-16 sm:px-8 sm:py-20 lg:px-14 lg:py-20"
    >
      <ScrollReveal className="relative mx-auto w-full max-w-[1220px]">
        <div className="relative mx-auto max-w-[980px]">
          {/* Handwritten note top-right */}
          <div className="mb-4 flex justify-end pr-2 sm:pr-6">
            <HandwrittenNote rotationDeg={-12}>{data.marginNote}</HandwrittenNote>
          </div>

          <div className="relative">
            {/* Restrained leaf decoration & localized colour diffusion beneath frosted glass */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-8 -top-8 z-0 h-56 w-56 rounded-full bg-[var(--color-vermilion)]/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-8 -right-6 z-0 h-56 w-64 rounded-full bg-[var(--color-sage)]/35 blur-3xl"
            />

            <DecorativeAssetLayer
              src="/assets/pressed-leaf.png"
              alt=""
              width={500}
              height={500}
              rotationDeg={-16}
              className="absolute -bottom-8 -left-6 z-0 w-32 opacity-90 sm:w-40"
            />

            <GlassSurface
              variant="frosted"
              radius="xl"
              surfaceClassName="p-7 sm:p-10 lg:p-12"
            >
              <ChapterLabel className="!text-[clamp(0.75rem,1.2vw,1.0625rem)]">
                {data.chapterLabel}
              </ChapterLabel>

              <EditorialHeading
                prefix={data.headingPrefix}
                italicAccent={data.headingItalic}
                suffix={data.headingSuffix}
                variant="section"
                as="h2"
                className="mt-3 !text-[clamp(2.35rem,4.7vw,4.2rem)] [&_em]:!text-[clamp(2.35rem,4.7vw,4.2rem)]"
              />

              <p className="mt-4 max-w-2xl font-sans text-[clamp(1rem,1.4vw,1.28rem)] font-normal leading-[1.48] text-[var(--color-graphite)]">
                {data.supportingText}
              </p>

              {/* Direct Email Block + Contact Actions */}
              {hasEmail ? (
                <div className="mt-7 space-y-5">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                      DROP ME A LINE
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                      <a
                        href={`mailto:${data.email}`}
                        className="font-serif text-[clamp(1.65rem,2.5vw,2.3rem)] font-normal leading-tight text-[var(--color-ink)] transition-colors hover:text-[var(--color-vermilion)]"
                      >
                        {data.email}
                      </a>
                      <CopyEmailButton email={data.email!} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <PrimaryButton
                      href={`mailto:${data.email}`}
                      className="!px-6 !py-3 !text-base sm:!text-[17px]"
                    >
                      <Mail className="h-4 w-4" strokeWidth={1.75} />
                      Send an email
                    </PrimaryButton>

                    {hasResume ? (
                      <SecondaryButton
                        href={data.resumeUrl!}
                        download
                        className="!px-6 !py-3 !text-base sm:!text-[17px]"
                      >
                        Download résumé
                        <ArrowDown className="h-4 w-4" strokeWidth={1.75} />
                      </SecondaryButton>
                    ) : null}

                    {socialLinks.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-divider)] px-5 py-2.5 font-mono text-xs uppercase tracking-[0.08em] text-[var(--color-ink)] transition-colors hover:border-[var(--color-vermilion)] hover:text-[var(--color-vermilion)] sm:text-sm"
                      >
                        {link.label}
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Availability Indicator */}
              <div className="mt-7 flex items-center gap-3 border-t border-[var(--color-divider)] pt-5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--color-vermilion)]" />
                <p className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--color-graphite)] sm:text-sm">
                  {data.availabilityNote}
                </p>
              </div>
            </GlassSurface>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
