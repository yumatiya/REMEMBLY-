import { create } from "zustand";
import type { Conversation, Message, Memory } from "@/types";
import { supabase } from "@/lib/supabase";

interface ChatState {
  conversations: Conversation[];
  currentConversationId: string | null;
  messages: Message[];
  memories: Memory[];
  isStreaming: boolean;
  streamingContent: string;
  sidebarOpen: boolean;
  setConversations: (conversations: Conversation[]) => void;
  setCurrentConversationId: (id: string | null) => void;
  setMessages: (messages: Message[]) => void;
  setMemories: (memories: Memory[]) => void;
  setIsStreaming: (streaming: boolean) => void;
  setStreamingContent: (content: string) => void;
  setSidebarOpen: (open: boolean) => void;
  addMessage: (message: Message) => void;
  updateLastMessage: (content: string) => void;
  fetchConversations: (userId: string) => Promise<void>;
  fetchMessages: (conversationId: string) => Promise<void>;
  createConversation: (userId: string, title?: string) => Promise<Conversation | null>;
  deleteConversation: (id: string) => Promise<void>;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  currentConversationId: null,
  messages: [],
  memories: [],
  isStreaming: false,
  streamingContent: "",
  sidebarOpen: true,

  setConversations: (conversations) => set({ conversations }),
  setCurrentConversationId: (id) => set({ currentConversationId: id, messages: [] }),
  setMessages: (messages) => set({ messages }),
  setMemories: (memories) => set({ memories }),
  setIsStreaming: (streaming) => set({ isStreaming: streaming }),
  setStreamingContent: (content) => set({ streamingContent: content }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  updateLastMessage: (content) =>
    set((state) => {
      const msgs = [...state.messages];
      if (msgs.length > 0 && msgs[msgs.length - 1].role === "assistant") {
        msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content };
      }
      return { messages: msgs };
    }),

  fetchConversations: async (userId: string) => {
    const { data } = await supabase
      .from("conversations")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });
    if (data) set({ conversations: data as Conversation[] });
  },

  fetchMessages: async (conversationId: string) => {
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });
    if (data) set({ messages: data as Message[] });
  },

  createConversation: async (userId: string, title?: string) => {
    const { data } = await supabase
      .from("conversations")
      .insert({
        user_id: userId,
        title: title || "New Conversation",
      })
      .select()
      .single();
    if (data) {
      const conv = data as Conversation;
      set((state) => ({
        conversations: [conv, ...state.conversations],
        currentConversationId: conv.id,
        messages: [],
      }));
      return conv;
    }
    return null;
  },

  deleteConversation: async (id: string) => {
    await supabase.from("conversations").delete().eq("id", id);
    set((state) => ({
      conversations: state.conversations.filter((c) => c.id !== id),
      currentConversationId:
        state.currentConversationId === id ? null : state.currentConversationId,
      messages: state.currentConversationId === id ? [] : state.messages,
    }));
  },
}));
