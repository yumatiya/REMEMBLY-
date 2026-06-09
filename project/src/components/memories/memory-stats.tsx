import { useMemo } from "react";
import { motion } from "framer-motion";
import { TrendingUp, Brain } from "lucide-react";
import { MEMORY_CATEGORIES, CATEGORY_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Memory } from "@/types";

interface MemoryStatsProps {
  memories: Memory[];
}

export default function MemoryStats({ memories }: MemoryStatsProps) {
  const stats = useMemo(() => {
    const totalMemories = memories.length;

    // Category breakdown
    const categoryBreakdown: Record<string, number> = {};
    MEMORY_CATEGORIES.forEach((cat) => {
      categoryBreakdown[cat] = memories.filter((m) => m.category === cat).length;
    });

    // Average confidence
    const avgConfidence =
      memories.length > 0
        ? Math.round((memories.reduce((sum, m) => sum + m.confidence, 0) / memories.length) * 100)
        : 0;

    // Average importance
    const avgImportance =
      memories.length > 0
        ? Math.round(memories.reduce((sum, m) => sum + m.importance, 0) / memories.length * 10) / 10
        : 0;

    // Most active day (simplified - day of week analysis)
    const dayActivityMap: Record<string, number> = {};
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    memories.forEach((m) => {
      const date = new Date(m.created_at);
      const day = days[date.getDay()];
      dayActivityMap[day] = (dayActivityMap[day] || 0) + 1;
    });

    const mostActiveDay =
      Object.entries(dayActivityMap).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";

    return {
      totalMemories,
      categoryBreakdown,
      avgConfidence,
      avgImportance,
      mostActiveDay,
    };
  }, [memories]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {/* Total Memories Stat */}
      <motion.div variants={itemVariants} className="group">
        <div className="p-4 bg-gradient-to-br from-slate-800/80 to-slate-800/40 border border-slate-700/50 rounded-lg backdrop-blur-sm hover:border-emerald-500/50 transition-all duration-300 overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          <div className="relative z-10 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-400">Total Memories</p>
              <Brain className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-3xl font-bold text-white">{stats.totalMemories}</p>
          </div>
        </div>
      </motion.div>

      {/* Average Confidence */}
      <motion.div variants={itemVariants} className="group">
        <div className="p-4 bg-gradient-to-br from-slate-800/80 to-slate-800/40 border border-slate-700/50 rounded-lg backdrop-blur-sm hover:border-emerald-500/50 transition-all duration-300 overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          <div className="relative z-10 space-y-3">
            <p className="text-sm font-medium text-slate-400">Avg. Confidence</p>
            <div className="space-y-2">
              <p className="text-3xl font-bold text-emerald-400">{stats.avgConfidence}%</p>
              <div className="w-full h-2 bg-slate-700/50 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.avgConfidence}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                />
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Average Importance */}
      <motion.div variants={itemVariants} className="group">
        <div className="p-4 bg-gradient-to-br from-slate-800/80 to-slate-800/40 border border-slate-700/50 rounded-lg backdrop-blur-sm hover:border-emerald-500/50 transition-all duration-300 overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          <div className="relative z-10 space-y-2">
            <p className="text-sm font-medium text-slate-400">Avg. Importance</p>
            <p className="text-3xl font-bold text-amber-400">{stats.avgImportance}/5</p>
          </div>
        </div>
      </motion.div>

      {/* Most Active Day */}
      <motion.div variants={itemVariants} className="group">
        <div className="p-4 bg-gradient-to-br from-slate-800/80 to-slate-800/40 border border-slate-700/50 rounded-lg backdrop-blur-sm hover:border-emerald-500/50 transition-all duration-300 overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          <div className="relative z-10 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-400">Most Active</p>
              <TrendingUp className="w-4 h-4 text-blue-400" />
            </div>
            <p className="text-3xl font-bold text-blue-400">{stats.mostActiveDay}</p>
          </div>
        </div>
      </motion.div>

      {/* Category Distribution */}
      <motion.div variants={itemVariants} className="md:col-span-2 lg:col-span-4 group">
        <div className="p-4 bg-gradient-to-br from-slate-800/80 to-slate-800/40 border border-slate-700/50 rounded-lg backdrop-blur-sm hover:border-emerald-500/50 transition-all duration-300 overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          <div className="relative z-10 space-y-4">
            <p className="text-sm font-medium text-slate-400">Category Distribution</p>

            <div className="space-y-2">
              {MEMORY_CATEGORIES.map((category) => {
                const count = stats.categoryBreakdown[category] || 0;
                const percentage =
                  stats.totalMemories > 0 ? (count / stats.totalMemories) * 100 : 0;
                const colors =
                  CATEGORY_COLORS[category as keyof typeof CATEGORY_COLORS];

                return (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-300 capitalize">{category}</span>
                      <span className="text-slate-400 font-medium">{count}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-700/50 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                        className={cn("h-full", colors)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
