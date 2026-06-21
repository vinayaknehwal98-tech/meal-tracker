import React from "react";
import { Layout } from "@/components/layout";
import { useGetWeeklySummary } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { formatDateDisplay } from "@/lib/date-utils";

export function Progress() {
  const { data: breakdown, isLoading } = useGetWeeklySummary();

  const chartData = breakdown?.map(day => ({
    ...day,
    displayDate: formatDateDisplay(day.date),
  })) || [];

  return (
    <Layout>
      <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6">
        <header>
          <h2 className="text-3xl font-black uppercase tracking-tight text-foreground">Weekly Progress</h2>
          <p className="text-muted-foreground font-medium uppercase tracking-widest text-xs mt-1">Consistency is key</p>
        </header>

        {isLoading ? (
          <Skeleton className="h-[400px] rounded-xl" />
        ) : chartData.length > 0 ? (
          <Card className="p-4 md:p-6 border-border bg-card">
            <h3 className="text-sm font-bold uppercase tracking-wider mb-6">Calories Over 7 Days</h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="displayDate" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))" }}
                    itemStyle={{ color: "hsl(var(--foreground))" }}
                  />
                  <Bar dataKey="totalCalories" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        ) : (
          <div className="p-8 border border-border rounded-xl text-center bg-card">
            <p className="text-muted-foreground">No data available for the past week.</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
