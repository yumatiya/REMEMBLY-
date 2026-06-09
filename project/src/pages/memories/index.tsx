import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, Search, Plus, Grid3x3, List } from "lucide-react";
import { useMemoryStore } from "@/stores/memory-store";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import MemoryCard from "@/components/memories/memory-card";
import MemoryDetail from "@/components/memories/memory-detail";
import AddMemoryDialog from "@/components/memories/add-memory-dialog";
import MemoryStats from "@/components/memories/memory-stats";
import { MEMORY_CATEGORIES } from "@/lib/constants";
import type { Memory } from "@/types";

export default function MemoriesPage() {
  const user = useAuthStore((state) => state.user);
  const {
    memories,
    searchQuery,
    selectedCategory,
    viewMode,
    loading,
    fetchMemories,
    setSearchQuery,
    setSelectedCategory,
    setViewMode,
    getFilteredMemories,
  } = useMemoryStore();

  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);

  useEffect(() => {
    if (user?.id) {
      fetchMemories(user.id);
    }
  }, [user?.id, fetchMemories]);

  const filteredMemories = getFilteredMemories();
  const allCategories = ["all", ...MEMORY_CATEGORIES];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.4, ease: "easeOut" },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-4 md:p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 rounded-lg border border-emerald-500/30">
              <Brain className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white">Memory Vault</h1>
              <p className="text-emerald-400 text-sm">{memories.length} memories</p>
            </div>
          </div>

          <Button
            onClick={() => setShowAddDialog(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Memory</span>
          </Button>
        </div>

        {/* Memory Stats */}
        <MemoryStats memories={memories} />
      </motion.div>

      {/* Search and Controls */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-4 mb-8"
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input
            placeholder="Search memories, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === "list" ? "default" : "ghost"}
              size="icon"
              onClick={() => setViewMode("list")}
              className={
                viewMode === "list"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "text-slate-400 hover:text-white"
              }
            >
              <List className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === "grid" ? "default" : "ghost"}
              size="icon"
              onClick={() => setViewMode("grid")}
              className={
                viewMode === "grid"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "text-slate-400 hover:text-white"
              }
            >
              <Grid3x3 className="w-4 h-4" />
            </Button>
          </div>

          <p className="text-sm text-slate-400">
            {filteredMemories.length} {filteredMemories.length === 1 ? "memory" : "memories"}
          </p>
        </div>
      </motion.div>

      {/* Category Tabs */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mb-8"
      >
        <Tabs
          value={selectedCategory}
          onValueChange={(value) => setSelectedCategory(value as any)}
          className="w-full"
        >
          <div className="flex gap-2 flex-wrap overflow-x-auto pb-2">
            {allCategories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category as any)}
                className={
                  selectedCategory === category
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white border-0"
                    : "border-slate-700 text-slate-300 hover:text-white hover:border-slate-600"
                }
              >
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </Button>
            ))}
          </div>
        </Tabs>
      </motion.div>

      {/* Empty State */}
      {!loading && filteredMemories.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-12 text-center"
        >
          <div className="p-4 bg-slate-800/50 rounded-full border border-slate-700 mb-4">
            <Brain className="w-12 h-12 text-slate-500" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">No memories yet</h2>
          <p className="text-slate-400 mb-6 max-w-md">
            {searchQuery
              ? "No memories match your search. Try different keywords."
              : "Start creating memories to build your personalized knowledge base."}
          </p>
          <Button
            onClick={() => setShowAddDialog(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Your First Memory
          </Button>
        </motion.div>
      )}

      {/* Memories Grid/List */}
      {!loading && filteredMemories.length > 0 && (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className={
            viewMode === "grid"
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              : "space-y-4"
          }
        >
          <AnimatePresence>
            {filteredMemories.map((memory) => (
              <motion.div
                key={memory.id}
                variants={itemVariants}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <MemoryCard
                  memory={memory}
                  onClick={() => {
                    setSelectedMemory(memory);
                    setShowDetailDialog(true);
                  }}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-700 border-t-emerald-500" />
        </div>
      )}

      {/* Dialogs */}
      <AddMemoryDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={() => {
          if (user?.id) {
            fetchMemories(user.id);
          }
        }}
      />

      {selectedMemory && (
        <MemoryDetail
          memory={selectedMemory}
          open={showDetailDialog}
          onOpenChange={setShowDetailDialog}
          onMemoryUpdated={() => {
            if (user?.id) {
              fetchMemories(user.id);
            }
            setShowDetailDialog(false);
          }}
        />
      )}
    </div>
  );
}
