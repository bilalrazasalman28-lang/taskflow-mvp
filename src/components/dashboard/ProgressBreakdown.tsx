import { cn } from "@/lib/utils";

interface BreakdownItem {
  label: string;
  count: number;
  barClass: string;
}

interface ProgressBreakdownProps {
  title: string;
  subtitle: string;
  total: number;
  items: BreakdownItem[];
}

export function ProgressBreakdown({ title, subtitle, total, items }: ProgressBreakdownProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <span className="text-xs text-slate-500">{subtitle}</span>
      </div>

      <div className="mt-5 space-y-4">
        {items.map((item) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          return (
            <div key={item.label}>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{item.label}</span>
                <span className="tabular-nums text-slate-500">
                  {item.count} <span className="text-slate-400">({pct}%)</span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={cn("h-full rounded-full transition-all duration-300", item.barClass)}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
