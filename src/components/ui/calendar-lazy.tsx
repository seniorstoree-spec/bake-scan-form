import { lazy } from "react";
import type { CalendarProps } from "@/components/ui/calendar";

// react-day-picker is only needed once a date field is tapped, so it loads then.
const Calendar = lazy(async () => {
  const mod = await import("@/components/ui/calendar");
  return { default: mod.Calendar as React.ComponentType<CalendarProps> };
});

export { Calendar };
