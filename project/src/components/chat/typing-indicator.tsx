import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Brain } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const STAGES = ["Retrieving memories...", "Thinking...", "Crafting response..."];

export default function TypingIndicator() {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStageIndex((prev) => (prev + 1) % STAGES.length);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const containerVariants = {
    initial: { opacity: 0, y: 10 },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const dotVariants = {
    initial: { y: 0, opacity: 0.6 },
    animate: {
      y: [-8, 0, -8],
      opacity: [0.6, 1, 0.6],
      transition: {
        duration: 1.4,
        repeat: Infinity,
        ease: "easeInOut",
      },
    },
  };

  return (
    <motion.div
      className="flex gap-3 group"
      variants={containerVariants}
      initial="initial"
      animate="animate"
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-emerald-600">
            <Brain className="h-4 w-4" />
          </AvatarFallback>
        </Avatar>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-1">
        {/* Message Bubble */}
        <motion.div className="bg-card border border-border/50 text-foreground rounded-lg rounded-bl-none px-4 py-3 flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <motion.div
              className="w-2 h-2 bg-emerald-400 rounded-full"
              variants={dotVariants}
            />
            <motion.div
              className="w-2 h-2 bg-emerald-400 rounded-full"
              variants={{
                ...dotVariants,
                animate: {
                  ...dotVariants.animate,
                  transition: {
                    ...dotVariants.animate.transition,
                    delay: 0.2,
                  },
                },
              }}
            />
            <motion.div
              className="w-2 h-2 bg-emerald-400 rounded-full"
              variants={{
                ...dotVariants,
                animate: {
                  ...dotVariants.animate,
                  transition: {
                    ...dotVariants.animate.transition,
                    delay: 0.4,
                  },
                },
              }}
            />
          </div>
          <span className="text-sm text-muted-foreground">
            Remembly is remembering...
          </span>
        </motion.div>

        {/* Stage Indicator */}
        <motion.div
          className="text-xs text-muted-foreground px-1 h-4 flex items-center"
          key={stageIndex}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 10 }}
          transition={{ duration: 0.3 }}
        >
          <motion.span
            className="inline-flex items-center gap-1"
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <motion.span
              className="inline-block w-1.5 h-1.5 bg-emerald-400 rounded-full"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
            {STAGES[stageIndex]}
          </motion.span>
        </motion.div>
      </div>
    </motion.div>
  );
}
