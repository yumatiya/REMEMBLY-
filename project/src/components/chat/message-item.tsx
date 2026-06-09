import { useState } from "react";
import { motion } from "framer-motion";
import {
  Copy,
  Check,
  Code2,
  Sparkles,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuthStore } from "@/stores/auth-store";
import type { Message } from "@/types";
import { cn, formatRelativeTime } from "@/lib/utils";

interface MessageItemProps {
  message: Message;
  isStreaming?: boolean;
  delay?: number;
}

const parseMessageContent = (content: string) => {
  const parts: Array<{ type: "text" | "code"; content: string }> = [];
  let remaining = content;

  const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(remaining)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        type: "text",
        content: remaining.slice(lastIndex, match.index),
      });
    }

    parts.push({
      type: "code",
      content: match[2].trim(),
    });

    lastIndex = codeBlockRegex.lastIndex;
  }

  if (lastIndex < remaining.length) {
    parts.push({
      type: "text",
      content: remaining.slice(lastIndex),
    });
  }

  return parts.length > 0 ? parts : [{ type: "text" as const, content }];
};

export default function MessageItem({
  message,
  isStreaming = false,
  delay = 0,
}: MessageItemProps) {
  const { profile } = useAuthStore();
  const [copied, setCopied] = useState(false);
  const [hoveredCodeBlock, setHoveredCodeBlock] = useState<number | null>(null);

  const isUser = message.role === "user";
  const parts = parseMessageContent(message.content);

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const initials = profile?.full_name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase() || "U";

  return (
    <motion.div
      className={cn("flex gap-3 group", isUser && "flex-row-reverse")}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        <Avatar className="h-8 w-8">
          {isUser ? (
            <>
              <AvatarImage src={profile?.avatar_url || ""} />
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                {initials}
              </AvatarFallback>
            </>
          ) : (
            <>
              <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-emerald-600">
                <Sparkles className="h-4 w-4" />
              </AvatarFallback>
            </>
          )}
        </Avatar>
      </div>

      {/* Message Content */}
      <div className={cn("flex flex-col gap-1 max-w-2xl", isUser && "items-end")}>
        {/* Message Bubble */}
        <motion.div
          className={cn(
            "rounded-lg px-4 py-3 break-words",
            isUser
              ? "bg-primary text-primary-foreground rounded-br-none"
              : "bg-card border border-border/50 text-foreground rounded-bl-none"
          )}
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          transition={{ delay: delay + 0.1, duration: 0.2 }}
        >
          <div className="space-y-3 text-sm leading-relaxed">
            {parts.map((part, idx) => {
              if (part.type === "code") {
                return (
                  <motion.div
                    key={idx}
                    className="relative bg-background/50 rounded border border-border/50 overflow-hidden"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: delay + 0.2 }}
                    onMouseEnter={() => setHoveredCodeBlock(idx)}
                    onMouseLeave={() => setHoveredCodeBlock(null)}
                  >
                    <pre className="p-3 overflow-x-auto text-xs font-mono text-muted-foreground">
                      <code>{part.content}</code>
                    </pre>
                    <motion.button
                      onClick={() => handleCopyCode(part.content)}
                      className="absolute top-2 right-2 p-1.5 rounded bg-primary/20 hover:bg-primary/30 transition-colors opacity-0 group-hover:opacity-100"
                      animate={{
                        opacity:
                          hoveredCodeBlock === idx ? 1 : 0,
                      }}
                      transition={{ duration: 0.2 }}
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                    </motion.button>
                  </motion.div>
                );
              }

              return (
                <div key={idx} className="whitespace-pre-wrap">
                  {part.content}
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Memory Indicators */}
        {!isUser && message.memories_used && message.memories_used.length > 0 && (
          <motion.div
            className="flex items-center gap-1.5 px-2 py-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: delay + 0.3 }}
          >
            {message.memories_used.map((_, idx) => (
              <motion.div
                key={idx}
                className="w-2 h-2 bg-emerald-400 rounded-full"
                animate={{ scale: [1, 1.3, 1] }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: idx * 0.2,
                }}
              />
            ))}
            <span className="text-xs text-emerald-400 font-medium">
              Using {message.memories_used.length} memory
              {message.memories_used.length !== 1 ? "ies" : ""}
            </span>
          </motion.div>
        )}

        {/* Timestamp & Actions */}
        <div
          className={cn(
            "flex items-center gap-2 text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity",
            isUser && "flex-row-reverse"
          )}
        >
          <span>{formatRelativeTime(message.created_at)}</span>

          {!isUser && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyMessage}
                  className="h-6 w-6 p-0"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {copied ? "Copied!" : "Copy message"}
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </motion.div>
  );
}
