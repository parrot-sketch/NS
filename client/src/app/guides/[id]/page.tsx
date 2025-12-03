/**
 * Individual Guide Page
 * Displays full guide content with modern, readable design
 */

"use client";

import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { ArrowLeft, BookOpen, Loader2 } from "lucide-react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const guideFiles: Record<string, string> = {
  locations: "USER_GUIDE_LOCATIONS.md",
  inventory: "USER_GUIDE_INVENTORY.md",
  purchases: "USER_GUIDE_PURCHASES.md",
  sales: "USER_GUIDE_SALES.md",
  dispatch: "USER_GUIDE_DISPATCH.md",
};

export default function GuideDetailPage() {
  const params = useParams();
  const guideId = params.id as string;
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadGuide = async () => {
      const fileName = guideFiles[guideId];
      if (!fileName) {
        setContent("# Guide Not Found\n\nThe requested guide could not be found.");
        setLoading(false);
        return;
      }

      try {
        // Fetch the markdown file from public directory
        const response = await fetch(`/guides/${fileName}`);
        if (!response.ok) {
          throw new Error("Failed to load guide");
        }
        const text = await response.text();
        setContent(text);
      } catch (error) {
        console.error("Error loading guide:", error);
        setContent("# Error Loading Guide\n\nFailed to load the guide content. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    loadGuide();
  }, [guideId]);


  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p>Loading guide...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50 shadow-sm">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <Link
            href="/guides"
            className="inline-flex items-center gap-2 text-foreground hover:text-primary transition-colors group"
          >
            <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform" />
            <span className="font-semibold">Back to Guides</span>
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-b border-border px-8 py-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                  {guideId.charAt(0).toUpperCase() + guideId.slice(1)} Module Guide
                </h1>
                <p className="text-sm text-muted-foreground mt-1">Complete documentation and step-by-step instructions</p>
              </div>
            </div>
          </div>
          
          <div className="px-6 sm:px-8 md:px-12 py-8 sm:py-12">
            <div
              className={cn(
                "prose prose-lg dark:prose-invert max-w-none",
                // Headings
                "prose-h1:text-3xl sm:text-4xl prose-h1:font-bold prose-h1:text-foreground prose-h1:mb-6 prose-h1:mt-0 prose-h1:leading-tight",
                "prose-h2:text-2xl sm:text-3xl prose-h2:font-bold prose-h2:text-foreground prose-h2:mt-12 prose-h2:mb-6 prose-h2:pb-3 prose-h2:border-b prose-h2:border-border/50",
                "prose-h3:text-xl sm:text-2xl prose-h3:font-semibold prose-h3:text-foreground prose-h3:mt-8 prose-h3:mb-4",
                "prose-h4:text-lg sm:text-xl prose-h4:font-semibold prose-h4:text-foreground prose-h4:mt-6 prose-h4:mb-3",
                // Paragraphs
                "prose-p:text-base prose-p:text-foreground/90 prose-p:leading-7 prose-p:mb-6",
                // Links
                "prose-a:text-primary prose-a:font-medium prose-a:no-underline hover:prose-a:underline prose-a:transition-all",
                // Strong/Bold
                "prose-strong:text-foreground prose-strong:font-semibold",
                // Lists
                "prose-ul:my-6 prose-ul:space-y-3 prose-ul:list-disc prose-ul:pl-6",
                "prose-ol:my-6 prose-ol:space-y-3 prose-ol:pl-6",
                "prose-li:text-foreground/90 prose-li:leading-7 prose-li:marker:text-primary",
                // Code
                "prose-code:text-sm prose-code:font-mono prose-code:text-primary prose-code:bg-muted/80 prose-code:px-2 prose-code:py-1 prose-code:rounded prose-code:before:content-[''] prose-code:after:content-['']",
                "prose-pre:bg-muted/50 prose-pre:border prose-pre:border-border prose-pre:rounded-lg prose-pre:p-4 prose-pre:overflow-x-auto",
                "prose-pre code:bg-transparent prose-pre code:p-0",
                // Blockquotes
                "prose-blockquote:border-l-4 prose-blockquote:border-primary prose-blockquote:pl-6 prose-blockquote:italic prose-blockquote:text-muted-foreground prose-blockquote:bg-muted/30 prose-blockquote:py-4 prose-blockquote:rounded-r-lg",
                // Tables
                "prose-table:w-full prose-table:border-collapse prose-table:my-8",
                "prose-th:border prose-th:border-border prose-th:bg-muted/50 prose-th:p-4 prose-th:text-left prose-th:font-semibold prose-th:text-foreground",
                "prose-td:border prose-td:border-border prose-td:p-4 prose-td:text-foreground/90",
                // Images
                "prose-img:rounded-xl prose-img:shadow-lg prose-img:my-8 prose-img:border prose-img:border-border",
                // Horizontal rules
                "prose-hr:border-border prose-hr:my-12 prose-hr:opacity-50"
              )}
            >
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({node, ...props}) => <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-6 mt-0 leading-tight" {...props} />,
                  h2: ({node, ...props}) => <h2 className="text-2xl sm:text-3xl font-bold text-foreground mt-12 mb-6 pb-3 border-b border-border/50" {...props} />,
                  h3: ({node, ...props}) => <h3 className="text-xl sm:text-2xl font-semibold text-foreground mt-8 mb-4" {...props} />,
                  p: ({node, ...props}) => <p className="text-base text-foreground/90 leading-7 mb-6" {...props} />,
                  ul: ({node, ...props}) => <ul className="my-6 space-y-3 list-disc pl-6" {...props} />,
                  ol: ({node, ...props}) => <ol className="my-6 space-y-3 pl-6" {...props} />,
                  li: ({node, ...props}) => <li className="text-foreground/90 leading-7 marker:text-primary" {...props} />,
                  strong: ({node, ...props}) => <strong className="font-semibold text-foreground" {...props} />,
                  a: ({node, ...props}) => <a className="text-primary font-medium no-underline hover:underline transition-all" {...props} />,
                  code: ({node, inline, ...props}: any) => 
                    inline ? (
                      <code className="text-sm font-mono text-primary bg-muted/80 px-2 py-1 rounded" {...props} />
                    ) : (
                      <code className="text-sm font-mono" {...props} />
                    ),
                  pre: ({node, ...props}) => <pre className="bg-muted/50 border border-border rounded-lg p-4 overflow-x-auto my-6" {...props} />,
                }}
              >
                {content}
              </ReactMarkdown>
            </div>
          </div>
        </div>

        {/* Back to Guides CTA */}
        <div className="mt-12 text-center">
          <Link href="/guides">
            <Button variant="outline" size="lg">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to All Guides
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}

