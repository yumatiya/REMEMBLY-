import { useState } from "react";
import { motion } from "framer-motion";
import { X, Star, Archive, Trash2, Link as LinkIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn, formatRelativeTime } from "@/lib/utils";
import { CATEGORY_COLORS, IMPORTANCE_LABELS } from "@/lib/constants";
import { useMemoryStore } from "@/stores/memory-store";
import { useAuthStore } from "@/stores/auth-store";
import { toast } from "sonner";
import type { Memory } from "@/types";

interface MemoryDetailProps {
  memory: Memory;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMemoryUpdated?: () => void;
}

export default function MemoryDetail({
  memory,
  open,
  onOpenChange,
  onMemoryUpdated,
}: MemoryDetailProps) {
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { deleteMemory, archiveMemory, fetchMemories } = useMemoryStore();
  const user = useAuthStore((state) => state.user);

  const categoryColors = CATEGORY_COLORS[memory.category as keyof typeof CATEGORY_COLORS];
  const importanceLabel = IMPORTANCE_LABELS[memory.importance];

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteMemory(memory.id);
      toast.success("Memory deleted successfully");
      onOpenChange(false);
      if (user?.id) {
        await fetchMemories(user.id);
      }
      onMemoryUpdated?.();
    } catch (error) {
      toast.error("Failed to delete memory");
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleArchive = async () => {
    try {
      await archiveMemory(memory.id);
      toast.success("Memory archived");
      onOpenChange(false);
      if (user?.id) {
        await fetchMemories(user.id);
      }
      onMemoryUpdated?.();
    } catch (error) {
      toast.error("Failed to archive memory");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700 text-white">
        {/* Close button */}
        <button
          onClick={() => onOpenChange(false)}
          className="absolute top-4 right-4 p-1 hover:bg-slate-700/50 rounded-md transition-colors"
        >
          <X className="w-5 h-5 text-slate-400" />
        </button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Header */}
          <div className="space-y-4 pt-4">
            <div className="flex items-start justify-between gap-4">
              <Badge className={cn("text-sm font-medium", categoryColors)}>
                {memory.category.charAt(0).toUpperCase() + memory.category.slice(1)}
              </Badge>
            </div>

            {/* Content */}
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-semibold text-white mb-4 leading-relaxed">
                  {memory.content}
                </h2>
              </div>
            </div>
          </div>

          <Separator className="bg-slate-700/50" />

          {/* Metadata */}
          <div className="grid grid-cols-2 gap-6 text-sm">
            {/* Confidence */}
            <div className="space-y-2">
              <label className="text-slate-400 font-medium">Confidence</label>
              <div className="space-y-2">
                <div className="text-lg font-semibold text-emerald-400">
                  {Math.round(memory.confidence * 100)}%
                </div>
                <div className="w-full h-2 bg-slate-700/50 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${memory.confidence * 100}%` }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                  />
                </div>
              </div>
            </div>

            {/* Importance */}
            <div className="space-y-2">
              <label className="text-slate-400 font-medium">Importance</label>
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        "w-4 h-4",
                        i < memory.importance
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-600"
                      )}
                    />
                  ))}
                </div>
                <span className="text-slate-300">{importanceLabel}</span>
              </div>
            </div>
          </div>

          {/* Tags */}
          {memory.tags && memory.tags.length > 0 && (
            <div className="space-y-2">
              <label className="text-slate-400 font-medium text-sm">Tags</label>
              <div className="flex flex-wrap gap-2">
                {memory.tags.map((tag) => (
                  <Badge
                    key={tag.id}
                    variant="secondary"
                    className="bg-slate-700/50 text-slate-300 border-slate-600"
                  >
                    #{tag.tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Dates */}
          <div className="grid grid-cols-2 gap-6 text-sm text-slate-400">
            <div>
              <span className="font-medium block mb-1">Created</span>
              {new Date(memory.created_at).toLocaleString()}
            </div>
            <div>
              <span className="font-medium block mb-1">Last Accessed</span>
              {formatRelativeTime(memory.last_accessed)}
            </div>
          </div>

          {/* Source */}
          {memory.source_message_id && (
            <div className="p-3 bg-slate-700/30 border border-slate-600/50 rounded-lg flex items-center gap-2 text-sm text-slate-300">
              <LinkIcon className="w-4 h-4 text-slate-500" />
              <span>Linked to message {memory.source_message_id.slice(0, 8)}...</span>
            </div>
          )}

          <Separator className="bg-slate-700/50" />

          {/* Delete Confirmation */}
          {showDeleteConfirm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg space-y-3"
            >
              <p className="text-sm text-red-300 font-medium">
                Are you sure you want to delete this memory? This action cannot be undone.
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="bg-red-600 hover:bg-red-700"
                >
                  {deleting ? "Deleting..." : "Delete"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="border-slate-600 text-slate-300"
                >
                  Cancel
                </Button>
              </div>
            </motion.div>
          )}

          {/* Actions */}
          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleArchive}
              className="border-slate-600 text-slate-300 hover:text-blue-400 hover:border-blue-500/50"
            >
              <Archive className="w-4 h-4 mr-2" />
              Archive
            </Button>

            {!showDeleteConfirm && (
              <Button
                variant="outline"
                onClick={() => setShowDeleteConfirm(true)}
                className="border-slate-600 text-slate-300 hover:text-red-400 hover:border-red-500/50"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            )}

            <Button
              onClick={() => onOpenChange(false)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white ml-auto"
            >
              Close
            </Button>
          </DialogFooter>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
