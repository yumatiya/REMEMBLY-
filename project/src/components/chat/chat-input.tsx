import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Send,
  Paperclip,
  Mic,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { useChatStore } from "@/stores/chat-store";
import { useAuthStore } from "@/stores/auth-store";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  conversationId: string;
}

export default function ChatInput({ conversationId }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [input, setInput] = useState("");
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const { session } = useAuthStore();
  const {
    addMessage,
    setIsStreaming,
    setStreamingContent,
    updateLastMessage,
  } = useChatStore();

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + "px";
  }, [input]);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading || !session?.access_token) return;

    const messageContent = input.trim();
    setInput("");
    setIsLoading(true);

    // Add user message
    const userMessage = {
      id: Date.now().toString(),
      conversation_id: conversationId,
      role: "user" as const,
      content: messageContent,
      tokens_used: null,
      memories_used: [],
      metadata: {},
      created_at: new Date().toISOString(),
    };

    addMessage(userMessage);

    try {
      // Add empty assistant message for streaming
      const assistantMessage = {
        id: (Date.now() + 1).toString(),
        conversation_id: conversationId,
        role: "assistant" as const,
        content: "",
        tokens_used: null,
        memories_used: [],
        metadata: {},
        created_at: new Date().toISOString(),
      };

      addMessage(assistantMessage);
      setIsStreaming(true);

      // Simulate streaming response
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: messageContent,
            conversationId,
            memories: memoryEnabled,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      // Handle streaming response
      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let fullContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        fullContent += chunk;

        setStreamingContent(fullContent);
        updateLastMessage(fullContent);
      }

      setIsStreaming(false);
    } catch (error) {
      console.error("Error sending message:", error);
      setIsStreaming(false);
      setStreamingContent("");
    } finally {
      setIsLoading(false);
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <motion.div
      className="space-y-3"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Memory Toggle */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <motion.div
            className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center"
            animate={{ scale: memoryEnabled ? 1.1 : 1 }}
          >
            <Sparkles className="h-3 w-3 text-emerald-400" />
          </motion.div>
          <span className="text-xs font-medium text-muted-foreground">
            Memory
          </span>
        </div>
        <Switch
          checked={memoryEnabled}
          onCheckedChange={setMemoryEnabled}
          className="scale-75 origin-right"
        />
      </div>

      {/* Input Area */}
      <div className="flex gap-3 items-end bg-card/50 border border-border rounded-xl p-3 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 transition-all duration-200">
        {/* Attachment & Voice Buttons */}
        <div className="flex gap-1 flex-shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
              >
                <Paperclip className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Attach file</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
              >
                <Mic className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Voice input</TooltipContent>
          </Tooltip>
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Tell Remembly anything... (Shift+Enter for new line)"
          className="flex-1 bg-transparent border-none outline-none resize-none text-sm placeholder-muted-foreground"
          rows={1}
          disabled={isLoading}
        />

        {/* Send Button */}
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Button
            onClick={handleSendMessage}
            disabled={!input.trim() || isLoading}
            className="flex-shrink-0 h-8 w-8 p-0"
            size="icon"
          >
            <motion.div
              animate={isLoading ? { rotate: 360 } : {}}
              transition={{
                duration: 1,
                repeat: isLoading ? Infinity : 0,
              }}
            >
              <Send className="h-4 w-4" />
            </motion.div>
          </Button>
        </motion.div>
      </div>

      {/* Helper Text */}
      <div className="text-xs text-muted-foreground text-center">
        Press Enter to send • Shift+Enter for new line
      </div>
    </motion.div>
  );
}
