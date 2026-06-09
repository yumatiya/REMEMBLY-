import { useState } from "react";
import { motion } from "framer-motion";
import { Star, Archive, Trash2, Edit2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, truncate, formatRelativeTime } from "@/lib/utils";
import { CATEGORY_COLORS } from "@/lib/constants";
import type { Memory } from "@/types";

interface MemoryCardProps {
  memory: Memory;
  onClick?: () => void;
  onEdit?: (memory: Memory) => void;
  onDelete?: (id: string) => void;
  onArchive?: (id: string) => void;
}

export default function MemoryCard({
  memory,
  onClick,
  onEdit,
  onDelete,
  onArchive,
}: MemoryCardProps) {
  const [showActions, setShowActions] = useState(false);

  const categoryColors = CATEGORY_COLORS[memory.category as keyof typeof CATEGORY_COLORS];

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
      onHoverStart={() => setShowActions(true)}
      onHoverEnd={() => setShowActions(false)}
      className="group cursor-pointer"
    >
      <div
        onClick={onClick}
        className="relative h-full p-4 bg-gradient-to-br from-slate-800/80 to-slate-800/40 border border-slate-700/50 rounded-lg backdrop-blur-sm hover:border-emerald-500/50 transition-all duration-300 overflow-hidden"
      >
        {/* Background gradient on hover */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="relative z-10 space-y-3">
          {/* Header with category badge */}
          <div className="flex items-start justify-between gap-2">
            <Badge className={cn("text-xs font-medium", categoryColors)}>
              {memory.category.charAt(0).toUpperCase() + memory.category.slice(1)}
            </Badge>

            {/* Confidence indicator as small circle */}
            <div className="flex items-center gap-1">
              <div className="relative w-6 h-6 rounded-full bg-slate-700/50 border border-slate-600">
                <div
                  className="absolute inset-0.5 rounded-full bg-emerald-500"
                  style={{
                    clipPath: `polygon(0% 0%, ${memory.confidence * 100}% 0%, ${memory.confidence * 100}% 100%, 0% 100%)`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Content preview */}
          <p className="text-slate-200 text-sm leading-relaxed">
            {truncate(memory.content, 120)}
          </p>

          {/* Tags */}
          {memory.tags && memory.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {memory.tags.slice(0, 2).map((tag) => (
                <Badge
                  key={tag.id}
                  variant="secondary"
                  className="text-xs bg-slate-700/50 text-slate-300 border-slate-600"
                >
                  #{tag.tag}
                </Badge>
              ))}
              {memory.tags.length > 2 && (
                <Badge
                  variant="secondary"
                  className="text-xs bg-slate-700/50 text-slate-400 border-slate-600"
                >
                  +{memory.tags.length - 2}
                </Badge>
              )}
            </div>
          )}

          {/* Importance stars */}
          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={cn(
                  "w-3 h-3",
                  i < memory.importance
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-600"
                )}
              />
            ))}
            <span className="text-xs text-slate-400 ml-auto">
              {formatRelativeTime(memory.created_at)}
            </span>
          </div>

          {/* Confidence bar */}
          <div className="w-full h-1.5 bg-slate-700/50 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${memory.confidence * 100}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400"
            />
          </div>
        </div>

        {/* Action buttons on hover */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{
            opacity: showActions ? 1 : 0,
            y: showActions ? 0 : 10,
            pointerEvents: showActions ? "auto" : "none",
          }}
          transition={{ duration: 0.2 }}
          className="absolute top-2 right-2 flex gap-1 z-20"
        >
          {onEdit && (
            <Button
              size="icon"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(memory);
              }}
              className="h-7 w-7 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </Button>
          )}

          {onArchive && (
            <Button
              size="icon"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onArchive(memory.id);
              }}
              className="h-7 w-7 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10"
            >
              <Archive className="w-3.5 h-3.5" />
            </Button>
          )}

          {onDelete && (
            <Button
              size="icon"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(memory.id);
              }}
              className="h-7 w-7 text-slate-400 hover:text-red-400 hover:bg-red-500/10"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
