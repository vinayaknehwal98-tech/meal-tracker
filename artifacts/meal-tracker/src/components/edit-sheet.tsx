import React, { useEffect, useState } from "react";
import { Drawer } from "vaul";
import { X, Plus, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  MealTemplate,
  useUpdateMealTemplate,
  getGetMealPlanQueryKey,
  FoodItemInput,
} from "@workspace/api-client-react";

interface EditSheetProps {
  meal: MealTemplate;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function to12h(time24: string): { hour: string; minute: string; period: "AM" | "PM" } {
  const [h, m] = time24.split(":").map(Number);
  const period: "AM" | "PM" = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return { hour: String(hour12), minute: String(m).padStart(2, "0"), period };
}

function to24h(hour: string, minute: string, period: "AM" | "PM"): string {
  let h = Number(hour) % 12;
  if (period === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${minute.padStart(2, "0")}`;
}

export function EditSheet({ meal, open, onOpenChange }: EditSheetProps) {
  const queryClient = useQueryClient();
  const updateMeal = useUpdateMealTemplate();

  const [name, setName] = useState(meal.name);
  const [hour, setHour] = useState("9");
  const [minute, setMinute] = useState("00");
  const [period, setPeriod] = useState<"AM" | "PM">("AM");
  const [calories, setCalories] = useState(meal.calories.toString());
  const [protein, setProtein] = useState(meal.protein.toString());
  const [carbs, setCarbs] = useState(meal.carbs.toString());
  const [fat, setFat] = useState(meal.fat.toString());
  const [items, setItems] = useState<FoodItemInput[]>(
    meal.items ? meal.items.map((i) => ({ name: i.name, amount: i.amount, unit: i.unit })) : []
  );

  useEffect(() => {
    if (open) {
      setName(meal.name);
      const parsed = to12h(meal.time);
      setHour(parsed.hour);
      setMinute(parsed.minute);
      setPeriod(parsed.period);
      setCalories(meal.calories.toString());
      setProtein(meal.protein.toString());
      setCarbs(meal.carbs.toString());
      setFat(meal.fat.toString());
      setItems(meal.items ? meal.items.map((i) => ({ name: i.name, amount: i.amount, unit: i.unit })) : []);
    }
  }, [open, meal]);

  const handleSave = () => {
    const time = to24h(hour, minute, period);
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
          items: items.filter((i) => i.name.trim() !== ""),
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMealPlanQueryKey() });
          onOpenChange(false);
        },
      }
    );
  };

  const addItem = () => setItems([...items, { name: "", amount: "", unit: "" }]);

  const updateItem = (index: number, field: keyof FoodItemInput, value: string) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  };

  const removeItem = (index: number) => setItems(items.filter((_, i) => i !== index));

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
              {/* Name */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm font-bold focus:outline-none focus:border-primary"
                />
              </div>

              {/* Time with AM/PM */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Time</label>
                <div className="flex items-center gap-2">
                  {/* Hour */}
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={hour}
                    onChange={(e) => {
                      const v = Math.max(1, Math.min(12, Number(e.target.value)));
                      setHour(String(v));
                    }}
                    className="w-16 bg-input border border-border rounded-lg px-3 py-2 text-sm font-black font-mono text-center focus:outline-none focus:border-primary"
                  />
                  <span className="text-lg font-black text-muted-foreground">:</span>
                  {/* Minute */}
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={minute}
                    onChange={(e) => {
                      const v = Math.max(0, Math.min(59, Number(e.target.value)));
                      setMinute(String(v).padStart(2, "0"));
                    }}
                    className="w-16 bg-input border border-border rounded-lg px-3 py-2 text-sm font-black font-mono text-center focus:outline-none focus:border-primary"
                  />
                  {/* AM/PM toggle */}
                  <div className="flex rounded-lg overflow-hidden border border-border ml-1">
                    <button
                      type="button"
                      onClick={() => setPeriod("AM")}
                      className={`px-3 py-2 text-[11px] font-black uppercase tracking-widest transition-colors ${
                        period === "AM"
                          ? "bg-primary text-black"
                          : "bg-input text-muted-foreground"
                      }`}
                    >
                      AM
                    </button>
                    <button
                      type="button"
                      onClick={() => setPeriod("PM")}
                      className={`px-3 py-2 text-[11px] font-black uppercase tracking-widest transition-colors ${
                        period === "PM"
                          ? "bg-primary text-black"
                          : "bg-input text-muted-foreground"
                      }`}
                    >
                      PM
                    </button>
                  </div>
                </div>
              </div>

              {/* Calories */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Calories</label>
                <input
                  type="number"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  className="w-full bg-input border border-border rounded-lg px-3 py-2 text-lg font-black text-primary font-mono focus:outline-none focus:border-primary"
                />
              </div>

              {/* Macros */}
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Protein</label>
                  <input
                    type="number"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm font-bold font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Carbs</label>
                  <input
                    type="number"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm font-bold font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-red-500 uppercase tracking-widest">Fat</label>
                  <input
                    type="number"
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm font-bold font-mono focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              {/* Food Items */}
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
                          onChange={(e) => updateItem(index, "name", e.target.value)}
                          placeholder="Food name"
                          className="w-full bg-transparent text-sm font-bold focus:outline-none placeholder:text-muted-foreground/50"
                        />
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={item.amount}
                            onChange={(e) => updateItem(index, "amount", e.target.value)}
                            placeholder="Amt"
                            className="w-1/2 bg-input rounded px-2 py-1 text-xs font-mono focus:outline-none"
                          />
                          <input
                            type="text"
                            value={item.unit}
                            onChange={(e) => updateItem(index, "unit", e.target.value)}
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
                className="w-full bg-primary text-black font-black text-sm uppercase tracking-widest py-4 rounded-xl disabled:opacity-50"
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
