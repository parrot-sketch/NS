/**
 * Testimonials Section Component
 * Customer testimonials and social proof
 */

"use client";

import { Quote } from "lucide-react";

const testimonials = [
  {
    name: "Dr. Sarah Johnson",
    role: "CMO, City General",
    quote:
      "Rounds are smoother because we can approve transfers on our phones. BKG-STOCK finally matches the pace of the hospital.",
  },
  {
    name: "Emily Rodriguez",
    role: "Pharmacy Director, Community Rx",
    quote:
      "Expiry alerts and FEFO prompts show up before I even sit down at my desk. It feels like I have another coordinator.",
  },
  {
    name: "Michael Chen",
    role: "Ops Lead, Regional Clinics",
    quote:
      "We launched three satellite clinics in a week. The guided setup and mobile-first playbooks made it foolproof.",
  },
];

export default function Testimonials() {
  return (
    <section className="relative bg-background px-4 py-20 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-12 text-center space-y-4">
          <h2 className="text-3xl font-bold text-foreground sm:text-4xl lg:text-5xl leading-tight">
            Built with clinicians, proven in the field.
          </h2>
          <p className="text-base text-muted-foreground sm:text-lg max-w-2xl mx-auto">
            Swipe through a few notes from teams using the mobile experience every day.
          </p>
        </div>

        {/* Testimonials Grid - Responsive: 1 col mobile, 3 col desktop */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {testimonials.map((testimonial) => (
            <article
              key={testimonial.name}
              className="group relative rounded-3xl border border-border/60 bg-card/90 p-6 lg:p-8 shadow-lg shadow-black/5 transition-all duration-300 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/10 hover:-translate-y-1"
            >
              {/* Quote icon */}
              <div className="mb-4">
                <Quote className="h-6 w-6 text-primary dark:text-accent opacity-60" />
              </div>
              
              {/* Quote text */}
              <p className="text-base text-foreground leading-relaxed mb-6">"{testimonial.quote}"</p>
              
              {/* Author info */}
              <div className="border-t border-border/40 pt-4">
                <div className="text-sm font-bold text-foreground">{testimonial.name}</div>
                <p className="text-xs text-muted-foreground mt-1">{testimonial.role}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
