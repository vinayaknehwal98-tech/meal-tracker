import React, { useState } from "react";
import { Layout } from "@/components/layout";
import { useGetMeals, useDeleteMeal, useDeleteFoodEntry, getGetMealsQueryKey, getGetDailySummaryQueryKey } from "@workspace/api-client-react";
import { getTodayDateString } from "@/lib/date-utils";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AddMealDialog } from "@/components/add-meal-dialog";
import { AddFoodDialog } from "@/components/add-food-dialog";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export function MealLog() {
  const [date, setDate] = useState(getTodayDateString());
  const { data: meals, isLoading } = useGetMeals({ date });
  const deleteMeal = useDeleteMeal();
  const deleteFood = useDeleteFoodEntry();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleDeleteMeal = (id: number) => {
    deleteMeal.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMealsQueryKey({ date }) });
        queryClient.invalidateQueries({ queryKey: getGetDailySummaryQueryKey({ date }) });
        toast({ title: "Meal deleted" });
      }
    });
  };

  const handleDeleteFood = (mealId: number, foodId: number) => {
    deleteFood.mutate({ id: mealId, foodId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMealsQueryKey({ date }) });
        queryClient.invalidateQueries({ queryKey: getGetDailySummaryQueryKey({ date }) });
      }
    });
  };

  return (
    <Layout>
      <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <h2 className="text-3xl font-black uppercase tracking-tight text-foreground">Meal Log</h2>
            <p className="text-muted-foreground font-medium uppercase tracking-widest text-xs mt-1">Every calorie counts</p>
          </div>
          <div className="flex gap-2 items-center">
            <label className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Date</label>
            <input 
              type="date" 
              value={date} 
              onChange={(e) => setDate(e.target.value)}
              className="bg-card border border-border px-4 py-2 rounded-md font-mono text-sm focus:outline-none focus:ring-1 focus:ring-primary uppercase font-bold text-foreground"
            />
          </div>
        </header>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : (
          <div className="space-y-6">
            {meals && meals.length > 0 ? (
              meals.map(meal => (
                <Card key={meal.id} className="bg-card border-border overflow-hidden">
                  <div className="bg-secondary/50 p-4 border-b border-border flex justify-between items-center">
                    <h3 className="font-black text-xl uppercase tracking-tight text-foreground flex items-center gap-2">
                      {meal.name}
                    </h3>
                    <div className="flex items-center gap-4">
                      <div className="text-right hidden sm:block">
                        <div className="text-primary font-black text-xl leading-none">{meal.totalCalories} <span className="text-[10px] text-muted-foreground uppercase tracking-wider">kcal</span></div>
                        <div className="text-[10px] font-mono font-bold text-muted-foreground mt-1">
                          <span className="text-blue-500">{meal.totalProtein}g P</span> &middot; <span className="text-amber-500">{meal.totalCarbs}g C</span> &middot; <span className="text-red-500">{meal.totalFat}g F</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteMeal(meal.id)} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="p-0">
                    {meal.foods.length > 0 ? (
                      <div className="divide-y divide-border/50">
                        {meal.foods.map(food => (
                          <div key={food.id} className="flex justify-between items-center p-4 hover:bg-secondary/20 transition-colors group">
                            <div>
                              <p className="font-bold text-sm">{food.name}</p>
                              <p className="text-muted-foreground text-xs font-mono">{food.servingSize} {food.unit}</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right font-mono text-sm">
                                <p className="font-bold">{food.calories} <span className="text-[10px] font-sans text-muted-foreground">kcal</span></p>
                                <p className="text-[10px] text-muted-foreground">
                                  <span className="text-blue-500/80">{food.protein}p</span>{' '} 
                                  <span className="text-amber-500/80">{food.carbs}c</span>{' '}
                                  <span className="text-red-500/80">{food.fat}f</span>
                                </p>
                              </div>
                              <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive" onClick={() => handleDeleteFood(meal.id, food.id)}>
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 text-center text-sm font-medium text-muted-foreground border-b border-border/50">
                        No foods logged yet.
                      </div>
                    )}
                    <div className="p-4 bg-background/50 flex justify-center">
                      <AddFoodDialog mealId={meal.id} date={date} />
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <div className="p-12 border-2 border-dashed border-border rounded-xl text-center bg-card/50">
                <p className="text-muted-foreground font-medium uppercase tracking-widest text-sm">No meals logged for this date.</p>
              </div>
            )}
            
            <AddMealDialog date={date} />
          </div>
        )}
      </div>
    </Layout>
  );
}
