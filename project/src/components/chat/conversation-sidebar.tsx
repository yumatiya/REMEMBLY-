import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Search,
  Pin,
  Trash2,
  Archive,
  MoreVertical,
  Bookmark,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useChatStore } from "@/stores/chat-store";
import { useAuthStore } from "@/stores/auth-store";
import { cn, truncate, formatRelativeTime } from "@/lib/utils";

export default function ConversationSidebar() {
  const { user } = useAuthStore();
  const {
    conversations,
    currentConversationId,
    setCurrentConversationId,
    createConversation,
    deleteConversation,
  } = useChatStore();

  const [searchQuery, setSearchQuery] = useState("");

  const pinnedConversations = useMemo(
    () =>
      conversations
        .filter((c) => c.is_pinned && !c.is_archived)
        .slice(0, 5),
    [conversations]
  );

  const recentConversations = useMemo(
    () =>
      conversations
        .filter((c) => !c.is_pinned && !c.is_archived)
        .filter((c) =>
          c.title?.toLowerCase().includes(searchQuery.toLowerCase())
        ),
    [conversations, searchQuery]
  );

  const handleNewConversation = async () => {
    if (!user) return;
    await createConversation(user.id);
  };

  const handleDeleteConversation = async (
    e: React.MouseEvent,
    id: string
  ) => {
    e.stopPropagation();
    if (confirm("Delete this conversation?")) {
      await deleteConversation(id);
    }
  };

  const ConversationItem = ({
    id,
    title,
    updatedAt,
    isPinned,
    isActive,
    delay,
  }: {
    id: string;
    title: string | null;
    updatedAt: string;
    isPinned: boolean;
    isActive: boolean;
    delay: number;
  }) => (
    <motion.button
      onClick={() => setCurrentConversationId(id)}
      className={cn(
        "w-full text-left px-3 py-2 rounded-lg transition-all duration-200 group",
        "hover:bg-accent/80 active:bg-accent",
        isActive &&
          "bg-gradient-to-r from-primary/20 to-primary/10 border-l-2 border-primary"
      )}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -10 }}
      transition={{ delay }}
      whileHover={{ x: 4 }}
    >
      <div className="flex items-center gap-2 min-w-0">
        {isPinned && (
          <Pin className="h-3.5 w-3.5 text-primary flex-shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-foreground truncate">
            {truncate(title || "Untitled", 30)}
          </div>
          <div className="text-xs text-muted-foreground">
            {formatRelativeTime(updatedAt)}
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 opacity-0 group-hover:opacity-100 flex-shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem>
              <Pin className="h-4 w-4 mr-2" />
              {isPinned ? "Unpin" : "Pin Conversation"}
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Archive className="h-4 w-4 mr-2" />
              Archive
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive"
              onClick={(e) => {
                handleDeleteConversation(e as any, id);
              }}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.button>
  );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <motion.div
        className="p-4 border-b border-border"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Button
          onClick={handleNewConversation}
          className="w-full gap-2 mb-4"
          size="sm"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-8 text-sm bg-secondary border-none"
          />
        </div>
      </motion.div>

      {/* Pinned Section */}
      <AnimatePresence>
        {pinnedConversations.length > 0 && (
          <motion.div
            className="px-2 py-3 border-b border-border"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Pinned
            </div>
            <div className="space-y-1">
              {pinnedConversations.map((conv, idx) => (
                <ConversationItem
                  key={conv.id}
                  id={conv.id}
                  title={conv.title}
                  updatedAt={conv.updated_at}
                  isPinned={conv.is_pinned}
                  isActive={currentConversationId === conv.id}
                  delay={idx * 0.05}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recent Section */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <motion.div
          className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          Recent
        </motion.div>

        <ScrollArea className="flex-1">
          <div className="px-2 space-y-1">
            <AnimatePresence>
              {recentConversations.length > 0 ? (
                recentConversations.map((conv, idx) => (
                  <ConversationItem
                    key={conv.id}
                    id={conv.id}
                    title={conv.title}
                    updatedAt={conv.updated_at}
                    isPinned={conv.is_pinned}
                    isActive={currentConversationId === conv.id}
                    delay={idx * 0.05}
                  />
                ))
              ) : (
                <motion.div
                  className="text-center py-8 text-muted-foreground"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <Bookmark className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-xs">No conversations yet</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </ScrollArea>
      </div>

      {/* Footer */}
      <motion.div
        className="p-4 border-t border-border text-xs text-muted-foreground text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <p>Remembly AI • Premium</p>
      </motion.div>
    </div>
  );
}
