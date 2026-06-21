import React, { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Cell } from "recharts";
import { Download } from "lucide-react";
import { Layout } from "@/components/layout";
import { useGetWeeklySummary } from "@workspace/api-client-react";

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

  XLSX.writeFile(wb, `bulkmate-export-${format(new Date(), "yyyy-MM-dd")}.xlsx`);
}

export function Progress() {
  const { data: weeklyData, isLoading } = useGetWeeklySummary();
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
