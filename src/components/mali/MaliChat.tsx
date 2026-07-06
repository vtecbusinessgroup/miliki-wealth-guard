import React, { useState, useRef, useEffect } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar } from "@/components/ui/avatar";
import { Bot, Send, User, Sparkles, TrendingUp, Shield, BookOpen, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const SUGGESTIONS = [
  {
    icon: TrendingUp,
    text: "Analyze my portfolio risk",
    prompt: "Can you analyze my current investment portfolio and suggest ways to optimize my risk-to-reward ratio based on current market conditions?"
  },
  {
    icon: Shield,
    text: "Review emergency fund",
    prompt: "What is the ideal emergency fund size for my current income level, and where should I store it to maximize yield while maintaining liquidity?"
  },
  {
    icon: BookOpen,
    text: "Explain tax harvesting",
    prompt: "Can you explain tax-loss harvesting in simple terms and how I can apply it to my current investment strategy?"
  }
];

export const MaliChat = () => {
  const [messages, setMessages] = useState<Message[]>([{
    id: '1',
    role: 'assistant',
    content: "Greetings. I am Mali, your Miliki AI financial co-pilot. I am equipped to analyze markets, review your portfolio, and provide strategic wealth management insights. How may I assist you today?",
    timestamp: new Date()
  }]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    }]);
    setIsLoading(true);

    try {
      // Fetch the key directly from Cloudflare's injected build variables
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      
      if (!apiKey) {
          throw new Error("Miliki AI Infrastructure Error: Gemini API key is missing.");
      }

      // Direct connection to Google Gemini API
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: {
              'Content-Type': 'application/json',
          },
          body: JSON.stringify({
              contents: [{
                  parts: [{ text: userMessage }] 
              }]
          })
      });

      const data = await response.json();
      
      if (!response.ok) {
          throw new Error(data.error?.message || "Failed to communicate with AI core.");
      }

      // Extract the response text
      const botResponse = data.candidates[0].content.parts[0].text;

      // Update the chat UI
      setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: botResponse,
          timestamp: new Date()
      }]);

    } catch (error: any) {
      console.error('[Miliki AI Error]:', error);
      toast({
        title: "Connection Failed",
        description: error.message || "Miliki AI is temporarily offline. Please check system configurations.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestionClick = (prompt: string) => {
    setInput(prompt);
  };

  return (
    <Card className="flex flex-col h-[600px] max-h-[80vh] border-miliki-gold/20 bg-black/40 backdrop-blur-md relative overflow-hidden">
      {/* Background ambient effect */}
      <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-miliki-gold/5 to-transparent pointer-events-none" />
      
      <div className="p-4 border-b border-miliki-gold/10 flex items-center gap-3 relative z-10 bg-black/60">
        <div className="relative">
          <Avatar className="w-10 h-10 border border-miliki-gold/30 bg-black/50">
            <Bot className="w-6 h-6 text-miliki-gold absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </Avatar>
          <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-black" />
        </div>
        <div>
          <h3 className="font-semibold text-miliki-gold flex items-center gap-2">
            Mali AI <span className="text-xs bg-miliki-gold/10 text-miliki-gold px-2 py-0.5 rounded-full border border-miliki-gold/20">v2.5</span>
          </h3>
          <p className="text-xs text-white/60">Institutional Wealth Strategy Co-pilot</p>
        </div>
      </div>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-6 max-w-3xl mx-auto">
          {messages.length === 1 && (
            <div className="mb-8 grid gap-2">
              <p className="text-xs text-white/40 font-medium uppercase tracking-wider mb-2 pl-1">Suggested Inquiries</p>
              {SUGGESTIONS.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(suggestion.prompt)}
                  className="flex items-center gap-3 p-3 rounded-lg border border-miliki-gold/10 bg-black/40 text-left hover:bg-miliki-gold/5 hover:border-miliki-gold/30 transition-all group"
                >
                  <div className="p-2 rounded-md bg-miliki-gold/10 text-miliki-gold group-hover:scale-110 transition-transform">
                    <suggestion.icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-white/80 group-hover:text-miliki-gold transition-colors">
                      {suggestion.text}
                    </p>
                  </div>
                  <Sparkles className="w-4 h-4 text-miliki-gold/0 group-hover:text-miliki-gold/50 transition-colors" />
                </button>
              ))}
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {message.role === 'assistant' && (
                <Avatar className="w-8 h-8 mt-1 border border-miliki-gold/20 bg-black/50 shrink-0">
                  <Bot className="w-5 h-5 text-miliki-gold absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
                </Avatar>
              )}
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 ${
                  message.role === 'user'
                    ? 'bg-miliki-gold text-black rounded-tr-sm'
                    : 'bg-black/60 border border-miliki-gold/10 text-white/90 rounded-tl-sm shadow-xl shadow-black/20'
                }`}
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                <span className={`text-[10px] mt-2 block ${
                  message.role === 'user' ? 'text-black/60' : 'text-white/40'
                }`}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-3 justify-start">
              <Avatar className="w-8 h-8 border border-miliki-gold/20 bg-black/50 shrink-0">
                <Bot className="w-5 h-5 text-miliki-gold absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
              </Avatar>
              <div className="bg-black/60 border border-miliki-gold/10 rounded-2xl rounded-tl-sm p-4 flex gap-1 items-center">
                <div className="w-2 h-2 bg-miliki-gold/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-miliki-gold/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-miliki-gold/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 bg-black/80 border-t border-miliki-gold/10 relative z-10">
        <div className="max-w-3xl mx-auto flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Ask Mali about your financial strategy..."
            className="flex-1 bg-white/5 border-miliki-gold/20 text-white placeholder:text-white/30 focus-visible:ring-miliki-gold/50 rounded-xl"
            disabled={isLoading}
          />
          <Button 
            onClick={handleSend} 
            disabled={isLoading || !input.trim()}
            className="bg-miliki-gold hover:bg-miliki-gold/90 text-black rounded-xl px-6"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex items-center justify-center gap-2 mt-3 text-[10px] text-white/30">
          <Shield className="w-3 h-3" />
          <p>Mali AI provides strategic insights, not financial advice. Verify all recommendations.</p>
        </div>
      </div>
    </Card>
  );
};
