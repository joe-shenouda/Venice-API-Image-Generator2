import React, { useState } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles } from "lucide-react";

interface ApiKeyInputProps {
  onApiKeyChange: (apiKey: string, remember: boolean) => void;
  onDemoStart: () => void;
  initialApiKey: string;
}

const ApiKeyInput: React.FC<ApiKeyInputProps> = ({ onApiKeyChange, onDemoStart, initialApiKey }) => {
  const [apiKey, setApiKey] = useState(initialApiKey);
  const [remember, setRemember] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = apiKey.trim();
    if (!trimmed) return;
    onApiKeyChange(trimmed, remember);
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>API Key Required</CardTitle>
        <CardDescription>Enter your Venice API key to generate images, or try demo mode without a key</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="api-key">Venice API Key</Label>
            <Input
              id="api-key"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your API key here"
              required
            />
            <p className="text-xs text-gray-500">
              Get or manage keys at{" "}
              <a
                className="underline hover:text-gray-700"
                href="https://venice.ai/settings/api"
                target="_blank"
                rel="noopener noreferrer"
              >
                venice.ai/settings/api
              </a>
              . The key is only sent to api.venice.ai.
            </p>
          </div>
          <div className="flex items-start space-x-2">
            <Checkbox
              id="remember-key"
              checked={remember}
              onCheckedChange={(checked) => setRemember(checked === true)}
            />
            <div className="space-y-1">
              <Label htmlFor="remember-key" className="cursor-pointer">Remember this key on this device</Label>
              <p className="text-xs text-gray-500">
                Stores the key in this browser's local storage. Leave unticked to keep it in memory for this tab only.
              </p>
            </div>
          </div>
          <Button type="submit" className="w-full">
            Save API Key
          </Button>
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-gray-500">or</span>
            </div>
          </div>
          <Button type="button" variant="outline" className="w-full" onClick={onDemoStart} data-testid="demo-mode-button">
            <Sparkles className="mr-2 h-4 w-4" />
            Try demo mode (no key needed)
          </Button>
          <p className="text-xs text-center text-gray-500">
            Demo mode renders placeholder artwork locally in your browser. No request is sent to Venice.
          </p>
        </form>
      </CardContent>
    </Card>
  );
};

export default ApiKeyInput;
