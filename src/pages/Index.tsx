"use client";

import React, { useState } from 'react';
import ApiKeyInput from "@/components/ApiKeyInput";
import ImageGenerator from "@/components/ImageGenerator";
import ChatPanel from "@/components/ChatPanel";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

const STORAGE_KEY = "veniceApiKey";

const readStoredKey = (): string => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
};

const Index = () => {
  const [apiKey, setApiKey] = useState<string>(() => readStoredKey());
  const [mode, setMode] = useState<"image" | "chat">("image");
  const [demo, setDemo] = useState(false);
  const [remembered, setRemembered] = useState<boolean>(() => readStoredKey() !== "");

  const handleApiKeyChange = (newApiKey: string, remember: boolean) => {
    setApiKey(newApiKey);
    setDemo(false);
    setRemembered(remember);
    try {
      if (remember) {
        window.localStorage.setItem(STORAGE_KEY, newApiKey);
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Storage can be unavailable in private browsing; the key still works for this tab.
    }
    toast({
      title: "API Key Saved",
      description: remember
        ? "Your key is kept in this browser's local storage until you click Change API Key."
        : "Your key is held in memory for this tab only.",
    });
  };

  const handleClearKey = () => {
    setApiKey("");
    setDemo(false);
    setRemembered(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const handleDemoStart = () => {
    setDemo(true);
    toast({
      title: "Demo mode",
      description: "Images are rendered locally in your browser - no API key or credits needed.",
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Venice.AI API Image Generator</h1>
          <p className="text-gray-600">Generate images, compare models and chat with the Venice API</p>
        </div>

        {!apiKey && !demo ? (
          <div className="max-w-md mx-auto">
            <ApiKeyInput
              onApiKeyChange={handleApiKeyChange}
              onDemoStart={handleDemoStart}
              initialApiKey={apiKey}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4">
                <div>
                  <CardTitle>Venice.AI API Image Generator</CardTitle>
                  <CardDescription>
                    {demo
                      ? "Demo mode - explore the interface and generate placeholder artwork without a key"
                      : remembered
                        ? "Using the API key saved on this device"
                        : "Using your API key for this tab only"}
                  </CardDescription>
                  <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Mode">
                    <Button type="button" size="sm" variant={mode === "image" ? "default" : "outline"} aria-pressed={mode === "image"} onClick={() => setMode("image")} data-testid="tab-image">
                      Image Generator
                    </Button>
                    <Button type="button" size="sm" variant={mode === "chat" ? "default" : "outline"} aria-pressed={mode === "chat"} onClick={() => setMode("chat")} data-testid="tab-chat">
                      Chat
                    </Button>
                  </div>
                </div>
                <Button variant="outline" onClick={handleClearKey}>
                  {demo ? "Add API Key" : "Change API Key"}
                </Button>
              </CardHeader>
              <CardContent>
                {demo && mode === "image" && (
                  <div
                    role="status"
                    data-testid="demo-banner"
                    className="mb-6 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900"
                  >
                    Demo mode is on. Prompts are rendered locally as SVG artwork and never sent to Venice. Click "Add API Key" to generate real images.
                  </div>
                )}
                <div className={mode === "image" ? "" : "hidden"}>
                  <ImageGenerator apiKey={apiKey} demo={demo} />
                </div>
                <div className={mode === "chat" ? "" : "hidden"}>
                  <ChatPanel apiKey={apiKey} demo={demo} />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="mt-12">
          <Card>
            <CardHeader>
              <CardTitle>Venice API Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Rate Limits</h3>
                <p className="text-sm text-gray-600">
                  API rate limits depend on your subscription plan. Check your dashboard for specific limits.
                </p>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Error Codes</h3>
                <ul className="text-sm text-gray-600 list-disc pl-5 space-y-1">
                  <li>400 - Bad Request: Invalid parameters</li>
                  <li>401 - Unauthorized: Invalid API key</li>
                  <li>402 - Payment Required: Account billing issue</li>
                  <li>415 - Unsupported Media Type: Invalid content type</li>
                  <li>429 - Too Many Requests: Rate limit exceeded</li>
                  <li>500 - Internal Server Error: Server issue</li>
                  <li>503 - Service Unavailable: API temporarily unavailable</li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-2">API Features</h3>
                <ul className="text-sm text-gray-600 list-disc pl-5 space-y-1">
                  <li>Image Generation: Create images from text prompts</li>
                  <li>Chat Completions: Chat with all Venice text models through the OpenAI-compatible API</li>
                  <li>Upscale and Enhance: Improve image quality</li>
                  <li>Edit (Inpaint): Modify specific parts of images</li>
                  <li>Image Styles: Apply artistic styles to images</li>
                  <li>OpenAI Compatible API: Use with existing integrations</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        <footer className="mt-10 text-center text-sm text-gray-500">
          Created by{" "}
          <a
            className="underline hover:text-gray-700"
            href="https://www.shenouda.nl"
            target="_blank"
            rel="noopener noreferrer"
          >
            Joe Shenouda
          </a>{" "}
          - <a className="underline hover:text-gray-700" href="https://joe-shenouda.github.io/" target="_blank" rel="noopener noreferrer">portfolio</a>
        </footer>
      </div>
    </div>
  );
};

export default Index;
