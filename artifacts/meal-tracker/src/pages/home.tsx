import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Drawer } from "vaul";
import { format } from "date-fns";
import { Layout } from "@/components/layout";
import { useGetMealPlan, useGetCompletions, useGetStreak, getGetCompletionsQueryKey } from "@workspace/api-client-react";
import { MealCard } from "@/components/meal-card";

export function Home() {
  const today = format(new Date(), "yyyy-MM-dd");
  const displayDate = format(new Date(), "EEEE, MMM d");

  const { data: meals, isLoading: loadingMeals } = useGetMealPlan();
  const { data: completions, isLoading: loadingCompletions } = useGetCompletions({ date: today });
  const { data: streak } = useGetStreak();

  // Calc macros
  const goalCalories = 3200;
  const goalProtein = 139;
  const goalCarbs = 388;
  const goalFat = 72;

  let consumedCalories = 0;
  let consumedProtein = 0;
  let consumedCarbs = 0;
  let consumedFat = 0;

  if (meals && completions) {
    const completedMealIds = new Set(completions.map(c => c.templateId));
    const completedMeals = meals.filter(m => completedMealIds.has(m.id));
    
    consumedCalories = completedMeals.reduce((sum, m) => sum + m.calories, 0);
    consumedProtein = completedMeals.reduce((sum, m) => sum + m.protein, 0);
    consumedCarbs = completedMeals.reduce((sum, m) => sum + m.carbs, 0);
    consumedFat = completedMeals.reduce((sum, m) => sum + m.fat, 0);
  }

  const completedCount = completions?.length || 0;
  const totalCount = meals?.length || 5;

  return (
    <Layout>
      <div className="p-4 space-y-6">
        <header className="flex justify-between items-end mb-2">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-tighter text-foreground leading-none">BulkMate</h1>
            <p className="text-primary font-bold uppercase tracking-widest text-[10px] mt-1">{displayDate}</p>
          </div>
          <div className="flex items-center gap-2">
            {streak !== undefined && (
              <div className={`flex items-center gap-1 px-3 py-1 rounded-full border text-xs font-black tracking-widest
                ${streak.current > 0 ? "bg-orange-500/10 border-orange-500/30 text-orange-400" : "bg-card border-card-border text-muted-foreground"}`}>
                🔥 {streak.current}d
                {streak.best > 0 && streak.current < streak.best && (
                  <span className="text-[9px] font-bold text-muted-foreground ml-0.5">/ {streak.best}</span>
                )}
              </div>
            )}
            <div className="bg-card border border-card-border px-3 py-1 rounded-full text-xs font-black tracking-widest">
              {completedCount} / {totalCount} DONE
            </div>
          </div>
        </header>

        <section className="bg-card rounded-2xl border border-card-border p-4 space-y-4">
          <div className="flex justify-between items-end mb-2">
            <h2 className="text-sm font-black text-muted-foreground uppercase tracking-widest">Today's Macros</h2>
            <div className="text-xs font-black uppercase tracking-widest">
              <span className={consumedCalories >= goalCalories ? "text-success" : "text-foreground"}>{consumedCalories}</span> 
              <span className="text-muted-foreground"> / {goalCalories} KCAL</span>
            </div>
          </div>
          
          <MacroBar label="PRO" current={consumedProtein} goal={goalProtein} color="bg-blue-500" />
          <MacroBar label="CRB" current={consumedCarbs} goal={goalCarbs} color="bg-amber-500" />
          <MacroBar label="FAT" current={consumedFat} goal={goalFat} color="bg-red-500" />
        </section>

        <section className="space-y-3 pb-4">
          {loadingMeals ? (
            Array(5).fill(0).map((_, i) => <div key={i} className="h-28 bg-card animate-pulse rounded-2xl" />)
          ) : meals?.map(meal => {
            const isCompleted = completions?.some(c => c.templateId === meal.id);
            const completionId = completions?.find(c => c.templateId === meal.id)?.id;
            return (
              <MealCard 
                key={meal.id} 
                meal={meal} 
                isCompleted={!!isCompleted} 
                completionId={completionId}
                date={today}
              />
            );
          })}
        </section>
      </div>
    </Layout>
  );
}

function MacroBar({ label, current, goal, color }: { label: string, current: number, goal: number, color: string }) {
  const percent = Math.min(100, Math.max(0, (current / goal) * 100)) || 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-8 text-[10px] font-black text-muted-foreground">{label}</span>
      <div className="flex-1 h-2 bg-background rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all duration-500`} style={{ width: `${percent}%` }} />
      </div>
      <span className="w-12 text-right text-[10px] font-black">{current}g</span>
    </div>
  );
}