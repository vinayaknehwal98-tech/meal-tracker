import React, { useEffect, useState } from "react";
import { Drawer } from "vaul";
import { X, Plus, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  MealTemplate, 
  useUpdateMealTemplate,
  getGetMealPlanQueryKey,
  FoodItemInput
} from "@workspace/api-client-react";

interface EditSheetProps {
  meal: MealTemplate;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditSheet({ meal, open, onOpenChange }: EditSheetProps) {
  const queryClient = useQueryClient();
  const updateMeal = useUpdateMealTemplate();

  const [name, setName] = useState(meal.name);
  const [time, setTime] = useState(meal.time);
  const [calories, setCalories] = useState(meal.calories.toString());
  const [protein, setProtein] = useState(meal.protein.toString());
  const [carbs, setCarbs] = useState(meal.carbs.toString());
  const [fat, setFat] = useState(meal.fat.toString());
  const [items, setItems] = useState<FoodItemInput[]>(
    meal.items ? meal.items.map(i => ({ name: i.name, amount: i.amount, unit: i.unit })) : []
  );

  useEffect(() => {
    if (open) {
      setName(meal.name);
      setTime(meal.time);
      setCalories(meal.calories.toString());
      setProtein(meal.protein.toString());
      setCarbs(meal.carbs.toString());
      setFat(meal.fat.toString());
      setItems(meal.items ? meal.items.map(i => ({ name: i.name, amount: i.amount, unit: i.unit })) : []);
    }
  }, [open, meal]);

  const handleSave = () => {
    updateMeal.mutate(
      { 
        id: meal.id, 
        data: { 
          name, 
          time, 
          calories: Number(calories) || 0,
          protein: Number(protein) || 0,
          carbs: Number(carbs) || 0,
          fat: Number(fat) || 0,
          items: items.filter(i => i.name.trim() !== "")
        } 
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMealPlanQueryKey() });
          onOpenChange(false);
        }
      }
    );
  };

  const addItem = () => {
    setItems([...items, { name: "", amount: "", unit: "" }]);
  };

  const updateItem = (index: number, field: keyof FoodItemInput, value: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50" />
        <Drawer.Content className="bg-card flex flex-col rounded-t-[2rem] mt-24 fixed bottom-0 left-0 right-0 z-50 max-h-[90vh] max-w-[430px] mx-auto border-t border-border focus:outline-none">
          <div className="p-4 bg-card rounded-t-[2rem] flex-1 overflow-y-auto">
            <div className="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-muted-foreground/30 mb-6" />
            
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black uppercase tracking-tighter">Edit Meal</h2>
              <button onClick={() => onOpenChange(false)} className="p-2 bg-secondary rounded-full text-muted-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Name</label>
                  <input 
                    type="text" 
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                    className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm font-bold focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Time (HH:MM)</label>
                  <input 
                    type="text" 
                    value={time} 
                    onChange={e => setTime(e.target.value)} 
                    placeholder="09:00"
                    className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm font-bold font-mono focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Calories</label>
                <input 
                  type="number" 
                  value={calories} 
                  onChange={e => setCalories(e.target.value)} 
                  className="w-full bg-input border border-border rounded-lg px-3 py-2 text-lg font-black text-primary font-mono focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Protein</label>
                  <input 
                    type="number" 
                    value={protein} 
                    onChange={e => setProtein(e.target.value)} 
                    className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm font-bold font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Carbs</label>
                  <input 
                    type="number" 
                    value={carbs} 
                    onChange={e => setCarbs(e.target.value)} 
                    className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm font-bold font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-red-500 uppercase tracking-widest">Fat</label>
                  <input 
                    type="number" 
                    value={fat} 
                    onChange={e => setFat(e.target.value)} 
                    className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm font-bold font-mono focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div className="pt-4 pb-2 border-t border-border">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Food Items</h3>
                  <button onClick={addItem} className="text-primary p-1 rounded hover:bg-primary/10">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="space-y-3">
                  {items.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center bg-background p-2 rounded-xl border border-border">
                      <div className="flex-1 space-y-2">
                        <input 
                          type="text" 
                          value={item.name} 
                          onChange={e => updateItem(index, 'name', e.target.value)}
                          placeholder="Food name"
                          className="w-full bg-transparent text-sm font-bold focus:outline-none placeholder:text-muted-foreground/50"
                        />
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            value={item.amount} 
                            onChange={e => updateItem(index, 'amount', e.target.value)}
                            placeholder="Amt"
                            className="w-1/2 bg-input rounded px-2 py-1 text-xs font-mono focus:outline-none"
                          />
                          <input 
                            type="text" 
                            value={item.unit} 
                            onChange={e => updateItem(index, 'unit', e.target.value)}
                            placeholder="Unit"
                            className="w-1/2 bg-input rounded px-2 py-1 text-xs focus:outline-none"
                          />
                        </div>
                      </div>
                      <button onClick={() => removeItem(index)} className="p-2 text-destructive/70 hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {items.length === 0 && (
                    <div className="text-center py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">
                      No items
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-8 mb-4">
              <button 
                onClick={handleSave}
                disabled={updateMeal.isPending}
                className="w-full bg-primary text-primary-foreground font-black text-sm uppercase tracking-widest py-4 rounded-xl disabled:opacity-50"
              >
                {updateMeal.isPending ? "Saving..." : "Save Meal"}
              </button>
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}