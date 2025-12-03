/**
 * Footer Component
 * Navigation and links
 */

"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Footer() {
  const router = useRouter();

  const footerSections = [
    {
      title: "Product",
      links: [
        { label: "Features", href: "#features" },
        { label: "Pricing", href: "#pricing-cta" },
        { label: "Integrations", href: "#" },
        { label: "Roadmap", href: "#" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About Us", href: "#" },
        { label: "Blog", href: "#" },
        { label: "Careers", href: "#" },
        { label: "Contact", href: "#" },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "User Guides", href: "/guides" },
        { label: "Documentation", href: "#" },
        { label: "API Docs", href: "#" },
        { label: "Support", href: "#" },
        { label: "Community", href: "#" },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Privacy Policy", href: "#" },
        { label: "Terms of Service", href: "#" },
        { label: "Compliance", href: "#" },
        { label: "Security", href: "#" },
      ],
    },
  ];

  return (
    <footer className="relative bg-card border-t border-border">
      <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-12 mb-12">
          {/* Brand Column */}
          <div className="col-span-2">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
                <span className="text-primary-foreground font-bold text-xl">B</span>
              </div>
              <span className="text-foreground font-bold text-xl">BKG-STOCK</span>
            </div>
            <p className="text-foreground/80 text-sm mb-6 max-w-sm leading-relaxed">
              Enterprise-grade medical inventory management system for hospitals, 
              clinics, and pharmacies.
            </p>
            <div className="flex items-center gap-3">
              {/* Social Icons Placeholder */}
              <div className="w-10 h-10 rounded-lg bg-muted hover:bg-primary/10 hover:border-primary/30 border border-border transition-all cursor-pointer flex items-center justify-center">
                <span className="text-muted-foreground text-xs">📱</span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-muted hover:bg-primary/10 hover:border-primary/30 border border-border transition-all cursor-pointer flex items-center justify-center">
                <span className="text-muted-foreground text-xs">💼</span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-muted hover:bg-primary/10 hover:border-primary/30 border border-border transition-all cursor-pointer flex items-center justify-center">
                <span className="text-muted-foreground text-xs">🔗</span>
              </div>
            </div>
          </div>

          {/* Link Columns */}
          {footerSections.map((section, index) => (
            <div key={index}>
              <h4 className="text-foreground font-bold mb-5 text-sm uppercase tracking-wider">{section.title}</h4>
              <ul className="space-y-3">
                {section.links.map((link, linkIndex) => (
                  <li key={linkIndex}>
                    {link.href.startsWith("#") ? (
                      <a
                        href={link.href}
                        className="text-foreground/70 hover:text-foreground transition-colors text-sm block"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-foreground/70 hover:text-foreground transition-colors text-sm block"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-border/60 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-foreground/70 text-sm">
            © {new Date().getFullYear()} BKG-STOCK. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-foreground/70 text-sm">
            <span>English</span>
            <span className="text-border">•</span>
            <span>v1.0.0</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
