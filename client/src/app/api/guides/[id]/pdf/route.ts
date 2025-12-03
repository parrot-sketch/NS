/**
 * PDF Generation API Route
 * Generates PDF for user guides server-side using Puppeteer
 * Can optionally store in S3 for caching
 */

import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { marked } from "marked";
import { s3PDFService } from "@/lib/services/s3-pdf-service";

const guideFiles: Record<string, string> = {
  locations: "USER_GUIDE_LOCATIONS.md",
  inventory: "USER_GUIDE_INVENTORY.md",
  purchases: "USER_GUIDE_PURCHASES.md",
  sales: "USER_GUIDE_SALES.md",
  dispatch: "USER_GUIDE_DISPATCH.md",
};

// Configure marked for better rendering
marked.setOptions({
  gfm: true,
  breaks: true,
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const fileName = guideFiles[id];

    if (!fileName) {
      return NextResponse.json({ error: "Guide not found" }, { status: 404 });
    }

    // Read the markdown file
    const filePath = path.join(process.cwd(), "public", "guides", fileName);
    
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: "Guide file not found" }, { status: 404 });
    }

    // Check S3 for pre-generated PDF first (if configured)
    if (s3PDFService.isConfigured()) {
      const s3PDF = await s3PDFService.getPDF(id);
      if (s3PDF) {
        // Convert Buffer to Uint8Array for NextResponse (BodyInit compatible)
        // getPDF returns Buffer | null, so we know it's a Buffer here
        const body = new Uint8Array(s3PDF);
        
        return new NextResponse(body, {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="${id}_User_Guide.pdf"`,
            "Cache-Control": "public, max-age=86400", // Cache for 24 hours
            "X-PDF-Source": "s3", // Indicate PDF came from S3
          },
        });
      }
    }

    const markdownContent = fs.readFileSync(filePath, "utf-8");
    const htmlContent = marked.parse(markdownContent) as string;

    // Create HTML document with styling
    const fullHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    h1 {
      font-size: 2.5em;
      border-bottom: 3px solid #5f0f40;
      padding-bottom: 10px;
      margin-top: 0;
    }
    h2 {
      font-size: 2em;
      color: #5f0f40;
      margin-top: 40px;
    }
    h3 {
      font-size: 1.5em;
      color: #9a031e;
      margin-top: 30px;
    }
    h4 {
      font-size: 1.2em;
      color: #0f4c5c;
      margin-top: 20px;
    }
    code {
      background: #f4f4f4;
      padding: 2px 6px;
      border-radius: 3px;
      font-family: 'Courier New', monospace;
    }
    pre {
      background: #f4f4f4;
      padding: 15px;
      border-radius: 5px;
      overflow-x: auto;
    }
    ul, ol {
      margin: 15px 0;
      padding-left: 30px;
    }
    li {
      margin: 8px 0;
    }
    a {
      color: #5f0f40;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
    strong {
      color: #222;
    }
    @media print {
      body {
        padding: 20px;
      }
    }
  </style>
</head>
<body>
  ${htmlContent}
</body>
</html>
    `;

    // Try to use Puppeteer if available, otherwise return HTML
    try {
      const puppeteer = await import("puppeteer");
      const browser = await puppeteer.default.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      });

      const page = await browser.newPage();
      await page.setContent(fullHTML, { waitUntil: "networkidle0" });
      
      const pdfBuffer = await page.pdf({
        format: "A4",
        printBackground: true,
        margin: {
          top: "20mm",
          right: "15mm",
          bottom: "20mm",
          left: "15mm",
        },
      });

      await browser.close();

      // Store in S3 for future requests (if configured)
      if (s3PDFService.isConfigured()) {
        await s3PDFService.storePDF(id, Buffer.from(pdfBuffer));
      }

      // Convert to Uint8Array for NextResponse (BodyInit compatible)
      const body = new Uint8Array(pdfBuffer);
      
      return new NextResponse(body, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${id}_User_Guide.pdf"`,
          "Cache-Control": "public, max-age=3600", // Cache for 1 hour
          "X-PDF-Source": "generated", // Indicate PDF was just generated
        },
      });
    } catch (puppeteerError) {
      // Fallback: If Puppeteer fails, we could:
      // 1. Use AWS S3 to fetch pre-generated PDF
      // 2. Use a different PDF library
      // 3. Return HTML for now
      console.error("Puppeteer error, using fallback:", puppeteerError);
      
      // For now, return HTML as fallback
      // In production, you could fetch from S3 here
      return new NextResponse(fullHTML, {
        headers: {
          "Content-Type": "text/html",
          "Content-Disposition": `inline; filename="${id}_guide.html"`,
        },
      });
    }
  } catch (error) {
    console.error("Error generating PDF:", error);
    return NextResponse.json(
      { error: "Failed to generate PDF" },
      { status: 500 }
    );
  }
}

