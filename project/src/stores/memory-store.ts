import { create } from "zustand";
import type { Memory, MemoryCategory } from "@/types";
import { supabase } from "@/lib/supabase";

interface MemoryState {
  memories: Memory[];
  searchQuery: string;
  selectedCategory: MemoryCategory | "all";
  viewMode: "list" | "grid";
  loading: boolean;
  setMemories: (memories: Memory[]) => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (category: MemoryCategory | "all") => void;
  setViewMode: (mode: "list" | "grid") => void;
  setLoading: (loading: boolean) => void;
  fetchMemories: (userId: string) => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;
  archiveMemory: (id: string) => Promise<void>;
  getFilteredMemories: () => Memory[];
}

export const useMemoryStore = create<MemoryState>((set, get) => ({
  memories: [],
  searchQuery: "",
  selectedCategory: "all",
  viewMode: "list",
  loading: false,

  setMemories: (memories) => set({ memories }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),
  setViewMode: (viewMode) => set({ viewMode }),
  setLoading: (loading) => set({ loading }),

  fetchMemories: async (userId: string) => {
    set({ loading: true });
    const { data } = await supabase
      .from("memories")
      .select("*, memory_tags(*)")
      .eq("user_id", userId)
      .eq("is_archived", false)
      .order("created_at", { ascending: false });
    set({ memories: (data as Memory[]) || [], loading: false });
  },

  deleteMemory: async (id: string) => {
    await supabase.from("memories").delete().eq("id", id);
    set((state) => ({ memories: state.memories.filter((m) => m.id !== id) }));
  },

  archiveMemory: async (id: string) => {
    await supabase.from("memories").update({ is_archived: true }).eq("id", id);
    set((state) => ({ memories: state.memories.filter((m) => m.id !== id) }));
  },

  getFilteredMemories: () => {
    const { memories, searchQuery, selectedCategory } = get();
    return memories.filter((m) => {
      const matchesSearch =
        !searchQuery ||
        m.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.tags?.some((t) => t.tag.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = selectedCategory === "all" || m.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  },
}));
