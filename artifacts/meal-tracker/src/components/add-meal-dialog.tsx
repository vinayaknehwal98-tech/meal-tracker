import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateMeal, getGetMealsQueryKey, getGetDailySummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus } from "lucide-react";

export function AddMealDialog({ date }: { date: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Breakfast");
  const createMeal = useCreateMeal();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleCreate = () => {
    createMeal.mutate({ data: { name, date } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMealsQueryKey({ date }) });
        queryClient.invalidateQueries({ queryKey: getGetDailySummaryQueryKey({ date }) });
        setOpen(false);
        toast({ title: "Meal added", description: `${name} has been added to your log.` });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="border-dashed border-2 uppercase font-bold tracking-wider w-full h-14">
          <Plus className="w-4 h-4 mr-2" /> Add Meal
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-card">
        <DialogHeader>
          <DialogTitle className="uppercase font-black tracking-tight text-xl">Create Meal</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label className="uppercase text-xs font-bold text-muted-foreground tracking-wider">Meal Name</Label>
            <Select value={name} onValueChange={setName}>
              <SelectTrigger className="font-medium h-12 bg-background border-border">
                <SelectValue placeholder="Select a meal" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Breakfast">Breakfast</SelectItem>
                <SelectItem value="Lunch">Lunch</SelectItem>
                <SelectItem value="Dinner">Dinner</SelectItem>
                <SelectItem value="Snack">Snack</SelectItem>
                <SelectItem value="Pre-Workout">Pre-Workout</SelectItem>
                <SelectItem value="Post-Workout">Post-Workout</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleCreate} disabled={createMeal.isPending} className="w-full h-12 font-bold uppercase tracking-widest mt-4">
            {createMeal.isPending ? "Adding..." : "Add Meal"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
