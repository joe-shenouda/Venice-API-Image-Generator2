"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Loader2, MessageSquare, Send, Trash2 } from "lucide-react";
import { fetchTextModels, sendChatCompletion, type ChatMessage, type TextModel } from "@/lib/venice";

interface ChatPanelProps {
  apiKey: string;
  demo?: boolean;
}

const FALLBACK_TEXT_MODELS: TextModel[] = [
  { value: "venice-uncensored-1-2", label: "Venice Uncensored 1.2" },
  { value: "qwen-4-max", label: "Qwen 4 Max" },
];

const ChatPanel: React.FC<ChatPanelProps> = ({ apiKey, demo = false }) => {
  const [models, setModels] = useState<TextModel[]>(FALLBACK_TEXT_MODELS);
  const [modelsLive, setModelsLive] = useState(false);
  const [model, setModel] = useState(FALLBACK_TEXT_MODELS[0].value);
  const [modelFilter, setModelFilter] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    fetchTextModels(apiKey || undefined)
      .then((list) => {
        if (!active || list.length === 0) return;
        setModels(list);
        setModelsLive(true);
        setModel((prev) => (list.some((item) => item.value === prev) ? prev : list[0].value));
      })
      .catch(() => { /* keep built-in fallback text models */ });
    return () => { active = false; };
  }, [apiKey]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  const chatDisabled = demo || !apiKey;
  const filterText = modelFilter.trim().toLowerCase();
  const filteredModels = models.filter((item) => !filterText || item.label.toLowerCase().includes(filterText) || item.value.toLowerCase().includes(filterText));
  const currentModel = models.find((item) => item.value === model);
  const selectableModels = currentModel && !filteredModels.some((item) => item.value === model)
    ? [currentModel, ...filteredModels]
    : filteredModels;

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;
    if (chatDisabled) {
      toast({
        title: "API key required",
        description: "Add a Venice API key to chat with text models.",
        variant: "destructive",
      });
      return;
    }
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    try {
      const reply = await sendChatCompletion(apiKey, model, nextMessages);
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Chat request failed";
      toast({ title: "Chat failed", description: message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void sendMessage();
  };

  return (
    <div className="grid grid-cols-1 gap-6" data-testid="chat-panel">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Chat
              </CardTitle>
              <CardDescription>
                Chat with {modelsLive ? models.length + " " : ""}Venice text models directly from your browser.
              </CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => setMessages([])} disabled={messages.length === 0 || loading}>
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Clear chat
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {demo && (
            <div role="status" className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" data-testid="chat-demo-notice">
              Chat needs a Venice API key. Click Add API Key above to chat with Venice text models.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="chat-model-filter">Find a model</Label>
              <Input
                id="chat-model-filter"
                value={modelFilter}
                onChange={(event) => setModelFilter(event.target.value)}
                placeholder="Filter models by name or id..."
                aria-label="Filter text models"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="chat-model">Model ({selectableModels.length} shown)</Label>
              <select
                id="chat-model"
                value={model}
                onChange={(event) => setModel(event.target.value)}
                disabled={chatDisabled || loading}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {selectableModels.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
              <p className="text-[11px] text-gray-500" data-testid="chat-model-count">
                {modelsLive ? models.length + " text models loaded live from Venice" : models.length + " built-in models (offline fallback)"}
              </p>
            </div>
          </div>

          <div ref={listRef} className="min-h-[320px] max-h-[560px] overflow-y-auto rounded-md border bg-white p-4 space-y-3" data-testid="chat-messages">
            {messages.length === 0 ? (
              <p className="text-sm text-gray-500">
                Ask anything. Messages go straight from this page to api.venice.ai in the Authorization header; nothing is stored on a server.
              </p>
            ) : (
              messages.map((message, index) => (
                <div key={index} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div
                    className={
                      message.role === "user"
                        ? "max-w-[88%] whitespace-pre-wrap rounded-lg bg-slate-900 px-3 py-2 text-sm text-white"
                        : "max-w-[88%] whitespace-pre-wrap rounded-lg border bg-gray-50 px-3 py-2 text-sm text-gray-900"
                    }
                  >
                    {message.content}
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Waiting for the model...
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-2">
            <Label htmlFor="chat-input">Message</Label>
            <Textarea
              id="chat-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder={chatDisabled ? "Add an API key to start chatting" : "Message Venice... (Enter to send, Shift+Enter for a new line)"}
              rows={3}
              disabled={chatDisabled || loading}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-gray-500">Enter sends, Shift+Enter adds a new line. Responses come from {currentModel?.label || model}.</p>
              <Button type="submit" disabled={chatDisabled || loading || !input.trim()} data-testid="chat-send">
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                Send
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ChatPanel;
