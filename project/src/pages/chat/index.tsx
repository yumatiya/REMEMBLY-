import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import ConversationSidebar from "@/components/chat/conversation-sidebar";
import MessageItem from "@/components/chat/message-item";
import ChatInput from "@/components/chat/chat-input";
import TypingIndicator from "@/components/chat/typing-indicator";
import { useAuthStore } from "@/stores/auth-store";
import { useChatStore } from "@/stores/chat-store";
import { formatRelativeTime } from "@/lib/utils";

const WELCOME_SUGGESTIONS = [
  { title: "Summarize my week", description: "Create a summary of important events" },
  { title: "What do I prefer?", description: "Share my preferences and interests" },
  { title: "My goals", description: "Discuss my current goals" },
  { title: "Remember this", description: "Save important information" },
];

export default function ChatPage() {
  const { user } = useAuthStore();
  const {
    currentConversationId,
    messages,
    isStreaming,
    streamingContent,
    conversations,
    createConversation,
    fetchConversations,
    fetchMessages,
  } = useChatStore();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isInitialized = useRef(false);

  useEffect(() => {
    if (!user || isInitialized.current) return;
    isInitialized.current = true;
    fetchConversations(user.id);
  }, [user, fetchConversations]);

  useEffect(() => {
    if (!currentConversationId) return;
    fetchMessages(currentConversationId);
  }, [currentConversationId, fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming, streamingContent]);

  const handleStartConversation = async () => {
    if (!user) return;
    const conversation = await createConversation(user.id);
    if (conversation) {
      fetchMessages(conversation.id);
    }
  };

  const currentConversation = conversations.find(
    (c) => c.id === currentConversationId
  );

  const isEmpty = messages.length === 0 && !isStreaming && !streamingContent;

  return (
    <div className="flex h-full">
      {/* Conversation Sidebar */}
      <div className="w-[300px] border-r border-border flex-shrink-0 hidden md:flex flex-col">
        <ConversationSidebar />
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col h-full min-w-0">
        {/* Header */}
        {currentConversation && (
          <motion.div
            className="border-b border-border px-4 py-3 flex items-center justify-between shrink-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="min-w-0">
              <h1 className="text-base font-semibold text-foreground truncate">
                {currentConversation.title}
              </h1>
              <p className="text-xs text-muted-foreground">
                Created {formatRelativeTime(currentConversation.created_at)}
              </p>
            </div>
            {currentConversation.memory_enabled && (
              <motion.div
                className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 rounded-full shrink-0"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <motion.div
                  className="w-2 h-2 bg-emerald-400 rounded-full"
                  animate={{ scale: [1, 1.3, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <span className="text-xs font-medium text-emerald-400">Memory On</span>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Messages */}
        <ScrollArea className="flex-1">
          <div className="p-4 sm:p-6 space-y-4">
            {isEmpty ? (
              <motion.div
                className="flex flex-col items-center justify-center py-16"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <motion.div
                  className="mb-6"
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <div className="w-16 h-16 bg-gradient-to-br from-emerald-500/20 to-emerald-600/20 rounded-full flex items-center justify-center border border-emerald-500/30">
                    <Sparkles className="h-8 w-8 text-emerald-400" />
                  </div>
                </motion.div>

                <h2 className="text-2xl font-semibold text-foreground mb-2 text-center">
                  Start a conversation
                </h2>
                <p className="text-muted-foreground text-center mb-8 max-w-sm">
                  Begin chatting with Remembly. Your memories will help me understand you better over time.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
                  {WELCOME_SUGGESTIONS.map((suggestion, idx) => (
                    <motion.button
                      key={idx}
                      onClick={() => {}}
                      className="p-4 text-left rounded-lg border border-border hover:border-primary/50 hover:bg-primary/5 transition-all duration-200 group"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      whileHover={{ scale: 1.02 }}
                    >
                      <div className="font-medium text-sm group-hover:text-primary transition-colors">
                        {suggestion.title}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {suggestion.description}
                      </div>
                    </motion.button>
                  ))}
                </div>

                <Button onClick={handleStartConversation} className="mt-8 gap-2" size="lg">
                  <Plus className="h-4 w-4" />
                  New Conversation
                </Button>
              </motion.div>
            ) : (
              <>
                {messages.map((message, idx) => (
                  <MessageItem key={message.id} message={message} delay={idx * 0.05} />
                ))}

                {isStreaming && !streamingContent && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    <TypingIndicator />
                  </motion.div>
                )}

                {streamingContent && (
                  <MessageItem
                    message={{
                      id: "streaming",
                      conversation_id: currentConversationId || "",
                      role: "assistant",
                      content: streamingContent,
                      tokens_used: null,
                      memories_used: [],
                      metadata: {},
                      created_at: new Date().toISOString(),
                    }}
                    isStreaming
                    delay={0}
                  />
                )}

                <div ref={messagesEndRef} />
              </>
            )}
          </div>
        </ScrollArea>

        {/* Input */}
        <Separator />
        <div className="p-4 sm:p-6 bg-gradient-to-t from-background to-transparent shrink-0">
          {currentConversationId ? (
            <ChatInput conversationId={currentConversationId} />
          ) : (
            <motion.button
              onClick={handleStartConversation}
              className="w-full py-3 px-4 rounded-lg border-2 border-dashed border-border hover:border-primary/50 text-muted-foreground hover:text-primary transition-all duration-200 flex items-center justify-center gap-2"
              whileHover={{ scale: 1.01 }}
            >
              <Plus className="h-4 w-4" />
              Start a new conversation
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
}
