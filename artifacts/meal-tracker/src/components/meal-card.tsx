import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Edit2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  MealTemplate,
  useCreateCompletion,
  useDeleteCompletion,
  getGetCompletionsQueryKey,
  getGetWeeklySummaryQueryKey,
} from "@workspace/api-client-react";
import { EditSheet } from "./edit-sheet";

function fmt12h(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${period}`;
}

interface MealCardProps {
  meal: MealTemplate;
  isCompleted: boolean;
  completionId?: number;
  date: string;
}

export function MealCard({ meal, isCompleted, completionId, date }: MealCardProps) {
  const queryClient = useQueryClient();
  const createCompletion = useCreateCompletion();
  const deleteCompletion = useDeleteCompletion();
  const [isEditOpen, setIsEditOpen] = useState(false);

  const toggleCompletion = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (isCompleted && completionId) {
      deleteCompletion.mutate({ id: completionId }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCompletionsQueryKey({ date }) });
          queryClient.invalidateQueries({ queryKey: getGetWeeklySummaryQueryKey() });
        },
      });
    } else {
      createCompletion.mutate({ data: { templateId: meal.id, date } }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCompletionsQueryKey({ date }) });
          queryClient.invalidateQueries({ queryKey: getGetWeeklySummaryQueryKey() });
        },
      });
    }
  };

  const openEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditOpen(true);
  };

  return (
    <>
      <motion.div
        onClick={toggleCompletion}
        whileTap={{ scale: 0.98 }}
        className={`relative overflow-hidden rounded-2xl p-4 border cursor-pointer transition-colors
          ${isCompleted ? "bg-success/5 border-success/30" : "bg-card border-card-border hover:border-primary/50"}`}
      >
        <div className="flex justify-between items-start mb-3 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <h3 className={`text-lg font-black uppercase tracking-tight ${isCompleted ? "text-success/90" : "text-foreground"}`}>
                {meal.name}
              </h3>
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                • {fmt12h(meal.time)}
              </span>
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className={`text-xl font-black font-mono leading-none ${isCompleted ? "text-success" : "text-primary"}`}>
                {meal.calories}
              </span>
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">KCAL</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={openEdit} className="p-2 text-muted-foreground hover:text-foreground transition-colors">
              <Edit2 className="w-4 h-4" />
            </button>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors
              ${isCompleted ? "bg-success border-success text-background" : "border-muted-foreground/30 text-transparent"}`}>
              <AnimatePresence>
                {isCompleted && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                  >
                    <Check className="w-5 h-5 stroke-[3]" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mb-3 relative z-10">
          <MacroChip label="P" value={meal.protein} color="text-blue-500 bg-blue-500/10 border-blue-500/20" />
          <MacroChip label="C" value={meal.carbs} color="text-amber-500 bg-amber-500/10 border-amber-500/20" />
          <MacroChip label="F" value={meal.fat} color="text-red-500 bg-red-500/10 border-red-500/20" />
        </div>

        {meal.items && meal.items.length > 0 && (
          <div className={`text-[10px] font-medium leading-relaxed relative z-10 ${isCompleted ? "text-success/60" : "text-muted-foreground"}`}>
            {meal.items.map((i) => `${i.amount} ${i.unit} ${i.name}`).join(" • ")}
          </div>
        )}
      </motion.div>

      <EditSheet
        meal={meal}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
      />
    </>
  );
}

function MacroChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border ${color}`}>
      {value}g {label}
    </div>
  );
}
