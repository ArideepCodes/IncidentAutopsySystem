import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Investigation } from "@shared/schema";
import { SeverityBadge } from "@/components/SeverityBadge";
import { CloudProviderIcon } from "@/components/CloudProviderIcon";
import { format } from "date-fns";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Clock, ChevronRight, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Cases() {
  const { data: investigations, isLoading } = useQuery<Investigation[]>({
    queryKey: ["/api/investigations"],
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-accent/20 text-accent border-accent/30";
      case "analyzing":
        return "bg-primary/20 text-primary border-primary/30";
      case "failed":
        return "bg-destructive/20 text-destructive border-destructive/30";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
            Investigation Cases
          </h1>
          <p className="text-muted-foreground">
            View and manage all your cloud security investigations
          </p>
        </div>
        <Link href="/upload">
          <Button className="shadow-neon-sm" data-testid="button-new-investigation">
            <FileText className="mr-2 h-4 w-4" />
            New Investigation
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="p-6 border-card-border">
              <div className="flex items-center gap-4">
                <Skeleton className="h-12 w-12 rounded-md" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="h-8 w-20" />
              </div>
            </Card>
          ))}
        </div>
      ) : investigations && investigations.length === 0 ? (
        <Card className="p-12 border-card-border" data-testid="empty-state-cases">
          <div className="text-center">
            <AlertTriangle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Cases Yet</h3>
            <p className="text-muted-foreground mb-6">
              Start your first investigation by uploading cloud log files
            </p>
            <Link href="/upload">
              <Button className="shadow-neon-sm" data-testid="button-upload-first">
                <FileText className="mr-2 h-4 w-4" />
                Upload Logs
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {investigations?.map((investigation) => (
            <Card
              key={investigation.id}
              className="p-6 border-card-border hover-elevate transition-all"
              data-testid={`case-${investigation.id}`}
            >
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-md bg-primary/10 border border-primary/20">
                  <CloudProviderIcon
                    provider={investigation.cloudProvider as any}
                    className="h-6 w-6"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold mb-2">{investigation.name}</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={investigation.severity as any} />
                        <Badge variant="outline" className={getStatusColor(investigation.status)}>
                          {investigation.status.toUpperCase()}
                        </Badge>
                        <span className="text-xs text-muted-foreground uppercase tracking-wider">
                          {investigation.cloudProvider}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Created {format(new Date(investigation.createdAt), "MMM d, yyyy HH:mm")}
                    </span>
                    {investigation.completedAt && (
                      <span className="flex items-center gap-1">
                        Completed {format(new Date(investigation.completedAt), "MMM d, yyyy HH:mm")}
                      </span>
                    )}
                  </div>
                </div>

                <Link href={`/cases/${investigation.id}`}>
                  <Button variant="ghost" size="icon" data-testid={`button-view-case-${investigation.id}`}>
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
