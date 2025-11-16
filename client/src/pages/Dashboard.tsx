import { useQuery } from "@tanstack/react-query";
import { StatsCard } from "@/components/StatsCard";
import { Card } from "@/components/ui/card";
import { Investigation } from "@shared/schema";
import { FileText, AlertTriangle, FileCheck, Clock } from "lucide-react";
import { SeverityBadge } from "@/components/SeverityBadge";
import { format } from "date-fns";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: investigations, isLoading } = useQuery<Investigation[]>({
    queryKey: ["/api/investigations"],
  });

  const stats = {
    total: investigations?.length || 0,
    critical: investigations?.filter((i) => i.severity === "critical").length || 0,
    completed: investigations?.filter((i) => i.status === "completed").length || 0,
    recent: investigations?.[0]?.createdAt
      ? format(new Date(investigations[0].createdAt), "MMM d, HH:mm")
      : "N/A",
  };

  const recentInvestigations = investigations?.slice(0, 5) || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
          Dashboard
        </h1>
        <p className="text-muted-foreground">
          Monitor your cloud security investigations and threat analysis
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Active Cases"
          value={stats.total}
          icon={FileText}
          testId="stats-total-cases"
        />
        <StatsCard
          title="Critical Threats"
          value={stats.critical}
          icon={AlertTriangle}
          testId="stats-critical-threats"
        />
        <StatsCard
          title="Reports Generated"
          value={stats.completed}
          icon={FileCheck}
          testId="stats-reports-generated"
        />
        <StatsCard
          title="Last Scan"
          value={stats.recent}
          icon={Clock}
          testId="stats-last-scan"
        />
      </div>

      <Card className="p-6 border-card-border">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold">Recent Investigations</h2>
          <Link href="/cases">
            <Button variant="outline" size="sm" data-testid="button-view-all-cases">
              View All
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4 border border-border rounded-md">
                <Skeleton className="h-12 w-12 rounded-md" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : recentInvestigations.length === 0 ? (
          <div className="text-center py-12" data-testid="empty-state-investigations">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Investigations Yet</h3>
            <p className="text-muted-foreground mb-4">
              Upload your first cloud log file to start analyzing security incidents
            </p>
            <Link href="/upload">
              <Button data-testid="button-upload-first-log">Upload Logs</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recentInvestigations.map((investigation) => (
              <Link key={investigation.id} href={`/cases/${investigation.id}`}>
                <div
                  className="flex items-center gap-4 p-4 border border-border rounded-md hover-elevate transition-all cursor-pointer"
                  data-testid={`investigation-${investigation.id}`}
                >
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-3 mb-2">
                      <h3 className="font-semibold text-foreground">{investigation.name}</h3>
                      <SeverityBadge severity={investigation.severity as any} />
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {format(new Date(investigation.createdAt), "MMM d, yyyy HH:mm")}
                      </span>
                      <span className="uppercase tracking-wider">{investigation.cloudProvider}</span>
                      <span className="capitalize">{investigation.status}</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
