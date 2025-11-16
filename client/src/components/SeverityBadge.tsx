import { Badge } from "@/components/ui/badge";
import { Severity } from "@shared/schema";

interface SeverityBadgeProps {
  severity: Severity;
  testId?: string;
}

export function SeverityBadge({ severity, testId }: SeverityBadgeProps) {
  const variants: Record<Severity, { className: string }> = {
    critical: { className: "bg-destructive/20 text-destructive border-destructive/30" },
    high: { className: "bg-destructive/15 text-destructive border-destructive/25" },
    medium: { className: "bg-accent/20 text-accent border-accent/30" },
    low: { className: "bg-primary/20 text-primary border-primary/30" },
  };

  return (
    <Badge variant="outline" className={variants[severity].className} data-testid={testId}>
      {severity.toUpperCase()}
    </Badge>
  );
}
