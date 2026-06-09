import { useState } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useAuthStore } from "@/stores/auth-store";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { MEMORY_CATEGORIES, IMPORTANCE_LABELS, CATEGORY_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { MemoryCategory } from "@/types";

const memorySchema = z.object({
  content: z.string().min(1, "Memory content is required").max(2000),
  category: z.enum([
    "preference",
    "fact",
    "goal",
    "relationship",
    "project",
    "habit",
    "constraint",
    "reminder",
  ] as const),
  confidence: z.number().min(0).max(1),
  importance: z.number().min(1).max(5),
  tags: z.string().default(""),
});

type MemoryFormData = z.infer<typeof memorySchema>;

interface AddMemoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export default function AddMemoryDialog({
  open,
  onOpenChange,
  onSuccess,
}: AddMemoryDialogProps) {
  const user = useAuthStore((state) => state.user);
  const [submitting, setSubmitting] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<MemoryFormData>({
    resolver: zodResolver(memorySchema),
    defaultValues: {
      content: "",
      category: "fact",
      confidence: 0.8,
      importance: 3,
      tags: "",
    },
  });

  const confidence = watch("confidence");
  const importance = watch("importance");
  const category = watch("category");

  const handleAddTag = () => {
    if (tagInput.trim() && !selectedTags.includes(tagInput.trim())) {
      setSelectedTags([...selectedTags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tag: string) => {
    setSelectedTags(selectedTags.filter((t) => t !== tag));
  };

  const onSubmit = async (data: MemoryFormData) => {
    if (!user?.id) {
      toast.error("You must be logged in to create memories");
      return;
    }

    setSubmitting(true);
    try {
      const { data: createdMemory, error } = await supabase
        .from("memories")
        .insert({
          user_id: user.id,
          content: data.content,
          category: data.category,
          confidence: data.confidence,
          importance: data.importance,
          is_archived: false,
          last_accessed: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Add tags
      if (selectedTags.length > 0 && createdMemory) {
        const tagsToInsert = selectedTags.map((tag) => ({
          memory_id: createdMemory.id,
          tag,
        }));

        const { error: tagsError } = await supabase
          .from("memory_tags")
          .insert(tagsToInsert);

        if (tagsError) {
          console.error("Error adding tags:", tagsError);
          // Continue anyway, memory was created
        }
      }

      toast.success("Memory created successfully");
      reset();
      setSelectedTags([]);
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error("Error creating memory:", error);
      toast.error("Failed to create memory");
    } finally {
      setSubmitting(false);
    }
  };

  const categoryColors = CATEGORY_COLORS[category as keyof typeof CATEGORY_COLORS];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700 text-white">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <DialogHeader className="space-y-2">
            <DialogTitle className="text-2xl font-bold">Create New Memory</DialogTitle>
            <p className="text-sm text-slate-400">
              Add information you want to remember and reference later.
            </p>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-6">
            {/* Content */}
            <div className="space-y-2">
              <Label className="text-white font-medium">Memory Content</Label>
              <Controller
                name="content"
                control={control}
                render={({ field }) => (
                  <textarea
                    {...field}
                    placeholder="What do you want to remember?"
                    className="w-full min-h-[120px] p-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-none"
                  />
                )}
              />
              {errors.content && (
                <p className="text-sm text-red-400">{errors.content.message}</p>
              )}
            </div>

            <Separator className="bg-slate-700/50" />

            {/* Category */}
            <div className="space-y-3">
              <Label className="text-white font-medium">Category</Label>
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <div className="grid grid-cols-4 gap-2">
                    {MEMORY_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => field.onChange(cat)}
                        className={cn(
                          "p-2 rounded-lg border text-xs font-medium transition-all",
                          field.value === cat
                            ? "bg-emerald-600/20 border-emerald-500 text-emerald-400"
                            : "bg-slate-700/30 border-slate-600 text-slate-400 hover:border-slate-500"
                        )}
                      >
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </button>
                    ))}
                  </div>
                )}
              />
            </div>

            {/* Confidence Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-white font-medium">Confidence Level</Label>
                <span className="text-sm font-semibold text-emerald-400">
                  {Math.round(confidence * 100)}%
                </span>
              </div>
              <Controller
                name="confidence"
                control={control}
                render={({ field }) => (
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    {...field}
                    value={field.value}
                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                  />
                )}
              />
              <p className="text-xs text-slate-400">
                How confident are you about the accuracy of this memory?
              </p>
            </div>

            {/* Importance */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-white font-medium">Importance Level</Label>
                <span className="text-sm font-semibold text-amber-400">
                  {IMPORTANCE_LABELS[importance]}
                </span>
              </div>
              <Controller
                name="importance"
                control={control}
                render={({ field }) => (
                  <div className="flex gap-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => field.onChange(i + 1)}
                        className={cn(
                          "flex-1 h-10 rounded-lg border transition-all font-medium text-sm",
                          i + 1 <= field.value
                            ? "bg-amber-500/20 border-amber-500 text-amber-400"
                            : "bg-slate-700/30 border-slate-600 text-slate-400 hover:border-slate-500"
                        )}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                )}
              />
            </div>

            <Separator className="bg-slate-700/50" />

            {/* Tags */}
            <div className="space-y-3">
              <Label className="text-white font-medium">Tags (optional)</Label>
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Add a tag..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  className="flex-1 bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500 focus:border-emerald-500"
                />
                <Button
                  type="button"
                  onClick={handleAddTag}
                  variant="outline"
                  className="border-slate-600 text-slate-300"
                >
                  Add
                </Button>
              </div>

              {selectedTags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {selectedTags.map((tag) => (
                    <Badge
                      key={tag}
                      className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 cursor-pointer hover:bg-emerald-500/30 transition-colors"
                      onClick={() => handleRemoveTag(tag)}
                    >
                      #{tag}
                      <X className="w-3 h-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <Separator className="bg-slate-700/50" />

            {/* Footer */}
            <DialogFooter className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="border-slate-600 text-slate-300"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {submitting ? "Creating..." : "Create Memory"}
              </Button>
            </DialogFooter>
          </form>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
