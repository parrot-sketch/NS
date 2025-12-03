/**
 * AI Image Generation Service
 * Service for generating product images using AI
 * Separation of concerns: Pure API calls
 */

import { apiClient } from "@/lib/api/client";

export interface GenerateImageRequest {
  prompt: string;
  style?: "product" | "lifestyle" | "minimal" | "professional";
  count?: number; // Number of variations to generate (1-4)
}

export interface GeneratedImage {
  url: string;
  prompt: string;
  style: string;
}

export interface GenerateImageResponse {
  images: GeneratedImage[];
  prompt: string;
}

/**
 * AI Image Generation Service
 * Generates product images based on item name/description
 */
export const aiImageService = {
  /**
   * Generate product images using AI
   * @param itemName - The name of the item to generate images for
   * @param description - Optional description for better results
   * @param style - Image style preference
   * @param count - Number of variations (1-4)
   */
  async generateImages(
    itemName: string,
    description?: string,
    style: GenerateImageRequest["style"] = "product",
    count: number = 4
  ): Promise<GenerateImageResponse> {
    // Build a professional product photography prompt
    const prompt = this.buildPrompt(itemName, description, style);
    
    const response = await apiClient.post<GenerateImageResponse>("/ai/generate-images", {
      prompt,
      style,
      count: Math.min(Math.max(count, 1), 4), // Clamp between 1-4
    });
    
    // Return response directly (backend returns GenerateImageResponse directly)
    return response;
  },

  /**
   * Build a professional prompt for product image generation
   */
  buildPrompt(
    itemName: string,
    description?: string,
    style: GenerateImageRequest["style"] = "product"
  ): string {
    const basePrompt = `Professional product photography of ${itemName}`;
    
    const stylePrompts = {
      product: "on white background, studio lighting, clean and minimal, high quality, commercial product photo",
      lifestyle: "in natural setting, lifestyle photography, contextual environment, warm lighting",
      minimal: "minimalist design, simple composition, clean background, modern aesthetic",
      professional: "professional medical/industrial product photo, clear details, accurate representation, technical photography"
    };

    const stylePrompt = stylePrompts[style] || stylePrompts.product;
    const descPrompt = description ? `, ${description}` : "";

    return `${basePrompt}${descPrompt}, ${stylePrompt}, 4k resolution, sharp focus, professional quality`;
  },

  /**
   * Convert image URL to File object for upload
   */
  async urlToFile(url: string, filename: string): Promise<File> {
    const response = await fetch(url);
    const blob = await response.blob();
    return new File([blob], filename, { type: blob.type || "image/png" });
  },
};

