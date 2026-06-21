import React, { useMemo } from "react";
import { format, parseISO } from "date-fns";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Cell } from "recharts";
import { Layout } from "@/components/layout";
import { useGetWeeklySummary } from "@workspace/api-client-react";

export function Progress() {
  const { data: weeklyData, isLoading } = useGetWeeklySummary();

  const chartData = useMemo(() => {
    if (!weeklyData) return [];
    
    // Sort chronologically (oldest first)
    const sorted = [...weeklyData].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    return sorted.map(day => ({
      name: format(parseISO(day.date), "EEE"), // Mon, Tue, etc.
      completed: day.count,
      total: day.total,
      isToday: day.date === format(new Date(), "yyyy-MM-dd"),
      date: day.date
    }));
  }, [weeklyData]);

  // Calculate stats
  const currentStreak = useMemo(() => {
    if (!weeklyData) return 0;
    
    const sorted = [...weeklyData].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const todayStr = format(new Date(), "yyyy-MM-dd");
    
    let streak = 0;
    let index = 0;

    // Fast forward to today or yesterday
    if (sorted[0]?.date === todayStr) {
      if (sorted[0].count === sorted[0].total && sorted[0].total > 0) {
        streak++;
      }
      index = 1;
    }

    for (let i = index; i < sorted.length; i++) {
      if (sorted[i].count === sorted[i].total && sorted[i].total > 0) {
        streak++;
      } else {
        break;
      }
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
        <header className="mb-6">
          <h1 className="text-3xl font-black uppercase tracking-tighter text-foreground leading-none">Progress</h1>
          <p className="text-primary font-bold uppercase tracking-widest text-[10px] mt-1">Past 7 Days</p>
        </header>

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
                      tick={{ fontSize: 10, fill: '#6b7280', fontWeight: 'bold' }} 
                      dy={10}
                    />
                    <YAxis 
                      domain={[0, 5]} 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 10, fill: '#6b7280', fontWeight: 'bold' }} 
                      ticks={[0, 1, 2, 3, 4, 5]}
                    />
                    <Bar dataKey="completed" radius={[4, 4, 4, 4]} barSize={32}>
                      {chartData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.isToday ? 'hsl(var(--primary))' : entry.completed === 5 ? 'hsl(var(--success))' : 'hsl(var(--muted-foreground)/0.3)'} 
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
          </>
        )}
      </div>
    </Layout>
  );
}

function StatCard({ title, value, unit, color }: { title: string, value: string, unit: string, color: string }) {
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