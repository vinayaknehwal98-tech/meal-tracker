import React, { useEffect, useState } from "react";
import { useGetMealPlan, useGetCompletions } from "@workspace/api-client-react";
import { format } from "date-fns";

export function NotificationsManager() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  
  const today = format(new Date(), "yyyy-MM-dd");
  const { data: meals } = useGetMealPlan();
  const { data: completions } = useGetCompletions({ date: today });

  useEffect(() => {
    if (!("Notification" in window)) return;
    setPermission(Notification.permission);
  }, []);

  const requestPermission = async () => {
    if (!("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setPermission(perm);
  };

  useEffect(() => {
    if (permission !== "granted" || !meals) return;

    const checkAndNotify = () => {
      const now = new Date();
      const currentHours = now.getHours().toString().padStart(2, '0');
      const currentMinutes = now.getMinutes().toString().padStart(2, '0');
      const currentTime = `${currentHours}:${currentMinutes}`;
      
      const notifiedKey = `notified_${today}`;
      const notifiedStr = localStorage.getItem(notifiedKey);
      let notifiedIds: number[] = [];
      try {
        if (notifiedStr) notifiedIds = JSON.parse(notifiedStr);
      } catch (e) {}

      meals.forEach(meal => {
        if (completions?.find(c => c.templateId === meal.id)) return;
        
        if (meal.time === currentTime && !notifiedIds.includes(meal.id)) {
          new Notification("Meal Reminder", {
            body: `It's time for ${meal.name}!`,
            icon: "/favicon.svg"
          });
          
          notifiedIds.push(meal.id);
          localStorage.setItem(notifiedKey, JSON.stringify(notifiedIds));
        }
      });
    };

    // Check every 60 seconds
    checkAndNotify(); // Check immediately
    const interval = setInterval(checkAndNotify, 60000);
    return () => clearInterval(interval);
  }, [permission, meals, completions, today]);

  if (permission === "default" || permission === "denied") {
    return (
      <div className="bg-primary/10 border-b border-primary/20 p-3 flex items-center justify-between z-10 sticky top-0">
        <div className="text-xs font-bold text-primary">Enable reminders to never miss a meal.</div>
        <button 
          onClick={requestPermission}
          className="bg-primary text-primary-foreground text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full"
        >
          Enable
        </button>
      </div>
    );
  }

  return null;
}