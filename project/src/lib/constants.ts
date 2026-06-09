export const CATEGORY_COLORS: Record<string, string> = {
  preference: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  fact: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  goal: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  relationship: "bg-pink-500/20 text-pink-400 border-pink-500/30",
  project: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  habit: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  constraint: "bg-red-500/20 text-red-400 border-red-500/30",
  reminder: "bg-purple-500/20 text-purple-400 border-purple-500/30",
};

export const CATEGORY_ICONS: Record<string, string> = {
  preference: "heart",
  fact: "info",
  goal: "target",
  relationship: "users",
  project: "folder",
  habit: "repeat",
  constraint: "shield",
  reminder: "bell",
};

export const MEMORY_CATEGORIES = [
  "preference",
  "fact",
  "goal",
  "relationship",
  "project",
  "habit",
  "constraint",
  "reminder",
] as const;

export const IMPORTANCE_LABELS: Record<number, string> = {
  1: "Low",
  2: "Medium",
  3: "High",
  4: "Very High",
  5: "Critical",
};
