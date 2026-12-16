"use client";

import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";
import { Loader2, Image as ImageIcon } from "lucide-react";
import ImageModal from "@/components/ImageModal";
import {
  API_URL,
  ASPECT_RATIOS,
  MODELS,
  STYLE_PRESETS,
  buildRequestPayload,
  demoImageDataUrls,
  describeNetworkError,
  describeVeniceError,
  resolveAspect,
} from "@/lib/venice";

interface ImageGeneratorProps {
  apiKey: string;
  demo?: boolean;
}

const ImageGenerator: React.FC<ImageGeneratorProps> = ({ apiKey, demo = false }) => {
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [model, setModel] = useState("hidream");
  const [width, setWidth] = useState(1024);
  const [height, setHeight] = useState(1024);
  const [steps, setSteps] = useState(20);
  const [cfgScale, setCfgScale] = useState(7.5);
  const [seed, setSeed] = useState(0);
  const [variants, setVariants] = useState(1);
  const [format, setFormat] = useState("webp");
  const [stylePreset, setStylePreset] = useState("none");
  const [safeMode, setSafeMode] = useState(true);
  const [hideWatermark, setHideWatermark] = useState(false);
  const [embedExifMetadata, setEmbedExifMetadata] = useState(false);
  const [loraStrength, setLoraStrength] = useState(50);
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const activeAspect = resolveAspect(width, height);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      toast({
        title: "Prompt required",
        description: "Describe the image you want to generate.",
        variant: "destructive",
      });
      return;
    }
    if (!demo && !apiKey) {
      toast({
        title: "API Key Required",
        description: "Please enter your Venice API key first, or try demo mode.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setImages([]);

    try {
      if (demo) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        const urls = demoImageDataUrls({
          prompt: trimmedPrompt,
          width,
          height,
          stylePreset,
          seed,
          variants,
          model,
        });
        setImages(urls);
        toast({
          title: "Demo images ready",
          description: "Rendered locally in your browser - " + urls.length + " placeholder" + (urls.length === 1 ? "" : "s") + ", no credits used.",
        });
        return;
      }

      const requestBody = buildRequestPayload({
        prompt: trimmedPrompt,
        negativePrompt,
        model,
        width,
        height,
        steps,
        cfgScale,
        seed,
        variants,
        format,
        stylePreset,
        safeMode,
        hideWatermark,
        embedExifMetadata,
        loraStrength,
      });

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 180000);
      let response: Response;
      try {
        response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });
      } catch (networkError) {
        throw new Error(describeNetworkError(networkError), { cause: networkError });
      } finally {
        clearTimeout(timeout);
      }

      const rawBody = await response.text();
      if (!response.ok) {
        throw new Error(describeVeniceError(response.status, rawBody));
      }

      let data: { images?: unknown };
      try {
        data = JSON.parse(rawBody);
      } catch {
        throw new Error("Venice returned a response that could not be read. Please try again.");
      }

      const list = Array.isArray(data.images)
        ? data.images.filter((item): item is string => typeof item === "string" && item.length > 0)
        : [];
      if (list.length === 0) {
        throw new Error("Venice returned no images. Try a different prompt or model.");
      }

      setImages(list.map((base64) => "data:image/" + format + ";base64," + base64));
      toast({
        title: "Images ready",
        description: "Generated " + list.length + " image" + (list.length === 1 ? "" : "s") + " with " + model + ".",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to generate image";
      console.error("Error generating image:", error);
      toast({
        title: "Generation failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Image Generator</CardTitle>
          <CardDescription>
            {demo
              ? "Demo mode: images are rendered locally as SVG placeholders"
              : "Generate images using the Venice API"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="prompt">Prompt *</Label>
              <Textarea
                id="prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the image you want to generate..."
                required
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="negative-prompt">Negative Prompt</Label>
              <Textarea
                id="negative-prompt"
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                placeholder="What you don't want in the image..."
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label>Aspect ratio</Label>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Aspect ratio presets">
                {ASPECT_RATIOS.map((aspect) => (
                  <Button
                    key={aspect.id}
                    type="button"
                    size="sm"
                    variant={activeAspect === aspect.id ? "default" : "outline"}
                    aria-pressed={activeAspect === aspect.id}
                    data-aspect={aspect.id}
                    onClick={() => {
                      setWidth(aspect.width);
                      setHeight(aspect.height);
                    }}
                  >
                    {aspect.label} {aspect.id}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-gray-500">
                {width} x {height} px{activeAspect ? "" : " (custom)"}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="model">Model</Label>
                <Select value={model} onValueChange={setModel}>
                  <SelectTrigger id="model">
                    <SelectValue placeholder="Select model" />
                  </SelectTrigger>
                  <SelectContent>
                    {MODELS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="style-preset">Style Preset</Label>
                <Select value={stylePreset} onValueChange={setStylePreset}>
                  <SelectTrigger id="style-preset">
                    <SelectValue placeholder="Select style" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {STYLE_PRESETS.map((preset) => (
                      <SelectItem key={preset} value={preset}>{preset}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="width-slider">Width: {width}px</Label>
                <Slider
                  id="width-slider"
                  min={256}
                  max={1280}
                  step={16}
                  value={[width]}
                  onValueChange={(value) => setWidth(value[0])}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="height-slider">Height: {height}px</Label>
                <Slider
                  id="height-slider"
                  min={256}
                  max={1280}
                  step={16}
                  value={[height]}
                  onValueChange={(value) => setHeight(value[0])}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Steps: {steps}</Label>
                <Slider
                  min={1}
                  max={50}
                  value={[steps]}
                  onValueChange={(value) => setSteps(value[0])}
                />
              </div>

              <div className="space-y-2">
                <Label>CFG Scale: {cfgScale}</Label>
                <Slider
                  min={0.1}
                  max={20}
                  step={0.1}
                  value={[cfgScale]}
                  onValueChange={(value) => setCfgScale(value[0])}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="seed">Seed (0 for random)</Label>
                <Input
                  id="seed"
                  type="number"
                  value={seed}
                  onChange={(e) => setSeed(Number(e.target.value))}
                  min={-999999999}
                  max={999999999}
                />
              </div>

              <div className="space-y-2">
                <Label>Variants: {variants}</Label>
                <Slider
                  min={1}
                  max={4}
                  value={[variants]}
                  onValueChange={(value) => setVariants(value[0])}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="format">Format</Label>
                <Select value={format} onValueChange={setFormat}>
                  <SelectTrigger id="format">
                    <SelectValue placeholder="Select format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="webp">WebP</SelectItem>
                    <SelectItem value="png">PNG</SelectItem>
                    <SelectItem value="jpeg">JPEG</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Lora Strength: {loraStrength}%</Label>
                <Slider
                  min={0}
                  max={100}
                  value={[loraStrength]}
                  onValueChange={(value) => setLoraStrength(value[0])}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="safe-mode"
                  checked={safeMode}
                  onCheckedChange={(checked) => setSafeMode(checked === true)}
                />
                <Label htmlFor="safe-mode">Safe Mode</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="hide-watermark"
                  checked={hideWatermark}
                  onCheckedChange={(checked) => setHideWatermark(checked === true)}
                />
                <Label htmlFor="hide-watermark">Hide Watermark</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="embed-metadata"
                  checked={embedExifMetadata}
                  onCheckedChange={(checked) => setEmbedExifMetadata(checked === true)}
                />
                <Label htmlFor="embed-metadata">Embed Metadata</Label>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading} data-testid="generate-button">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {demo ? "Rendering demo..." : "Generating..."}
                </>
              ) : (
                <>
                  <ImageIcon className="mr-2 h-4 w-4" />
                  {demo ? "Generate Demo Image" : "Generate Image"}
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Generated Images</CardTitle>
          <CardDescription>
            {demo ? "Demo artwork will appear here; open it to download" : "Your generated images will appear here"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {images.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" data-testid="results-grid">
              {images.map((src, index) => (
                <div key={index} className="border rounded-lg overflow-hidden relative group">
                  <img
                    src={src}
                    alt={"Generated image " + (index + 1)}
                    className="w-full h-auto object-contain"
                  />
                  <ImageModal
                    src={src}
                    alt={"Generated image " + (index + 1)}
                    format={demo ? "svg" : format}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed rounded-lg">
              <ImageIcon className="h-12 w-12 text-gray-400 mb-2" />
              <p className="text-gray-500">Generated images will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ImageGenerator;
