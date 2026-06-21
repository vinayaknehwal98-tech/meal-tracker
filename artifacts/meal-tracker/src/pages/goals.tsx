import React, { useEffect } from "react";
import { Layout } from "@/components/layout";
import { useGetGoals, useSetGoals, getGetGoalsQueryKey } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const goalsSchema = z.object({
  calories: z.coerce.number().min(1000).max(10000),
  protein: z.coerce.number().min(0).max(1000),
  carbs: z.coerce.number().min(0).max(1000),
  fat: z.coerce.number().min(0).max(1000),
});

type GoalsForm = z.infer<typeof goalsSchema>;

export function Goals() {
  const { data: goals, isLoading } = useGetGoals();
  const setGoals = useSetGoals();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<GoalsForm>({
    resolver: zodResolver(goalsSchema),
    defaultValues: {
      calories: 3000,
      protein: 200,
      carbs: 400,
      fat: 100,
    }
  });

  useEffect(() => {
    if (goals) {
      form.reset({
        calories: goals.calories,
        protein: goals.protein,
        carbs: goals.carbs,
        fat: goals.fat,
      });
    }
  }, [goals, form]);

  const onSubmit = (data: GoalsForm) => {
    setGoals.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() });
        toast({ title: "Goals updated", description: "Your macro targets have been saved." });
      }
    });
  };

  return (
    <Layout>
      <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-6">
        <header>
          <h2 className="text-3xl font-black uppercase tracking-tight text-foreground">Target Macros</h2>
          <p className="text-muted-foreground font-medium uppercase tracking-widest text-xs mt-1">Define your surplus</p>
        </header>

        <Card className="p-6 bg-card border-border">
          {isLoading ? (
            <div className="space-y-4">
              <div className="h-10 bg-secondary rounded animate-pulse w-full"></div>
              <div className="h-10 bg-secondary rounded animate-pulse w-full"></div>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="calories"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="uppercase font-bold tracking-wider text-xs">Daily Calories</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} className="font-mono text-lg h-12 bg-background" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="protein"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="uppercase font-bold tracking-wider text-xs text-blue-500">Protein (g)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} className="font-mono text-lg h-12 bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="carbs"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="uppercase font-bold tracking-wider text-xs text-amber-500">Carbs (g)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} className="font-mono text-lg h-12 bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="fat"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="uppercase font-bold tracking-wider text-xs text-red-500">Fat (g)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} className="font-mono text-lg h-12 bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <Button type="submit" className="w-full font-bold uppercase tracking-widest py-6" disabled={setGoals.isPending}>
                  {setGoals.isPending ? "Saving..." : "Save Targets"}
                </Button>
              </form>
            </Form>
          )}
        </Card>
      </div>
    </Layout>
  );
}
