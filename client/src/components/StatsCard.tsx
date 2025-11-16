import { Card } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  testId?: string;
}

export function StatsCard({ title, value, icon: Icon, trend, testId }: StatsCardProps) {
  return (
    <Card className="p-6 border-card-border hover-elevate transition-all duration-300" data-testid={testId}>
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1">
          <p className="text-sm text-muted-foreground uppercase tracking-wider">{title}</p>
          <p className="text-3xl font-bold text-foreground" data-testid={`${testId}-value`}>{value}</p>
          {trend && (
            <p className="text-xs text-muted-foreground" data-testid={`${testId}-trend`}>{trend}</p>
          )}
        </div>
        <div className="p-3 rounded-md bg-primary/10 border border-primary/20">
          <Icon className="h-6 w-6 text-primary" />
        </div>
      </div>
    </Card>
  );
}
