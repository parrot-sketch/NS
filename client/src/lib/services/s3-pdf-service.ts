/**
 * S3 PDF Service
 * Handles storing and retrieving PDFs from AWS S3
 * Optional service - falls back to on-demand generation if not configured
 */

interface S3Config {
  bucket: string;
  region: string;
  accessKeyId?: string;
  secretAccessKey?: string;
}

class S3PDFService {
  private config: S3Config | null = null;
  private s3Client: any = null;

  constructor() {
    // Initialize S3 client if credentials are available
    if (
      process.env.AWS_S3_BUCKET &&
      process.env.AWS_REGION &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY
    ) {
      this.config = {
        bucket: process.env.AWS_S3_BUCKET,
        region: process.env.AWS_REGION,
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      };
    }
  }

  /**
   * Check if S3 is configured
   */
  isConfigured(): boolean {
    return this.config !== null;
  }

  /**
   * Get PDF from S3 if it exists
   */
  async getPDF(guideId: string): Promise<Buffer | null> {
    if (!this.isConfigured()) {
      return null;
    }

    try {
      // Lazy load AWS SDK (only if configured)
      let S3Client, GetObjectCommand;
      try {
        const s3Module = await import("@aws-sdk/client-s3");
        S3Client = s3Module.S3Client;
        GetObjectCommand = s3Module.GetObjectCommand;
      } catch (importError) {
        console.warn("AWS SDK not available, S3 features disabled");
        return null;
      }
      
      if (!this.s3Client) {
        this.s3Client = new S3Client({
          region: this.config!.region,
          credentials: {
            accessKeyId: this.config!.accessKeyId!,
            secretAccessKey: this.config!.secretAccessKey!,
          },
        });
      }

      const key = `guides/${guideId}_User_Guide.pdf`;
      const command = new GetObjectCommand({
        Bucket: this.config!.bucket,
        Key: key,
      });

      const response = await this.s3Client.send(command);
      
      if (!response.Body) {
        return null;
      }

      // Convert stream to buffer
      const chunks: Uint8Array[] = [];
      for await (const chunk of response.Body as any) {
        chunks.push(chunk);
      }
      return Buffer.concat(chunks);
    } catch (error: any) {
      // If object doesn't exist, return null (not an error)
      if (error.name === "NoSuchKey" || error.$metadata?.httpStatusCode === 404) {
        return null;
      }
      console.error("Error fetching PDF from S3:", error);
      return null;
    }
  }

  /**
   * Store PDF in S3
   */
  async storePDF(guideId: string, pdfBuffer: Buffer): Promise<boolean> {
    if (!this.isConfigured()) {
      return false;
    }

    try {
      // Lazy load AWS SDK (only if configured)
      let S3Client, PutObjectCommand;
      try {
        const s3Module = await import("@aws-sdk/client-s3");
        S3Client = s3Module.S3Client;
        PutObjectCommand = s3Module.PutObjectCommand;
      } catch (importError) {
        console.warn("AWS SDK not available, S3 features disabled");
        return false;
      }
      
      if (!this.s3Client) {
        this.s3Client = new S3Client({
          region: this.config!.region,
          credentials: {
            accessKeyId: this.config!.accessKeyId!,
            secretAccessKey: this.config!.secretAccessKey!,
          },
        });
      }

      const key = `guides/${guideId}_User_Guide.pdf`;
      const command = new PutObjectCommand({
        Bucket: this.config!.bucket,
        Key: key,
        Body: pdfBuffer,
        ContentType: "application/pdf",
        CacheControl: "public, max-age=86400", // Cache for 24 hours
      });

      await this.s3Client.send(command);
      return true;
    } catch (error) {
      console.error("Error storing PDF in S3:", error);
      return false;
    }
  }
}

export const s3PDFService = new S3PDFService();

