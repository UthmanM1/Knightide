"use client";

import { useState } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import FAQAccordion from "@/components/ui/FAQAccordion";
import ContactForm from "@/components/ContactForm";
import { getSupportTopic } from "@/lib/support-topics";
import { useToast } from "@/components/ui/Toast";

export default function SupportTopicPage() {
  const params = useParams<{ topic: string }>();
  const topic = getSupportTopic(params.topic);
  const { push } = useToast();
  const [submitted, setSubmitted] = useState(false);

  if (!topic) {
    notFound();
  }

  return (
    <div>
      <section className="section pb-10 pt-12 sm:pt-16">
        <div className="section-inner max-w-2xl">
          <span className="eyebrow">Support</span>
          <h1 className="mt-4 text-4xl sm:text-5xl">{topic.title}</h1>
          <p className="mt-5 text-base text-mist-300">{topic.body}</p>
          <Link href="/support" className="mt-4 inline-block text-sm font-semibold text-lime-500 hover:text-lime-400">
            &larr; All support topics
          </Link>
        </div>
      </section>

      <section className="section pt-0">
        <div className="section-inner grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h2 className="font-display text-2xl">Frequently asked</h2>
            <div className="mt-5">
              <FAQAccordion items={topic.faqs} />
            </div>
          </div>

          <div className="card">
            <h2 className="font-display text-xl">Still need help?</h2>
            <p className="mt-2 text-sm text-mist-400">
              Don&apos;t include passwords, your full generated key or health information.
            </p>
            {submitted ? (
              <p className="mt-4 text-sm text-lime-400">
                Thanks! We&apos;ve received your message and sent a confirmation email.
              </p>
            ) : (
              <div className="mt-4">
                <ContactForm
                  kind="support"
                  context={topic.title}
                  idPrefix="topic"
                  onSent={() => {
                    setSubmitted(true);
                    push("Message sent to Knightide Support");
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
