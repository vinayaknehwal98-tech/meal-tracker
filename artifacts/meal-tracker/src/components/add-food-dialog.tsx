import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAddFoodToMeal, getGetMealsQueryKey, getGetDailySummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const PRESETS = [
  { name: "Chicken Breast", servingSize: 100, unit: "g", calories: 165, protein: 31, carbs: 0, fat: 3.6 },
  { name: "White Rice (Cooked)", servingSize: 100, unit: "g", calories: 130, protein: 2.7, carbs: 28, fat: 0.3 },
  { name: "Oats", servingSize: 50, unit: "g", calories: 189, protein: 6.6, carbs: 33, fat: 3.4 },
  { name: "Whole Eggs", servingSize: 2, unit: "large", calories: 156, protein: 12, carbs: 1.2, fat: 10.6 },
  { name: "Whey Protein", servingSize: 30, unit: "g", calories: 115, protein: 24, carbs: 2, fat: 1.5 },
];

export function AddFoodDialog({ mealId, date }: { mealId: number, date: string }) {
  const [open, setOpen] = useState(false);
  const addFood = useAddFoodToMeal();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [customFood, setCustomFood] = useState({
    name: "", servingSize: 100, unit: "g", calories: 0, protein: 0, carbs: 0, fat: 0
  });

  const handleAddPreset = (food: typeof PRESETS[0]) => {
    addFood.mutate({ id: mealId, data: food }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMealsQueryKey({ date }) });
        queryClient.invalidateQueries({ queryKey: getGetDailySummaryQueryKey({ date }) });
        setOpen(false);
        toast({ title: "Food added", description: `${food.name} has been added.` });
      }
    });
  };

  const handleAddCustom = () => {
    addFood.mutate({ id: mealId, data: customFood }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMealsQueryKey({ date }) });
        queryClient.invalidateQueries({ queryKey: getGetDailySummaryQueryKey({ date }) });
        setOpen(false);
        toast({ title: "Food added", description: `${customFood.name} has been added.` });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm" className="font-bold text-xs uppercase tracking-wider">
          <Plus className="w-3 h-3 mr-1" /> Add Food
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-card">
        <DialogHeader>
          <DialogTitle className="uppercase font-black tracking-tight text-xl">Log Food</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="presets" className="mt-2">
          <TabsList className="w-full">
            <TabsTrigger value="presets" className="flex-1 uppercase font-bold text-xs tracking-wider">Presets</TabsTrigger>
            <TabsTrigger value="custom" className="flex-1 uppercase font-bold text-xs tracking-wider">Custom</TabsTrigger>
          </TabsList>
          
          <TabsContent value="presets" className="mt-4 space-y-2 max-h-[300px] overflow-y-auto pr-2">
            {PRESETS.map((preset, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 border border-border rounded-md bg-background hover:border-primary transition-colors cursor-pointer group" onClick={() => handleAddPreset(preset)}>
                <div>
                  <div className="font-bold">{preset.name}</div>
                  <div className="text-xs text-muted-foreground">{preset.servingSize}{preset.unit}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold text-primary group-hover:text-primary">{preset.calories} <span className="text-[10px] text-muted-foreground">kcal</span></div>
                  <div className="text-xs font-mono text-muted-foreground">{preset.protein}P {preset.carbs}C {preset.fat}F</div>
                </div>
              </div>
            ))}
          </TabsContent>
          
          <TabsContent value="custom" className="mt-4 space-y-4">
            <div className="space-y-2">
              <Label className="uppercase text-[10px] font-bold tracking-wider text-muted-foreground">Food Name</Label>
              <Input placeholder="e.g. Avocado Toast" value={customFood.name} onChange={(e) => setCustomFood({ ...customFood, name: e.target.value })} className="bg-background" />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="uppercase text-[10px] font-bold tracking-wider text-muted-foreground">Serving Size</Label>
                <Input type="number" value={customFood.servingSize} onChange={(e) => setCustomFood({ ...customFood, servingSize: Number(e.target.value) })} className="bg-background font-mono" />
              </div>
              <div className="space-y-2">
                <Label className="uppercase text-[10px] font-bold tracking-wider text-muted-foreground">Unit</Label>
                <Input value={customFood.unit} onChange={(e) => setCustomFood({ ...customFood, unit: e.target.value })} className="bg-background" />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="uppercase text-[10px] font-bold tracking-wider text-primary">Calories (kcal)</Label>
              <Input type="number" value={customFood.calories} onChange={(e) => setCustomFood({ ...customFood, calories: Number(e.target.value) })} className="bg-background font-mono border-primary/50" />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-2">
                <Label className="uppercase text-[10px] font-bold tracking-wider text-blue-500">Protein (g)</Label>
                <Input type="number" value={customFood.protein} onChange={(e) => setCustomFood({ ...customFood, protein: Number(e.target.value) })} className="bg-background font-mono border-blue-500/50" />
              </div>
              <div className="space-y-2">
                <Label className="uppercase text-[10px] font-bold tracking-wider text-amber-500">Carbs (g)</Label>
                <Input type="number" value={customFood.carbs} onChange={(e) => setCustomFood({ ...customFood, carbs: Number(e.target.value) })} className="bg-background font-mono border-amber-500/50" />
              </div>
              <div className="space-y-2">
                <Label className="uppercase text-[10px] font-bold tracking-wider text-red-500">Fat (g)</Label>
                <Input type="number" value={customFood.fat} onChange={(e) => setCustomFood({ ...customFood, fat: Number(e.target.value) })} className="bg-background font-mono border-red-500/50" />
              </div>
            </div>

            <Button onClick={handleAddCustom} disabled={addFood.isPending || !customFood.name} className="w-full font-bold uppercase tracking-widest mt-4">
              {addFood.isPending ? "Adding..." : "Add Food"}
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
