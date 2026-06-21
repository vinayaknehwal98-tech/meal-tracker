import React, { useState } from "react";
import { Layout } from "@/components/layout";
import { useGetDailySummary, useGetGoals, useGetMeals } from "@workspace/api-client-react";
import { getTodayDateString } from "@/lib/date-utils";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Plus } from "lucide-react";
import { AddMealDialog } from "@/components/add-meal-dialog";

export function Dashboard() {
  const today = getTodayDateString();
  const { data: summary, isLoading: loadingSummary } = useGetDailySummary({ date: today });
  const { data: goals, isLoading: loadingGoals } = useGetGoals();
  const { data: meals, isLoading: loadingMeals } = useGetMeals({ date: today });

  const isLoading = loadingSummary || loadingGoals || loadingMeals;

  return (
    <Layout>
      <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <h2 className="text-4xl font-black uppercase tracking-tighter text-foreground leading-none">Today's Macros</h2>
            <p className="text-primary font-bold uppercase tracking-widest text-xs mt-2">Push past your limits &middot; {today}</p>
          </div>
        </header>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Skeleton className="h-48 rounded-xl col-span-2 md:col-span-1" />
            <Skeleton className="h-48 rounded-xl col-span-2 md:col-span-1" />
            <Skeleton className="h-48 rounded-xl col-span-2 md:col-span-1" />
            <Skeleton className="h-48 rounded-xl col-span-2 md:col-span-1" />
          </div>
        ) : summary && goals ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MacroCard title="Calories" current={summary.totalCalories} goal={goals.calories} unit="kcal" />
            <MacroCard title="Protein" current={summary.totalProtein} goal={goals.protein} unit="g" color="bg-blue-500" />
            <MacroCard title="Carbs" current={summary.totalCarbs} goal={goals.carbs} unit="g" color="bg-amber-500" />
            <MacroCard title="Fat" current={summary.totalFat} goal={goals.fat} unit="g" color="bg-red-500" />
          </div>
        ) : (
          <div className="p-8 border border-border rounded-xl text-center bg-card">
            <p className="text-muted-foreground mb-4 font-medium">Set your goals to start tracking.</p>
            <Link href="/goals" className="inline-block bg-primary text-primary-foreground px-8 py-4 rounded-md font-black uppercase tracking-widest hover:bg-primary/90 transition-colors">
              Set Goals
            </Link>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black uppercase tracking-tight">Today's Meals</h3>
            <Link href="/log" className="text-xs font-bold text-primary uppercase tracking-wider hover:underline">View Log</Link>
          </div>
          
          {loadingMeals ? (
            <Skeleton className="h-32 rounded-xl" />
          ) : meals && meals.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {meals.map(meal => (
                <Card key={meal.id} className="bg-card border-border p-4 flex flex-col justify-between hover:border-primary/50 transition-colors">
                  <div className="flex justify-between items-start mb-4">
                    <h4 className="font-bold uppercase tracking-wide text-lg">{meal.name}</h4>
                    <div className="text-right">
                      <span className="font-black text-primary font-mono text-xl leading-none">{meal.totalCalories}</span>
                      <span className="text-[10px] text-muted-foreground uppercase ml-1">kcal</span>
                    </div>
                  </div>
                  <div className="text-xs font-mono font-bold text-muted-foreground bg-background rounded p-2 flex justify-around">
                    <span className="text-blue-500">{meal.totalProtein}g P</span>
                    <span className="text-amber-500">{meal.totalCarbs}g C</span>
                    <span className="text-red-500">{meal.totalFat}g F</span>
                  </div>
                </Card>
              ))}
              <div className="flex items-center justify-center min-h-[120px]">
                <div className="w-full max-w-[200px]">
                  <AddMealDialog date={today} />
                </div>
              </div>
            </div>
          ) : (
            <Card className="p-8 border-dashed text-center bg-card/50">
              <p className="text-muted-foreground font-medium mb-4">No meals logged yet today.</p>
              <div className="flex justify-center">
                <AddMealDialog date={today} />
              </div>
            </Card>
          )}
        </div>
      </div>
    </Layout>
  );
}

function MacroCard({ title, current, goal, unit, color = "bg-primary" }: { title: string, current: number, goal: number, unit: string, color?: string }) {
  const percent = Math.min(100, Math.max(0, (current / goal) * 100)) || 0;
  
  return (
    <Card className="p-5 flex flex-col border-border bg-card shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
      <div className={`absolute top-0 left-0 w-full h-1 ${color} opacity-20`} />
      <h3 className="text-xs font-black text-muted-foreground uppercase tracking-widest">{title}</h3>
      <div className="mt-6 flex-1 flex flex-col justify-end">
        <div className="flex items-baseline gap-1 mb-3">
          <span className="text-4xl font-black leading-none font-mono tracking-tighter">{current.toFixed(0)}</span>
          <span className="text-xs text-muted-foreground font-bold uppercase">/ {goal}{unit}</span>
        </div>
        <div className="w-full h-3 bg-background rounded-full overflow-hidden border border-border/50 shadow-inner">
          <div className={`h-full ${color} transition-all duration-500 ease-out`} style={{ width: `${percent}%` }} />
        </div>
        <div className="text-right mt-1">
          <span className="text-[10px] font-bold text-muted-foreground">{percent.toFixed(0)}%</span>
        </div>
      </div>
    </Card>
  );
}
