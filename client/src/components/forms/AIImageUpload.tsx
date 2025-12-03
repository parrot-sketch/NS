/**
 * AI-Enhanced ImageUpload Component
 * Generates images using AI first, with manual upload as fallback
 * Separation of concerns: Pure UI component with AI integration
 */

"use client";

import React, { useState, useRef } from "react";
import { Sparkles, Upload, X, Loader2, RefreshCw, Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { aiImageService } from "@/services/aiImageService";
import Button from "@/components/ui/Button";
import type { GeneratedImage } from "@/services/aiImageService";

export interface AIImageUploadProps {
  value?: File[];
  onChange?: (files: File[]) => void;
  itemName?: string;
  itemDescription?: string;
  maxFiles?: number;
  maxSizeMB?: number;
  disabled?: boolean;
  className?: string;
}

/**
 * AI-Enhanced ImageUpload component
 * Primary: AI generation, Fallback: Manual upload
 */
export default function AIImageUpload({
  value = [],
  onChange,
  itemName = "",
  itemDescription = "",
  maxFiles = 15,
  maxSizeMB = 5,
  disabled = false,
  className,
}: AIImageUploadProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [selectedGenerated, setSelectedGenerated] = useState<Set<number>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [showManualUpload, setShowManualUpload] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canGenerate = itemName.trim().length > 0 && !disabled;

  const handleGenerate = async () => {
    if (!canGenerate || isGenerating) return;

    setIsGenerating(true);
    setGeneratedImages([]);
    setSelectedGenerated(new Set());
    setErrorMessage(null);

    try {
      const response = await aiImageService.generateImages(
        itemName,
        itemDescription,
        "product",
        4 // Generate 4 variations
      );

      if (response?.images) {
        setGeneratedImages(response.images);
        setErrorMessage(null); // Clear any previous errors
      }
    } catch (error: any) {
      console.error("Failed to generate images:", error);
      
      // Show user-friendly error message
      let message = "Failed to generate images. Please try again or upload manually.";
      
      if (error?.response?.status === 400) {
        // Handle validation errors
        const validationErrors = error?.response?.data?.message;
        if (Array.isArray(validationErrors)) {
          message = validationErrors.join(", ");
        } else if (typeof validationErrors === 'string') {
          message = validationErrors;
        } else if (error?.response?.data?.message) {
          message = error.response.data.message;
        }
      } else if (error?.message) {
        message = error.message;
      } else if (error?.response?.data?.message) {
        message = error.response.data.message;
      }
      
      setErrorMessage(message);
      
      // Fallback to manual upload on error
      setTimeout(() => {
        setShowManualUpload(true);
      }, 2000);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectGenerated = async (index: number) => {
    const image = generatedImages[index];
    if (!image) return;

    try {
      // Convert URL to File
      const file = await aiImageService.urlToFile(
        image.url,
        `ai-generated-${itemName.replace(/\s+/g, "-").toLowerCase()}-${index + 1}.png`
      );

      const newSelected = new Set(selectedGenerated);
      if (newSelected.has(index)) {
        // Deselect - remove from files
        newSelected.delete(index);
        const currentFiles = [...value];
        const fileIndex = currentFiles.findIndex((f) => f.name.includes(`-${index + 1}.png`));
        if (fileIndex >= 0) {
          currentFiles.splice(fileIndex, 1);
          onChange?.(currentFiles);
        }
      } else {
        // Select - add to files
        if (value.length < maxFiles) {
          newSelected.add(index);
          onChange?.([...value, file]);
        }
      }
      setSelectedGenerated(newSelected);
    } catch (error) {
      console.error("Failed to add generated image:", error);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const validateFile = (file: File): string | null => {
    if (!file.type.startsWith("image/")) {
      return "File must be an image";
    }
    const sizeMB = file.size / (1024 * 1024);
    if (sizeMB > maxSizeMB) {
      return `File size must be less than ${maxSizeMB}MB`;
    }
    return null;
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (disabled) return;

    const files = Array.from(e.dataTransfer.files);
    const imageFiles = files.filter((f) => f.type.startsWith("image/"));

    if (value.length + imageFiles.length > maxFiles) {
      alert(`You can only upload up to ${maxFiles} images`);
      return;
    }

    const validFiles: File[] = [];
    for (const file of imageFiles) {
      const error = validateFile(file);
      if (error) {
        alert(`${file.name}: ${error}`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length > 0) {
      onChange?.([...value, ...validFiles]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (value.length + files.length > maxFiles) {
      alert(`You can only upload up to ${maxFiles} images`);
      return;
    }

    const validFiles: File[] = [];
    for (const file of files) {
      const error = validateFile(file);
      if (error) {
        alert(`${file.name}: ${error}`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length > 0) {
      onChange?.([...value, ...validFiles]);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeFile = (index: number) => {
    const newFiles = value.filter((_, i) => i !== index);
    onChange?.(newFiles);
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* AI Generation Section - Primary */}
      {!showManualUpload && (
        <div className="space-y-4">
          {generatedImages.length === 0 && !isGenerating && (
            <div className="rounded-lg border border-border bg-muted/30 p-6 text-center">
              <div className="flex flex-col items-center gap-4">
                <div className="rounded-full bg-primary/10 p-4">
                  <Sparkles className="h-8 w-8 text-primary" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">Generate Images with AI</h3>
                  <p className="text-sm text-muted-foreground max-w-md">
                    {canGenerate
                      ? "Create professional product images automatically based on your item name"
                      : "Enter an item name above to generate images"}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleGenerate}
                  disabled={!canGenerate || isGenerating}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generate Images
                    </>
                  )}
                </Button>
                <button
                  type="button"
                  onClick={() => setShowManualUpload(true)}
                  className="text-sm text-muted-foreground hover:text-foreground underline"
                >
                  Or upload manually instead
                </button>
                {errorMessage && (
                  <div className="mt-4 rounded-lg border border-error/40 bg-error/10 p-3 text-sm text-error">
                    <p>{errorMessage}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Generated Images Grid */}
          {generatedImages.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <p className="text-sm font-medium">AI Generated Images</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleGenerate}
                    disabled={isGenerating}
                  >
                    <RefreshCw className={cn("mr-2 h-3.5 w-3.5", isGenerating && "animate-spin")} />
                    Regenerate
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowManualUpload(true)}
                  >
                    <Upload className="mr-2 h-3.5 w-3.5" />
                    Upload Instead
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {generatedImages.map((image, index) => {
                  const isSelected = selectedGenerated.has(index);
                  return (
                    <div
                      key={index}
                      className={cn(
                        "group relative aspect-square overflow-hidden rounded-lg border-2 transition-all cursor-pointer",
                        isSelected
                          ? "border-primary ring-2 ring-primary/20"
                          : "border-border hover:border-primary/50"
                      )}
                      onClick={() => handleSelectGenerated(index)}
                    >
                      <img
                        src={image.url}
                        alt={`AI Generated ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <div
                        className={cn(
                          "absolute inset-0 transition-colors",
                          isSelected ? "bg-primary/20" : "bg-black/0 group-hover:bg-black/20"
                        )}
                      />
                      {isSelected && (
                        <div className="absolute top-2 right-2 rounded-full bg-primary text-white p-1">
                          <ImageIcon className="h-3 w-3" />
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 bg-linear-to-t from-black/70 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <p className="text-xs text-white text-center">
                          {isSelected ? "Selected" : "Click to select"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {isGenerating && (
            <div className="rounded-lg border border-border bg-muted/30 p-8 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary mb-4" />
              <p className="text-sm text-muted-foreground">Generating professional product images...</p>
            </div>
          )}
        </div>
      )}

      {/* Manual Upload Section - Fallback */}
      {showManualUpload && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Manual Upload</p>
            <button
              type="button"
              onClick={() => setShowManualUpload(false)}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              ← Back to AI Generation
            </button>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-all duration-200",
              isDragging
                ? "border-primary bg-primary/5"
                : "border-border bg-muted/20 hover:border-primary/50",
              disabled && "opacity-50 cursor-not-allowed"
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              disabled={disabled}
              className="hidden"
            />

            <div className="flex flex-col items-center gap-3">
              <div className="rounded-full bg-muted p-4">
                <Upload className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="text-center space-y-1">
                <p className="text-sm font-medium">
                  {isDragging ? "Drop images here" : "Drag & drop images here"}
                </p>
                <p className="text-xs text-muted-foreground">
                  or{" "}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={disabled}
                    className="text-primary hover:underline font-medium"
                  >
                    browse files
                  </button>
                </p>
              </div>
              <p className="text-xs text-muted-foreground text-center max-w-sm">
                Upload up to {maxFiles} images • Max {maxSizeMB}MB each
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Selected Images Preview */}
      {value.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">
              Selected Images ({value.length}/{maxFiles})
            </p>
            {value.length > 0 && (
              <button
                type="button"
                onClick={() => onChange?.([])}
                disabled={disabled}
                className="text-xs text-error hover:text-error/80 font-medium"
              >
                Remove all
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {value.map((file, index) => (
              <div
                key={index}
                className="group relative aspect-square overflow-hidden rounded-lg border-2 border-border bg-muted hover:border-primary/50 transition-colors"
              >
                <img
                  src={URL.createObjectURL(file)}
                  alt={`Preview ${index + 1}`}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors" />
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  disabled={disabled}
                  className="absolute right-2 top-2 p-1.5 rounded-full bg-error text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-error/80 shadow-lg"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <div className="absolute bottom-0 left-0 right-0 bg-linear-to-t from-black/70 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <p className="text-xs text-white truncate font-medium">{file.name}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

