import React, { useMemo, useState, useEffect } from "react";
import { format, parseISO } from "date-fns";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Cell, LineChart, Line, CartesianGrid } from "recharts";
import { Download, Trash2, Check } from "lucide-react";
import { Layout } from "@/components/layout";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetWeeklySummary,
  useGetWeightLogs,
  useCreateWeightLog,
  useDeleteWeightLog,
  getGetWeightLogsQueryKey
} from "@workspace/api-client-react";

async function downloadExcel() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const res = await fetch(`${base}/api/export`);
  if (!res.ok) throw new Error("Export failed");
  const data = await res.json() as {
    plan: {
      name: string; time: string; calories: number; protein: number; carbs: number; fat: number;
      items: { name: string; amount: string; unit: string }[];
    }[];
    history: { date: string; meal: string; scheduledTime: string; completedAt: string }[];
    weight: { date: string; weightKg: number; notes: string }[];
  };

  const XLSX = await import("xlsx");

  const wb = XLSX.utils.book_new();

  // Sheet 1: Meal Plan
  const planRows: (string | number)[][] = [
    ["Meal", "Scheduled Time", "Calories (kcal)", "Protein (g)", "Carbs (g)", "Fat (g)", "Food Items"],
  ];
  for (const meal of data.plan) {
    const itemsStr = meal.items.map((i) => `${i.name} ${i.amount}${i.unit}`).join(", ");
    planRows.push([meal.name, meal.time, meal.calories, meal.protein, meal.carbs, meal.fat, itemsStr]);
  }
  const planSheet = XLSX.utils.aoa_to_sheet(planRows);
  planSheet["!cols"] = [{ wch: 18 }, { wch: 14 }, { wch: 16 }, { wch: 13 }, { wch: 11 }, { wch: 9 }, { wch: 60 }];
  XLSX.utils.book_append_sheet(wb, planSheet, "Meal Plan");

  // Sheet 2: Completion History
  const histRows: (string | number)[][] = [
    ["Date", "Meal", "Scheduled Time", "Completed At"],
  ];
  for (const row of data.history) {
    const completedAt = new Date(row.completedAt);
    histRows.push([
      row.date,
      row.meal,
      row.scheduledTime,
      `${completedAt.toLocaleDateString()} ${completedAt.toLocaleTimeString()}`,
    ]);
  }
  const histSheet = XLSX.utils.aoa_to_sheet(histRows);
  histSheet["!cols"] = [{ wch: 12 }, { wch: 18 }, { wch: 14 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, histSheet, "Completion History");

  // Sheet 3: Daily Summary (group history by date)
  const byDate: Record<string, { meals: string[]; count: number }> = {};
  for (const row of data.history) {
    if (!byDate[row.date]) byDate[row.date] = { meals: [], count: 0 };
    byDate[row.date].meals.push(row.meal);
    byDate[row.date].count++;
  }
  const summaryRows: (string | number)[][] = [
    ["Date", "Meals Completed", "Meals Done"],
  ];
  for (const [date, info] of Object.entries(byDate).sort()) {
    summaryRows.push([date, info.count, info.meals.join(", ")]);
  }
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet["!cols"] = [{ wch: 12 }, { wch: 16 }, { wch: 50 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, "Daily Summary");

  // Sheet 4: Weight History
  const weightRows: (string | number)[][] = [
    ["Date", "Weight (kg)", "Notes"],
  ];
  for (const row of data.weight) {
    weightRows.push([row.date, row.weightKg, row.notes]);
  }
  const weightSheet = XLSX.utils.aoa_to_sheet(weightRows);
  weightSheet["!cols"] = [{ wch: 12 }, { wch: 12 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, weightSheet, "Weight History");

  XLSX.writeFile(wb, `bulkmate-export-${format(new Date(), "yyyy-MM-dd")}.xlsx`);
}

export function Progress() {
  const queryClient = useQueryClient();
  const { data: weeklyData, isLoading: isLoadingWeekly } = useGetWeeklySummary();
  const { data: weightLogs, isLoading: isLoadingWeight } = useGetWeightLogs();
  
  const createWeightLog = useCreateWeightLog();
  const deleteWeightLog = useDeleteWeightLog();

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const handleExport = async () => {
    setExporting(true);
    setExportError("");
    try {
      await downloadExcel();
    } catch {
      setExportError("Export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const chartData = useMemo(() => {
    if (!weeklyData) return [];
    const sorted = [...weeklyData].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return sorted.map((day) => ({
      name: format(parseISO(day.date), "EEE"),
      completed: day.count,
      total: day.total,
      isToday: day.date === format(new Date(), "yyyy-MM-dd"),
      date: day.date,
    }));
  }, [weeklyData]);

  const currentStreak = useMemo(() => {
    if (!weeklyData) return 0;
    const sorted = [...weeklyData].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const todayStr = format(new Date(), "yyyy-MM-dd");
    let streak = 0;
    let index = 0;
    if (sorted[0]?.date === todayStr) {
      if (sorted[0].count === sorted[0].total && sorted[0].total > 0) streak++;
      index = 1;
    }
    for (let i = index; i < sorted.length; i++) {
      if (sorted[i].count === sorted[i].total && sorted[i].total > 0) streak++;
      else break;
    }
    return streak;
  }, [weeklyData]);

  const averageMeals = useMemo(() => {
    if (!weeklyData || weeklyData.length === 0) return 0;
    const total = weeklyData.reduce((sum, day) => sum + day.count, 0);
    return (total / weeklyData.length).toFixed(1);
  }, [weeklyData]);

  // Weight Log State
  const [weightInput, setWeightInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [saveConfirmation, setSaveConfirmation] = useState(false);
  
  const todayStr = format(new Date(), "yyyy-MM-dd");
  
  const todayLog = useMemo(() => {
    return weightLogs?.find(log => log.date === todayStr);
  }, [weightLogs, todayStr]);

  useEffect(() => {
    if (todayLog) {
      setWeightInput(todayLog.weightKg.toString());
      setNotesInput(todayLog.notes || "");
    }
  }, [todayLog]);

  const handleSaveWeight = () => {
    if (!weightInput) return;
    createWeightLog.mutate(
      { data: { date: todayStr, weightKg: Number(weightInput), notes: notesInput || undefined } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetWeightLogsQueryKey() });
          setSaveConfirmation(true);
          setTimeout(() => setSaveConfirmation(false), 2000);
        }
      }
    );
  };

  const handleDeleteWeight = (id: number) => {
    deleteWeightLog.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWeightLogsQueryKey() });
      }
    });
  };

  const weightChartData = useMemo(() => {
    if (!weightLogs) return [];
    return [...weightLogs]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map(log => ({
        ...log,
        dateLabel: format(parseISO(log.date), "MMM d")
      }));
  }, [weightLogs]);

  const weightStats = useMemo(() => {
    if (!weightChartData.length) return null;
    const first = weightChartData[0];
    const last = weightChartData[weightChartData.length - 1];
    const diff = last.weightKg - first.weightKg;
    return {
      current: last.weightKg.toFixed(1),
      change: diff > 0 ? `+${diff.toFixed(1)} kg` : `${diff.toFixed(1)} kg`,
      isPositive: diff > 0,
      isZero: diff === 0,
      count: weightChartData.length
    };
  }, [weightChartData]);

  const isLoading = isLoadingWeekly || isLoadingWeight;

  return (
    <Layout>
      <div className="p-4 space-y-6">
        <header className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-tighter text-foreground leading-none">Progress</h1>
            <p className="text-primary font-bold uppercase tracking-widest text-[10px] mt-1">Past 7 Days</p>
          </div>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center gap-2 bg-card border border-card-border rounded-xl px-3 py-2 text-[11px] font-black uppercase tracking-widest text-foreground active:scale-95 transition-transform disabled:opacity-50"
          >
            <Download size={14} className={exporting ? "animate-bounce" : ""} />
            {exporting ? "Exporting..." : "Export"}
          </button>
        </header>

        {exportError && (
          <p className="text-[11px] font-bold text-red-400 uppercase tracking-widest -mt-4">{exportError}</p>
        )}

        {isLoading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-[250px] bg-card rounded-2xl" />
            <div className="grid grid-cols-2 gap-4">
              <div className="h-24 bg-card rounded-2xl" />
              <div className="h-24 bg-card rounded-2xl" />
            </div>
            <div className="h-32 bg-card rounded-2xl" />
            <div className="h-[300px] bg-card rounded-2xl" />
          </div>
        ) : (
          <>
            <section className="bg-card rounded-2xl border border-card-border p-5">
              <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-6">Meals Completed</h2>
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: "#6b7280", fontWeight: "bold" }}
                      dy={10}
                    />
                    <YAxis
                      domain={[0, 5]}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: "#6b7280", fontWeight: "bold" }}
                      ticks={[0, 1, 2, 3, 4, 5]}
                    />
                    <Bar dataKey="completed" radius={[4, 4, 4, 4]} barSize={32}>
                      {chartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            entry.isToday
                              ? "hsl(var(--primary))"
                              : entry.completed === 5
                              ? "hsl(var(--success))"
                              : "hsl(var(--muted-foreground)/0.3)"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-4">
              <StatCard title="Current Streak" value={currentStreak.toString()} unit="DAYS" color="text-primary" />
              <StatCard title="Daily Avg" value={averageMeals.toString()} unit="MEALS" color="text-success" />
            </div>
            
            {/* Weight Logging Section */}
            <section className="bg-card rounded-2xl border border-card-border p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Log Today's Weight</h2>
                {saveConfirmation && (
                  <span className="flex items-center gap-1 text-[10px] font-bold text-success uppercase tracking-widest animate-in fade-in zoom-in">
                    <Check size={12} /> Saved
                  </span>
                )}
              </div>
              <div className="flex gap-2 mb-2">
                <input
                  type="number"
                  step="0.1"
                  placeholder="78.5"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="bg-background border border-card-border rounded-xl px-3 py-2 text-sm font-bold text-foreground w-24 focus:outline-none focus:border-primary"
                />
                <input
                  type="text"
                  placeholder="Notes (optional)"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  className="bg-background border border-card-border rounded-xl px-3 py-2 text-sm font-medium text-foreground flex-1 focus:outline-none focus:border-primary"
                />
              </div>
              <button
                onClick={handleSaveWeight}
                disabled={!weightInput || createWeightLog.isPending}
                className="w-full flex items-center justify-center gap-2 bg-primary text-black font-black uppercase tracking-widest text-[12px] rounded-xl py-2 mt-3 active:scale-95 transition-transform disabled:opacity-50"
              >
                {createWeightLog.isPending ? "Saving..." : todayLog ? "Update Weight" : "Log Weight"}
              </button>
            </section>

            {/* Weight Trend Section */}
            <section className="bg-card rounded-2xl border border-card-border p-5">
              <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-6">Weight Trend</h2>
              
              {weightChartData.length < 2 ? (
                <div className="h-[200px] flex items-center justify-center border-2 border-dashed border-card-border rounded-xl">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest text-center px-4">
                    Log your weight daily to see your trend
                  </p>
                </div>
              ) : (
                <div className="h-[200px] w-full mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weightChartData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                      <XAxis
                        dataKey="dateLabel"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fill: "#6b7280", fontWeight: "bold" }}
                        dy={10}
                      />
                      <YAxis
                        domain={['auto', 'auto']}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fill: "#6b7280", fontWeight: "bold" }}
                      />
                      <Line
                        type="monotone"
                        dataKey="weightKg"
                        stroke="#f97316"
                        strokeWidth={3}
                        dot={{ fill: "#f97316", r: 4, strokeWidth: 0 }}
                        activeDot={{ r: 6, fill: "#f97316", stroke: "#fff", strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {weightStats && (
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-background rounded-lg p-2 flex flex-col items-center justify-center border border-card-border">
                    <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest mb-1">Current</span>
                    <span className="text-sm font-black font-mono text-foreground">{weightStats.current}</span>
                  </div>
                  <div className="bg-background rounded-lg p-2 flex flex-col items-center justify-center border border-card-border">
                    <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest mb-1">Change</span>
                    <span className={`text-sm font-black font-mono ${weightStats.isZero ? 'text-muted-foreground' : weightStats.isPositive ? 'text-red-500' : 'text-success'}`}>
                      {weightStats.change}
                    </span>
                  </div>
                  <div className="bg-background rounded-lg p-2 flex flex-col items-center justify-center border border-card-border">
                    <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest mb-1">Entries</span>
                    <span className="text-sm font-black font-mono text-foreground">{weightStats.count}</span>
                  </div>
                </div>
              )}
            </section>

            {/* Weight History */}
            {weightChartData.length > 0 && (
              <section className="bg-card rounded-2xl border border-card-border p-4">
                <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-4">History</h2>
                <div className="space-y-2">
                  {[...weightChartData].reverse().map((log) => (
                    <div key={log.id} className="flex items-center justify-between p-3 rounded-xl bg-background border border-card-border">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-black font-mono text-foreground">{log.weightKg.toFixed(1)} kg</span>
                          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{log.dateLabel}</span>
                        </div>
                        {log.notes && (
                          <p className="text-[11px] text-muted-foreground">{log.notes}</p>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteWeight(log.id)}
                        disabled={deleteWeightLog.isPending}
                        className="text-muted-foreground hover:text-red-500 active:scale-95 transition-all p-2"
                        aria-label="Delete log"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="bg-card rounded-2xl border border-card-border p-4">
              <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2">Export Data</h2>
              <p className="text-[11px] text-muted-foreground leading-relaxed mb-3">
                Download your full meal plan, completion history, and daily summaries as an Excel file (.xlsx) with 3 sheets.
              </p>
              <button
                onClick={handleExport}
                disabled={exporting}
                className="w-full flex items-center justify-center gap-2 bg-primary text-black font-black uppercase tracking-widest text-[12px] rounded-xl py-3 active:scale-95 transition-transform disabled:opacity-50"
              >
                <Download size={15} />
                {exporting ? "Generating..." : "Download Excel"}
              </button>
              {exportError && (
                <p className="text-[11px] font-bold text-red-400 uppercase tracking-widest mt-2 text-center">{exportError}</p>
              )}
            </section>
          </>
        )}
      </div>
    </Layout>
  );
}

function StatCard({ title, value, unit, color }: { title: string; value: string; unit: string; color: string }) {
  return (
    <div className="bg-card rounded-2xl border border-card-border p-4 flex flex-col justify-between h-28">
      <h3 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-tight w-2/3">{title}</h3>
      <div className="flex items-baseline gap-1 mt-auto">
        <span className={`text-4xl font-black font-mono leading-none tracking-tighter ${color}`}>{value}</span>
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{unit}</span>
      </div>
    </div>
  );
}