import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SeverityBadge } from "@/components/SeverityBadge";
import { CloudProviderIcon } from "@/components/CloudProviderIcon";
import { Investigation, Finding, Report, LogFile } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Download, FileText, AlertTriangle, Shield, Clock, MapPin, Activity } from "lucide-react";
import { format } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function CaseDetail() {
  const params = useParams();
  const investigationId = params.id;

  const { data: investigation, isLoading: loadingInvestigation } = useQuery<Investigation>({
    queryKey: ["/api/investigations", investigationId],
  });

  const { data: findings, isLoading: loadingFindings } = useQuery<Finding[]>({
    queryKey: ["/api/investigations", investigationId, "findings"],
    enabled: !!investigationId,
  });

  const { data: report, isLoading: loadingReport } = useQuery<Report>({
    queryKey: ["/api/investigations", investigationId, "report"],
    enabled: !!investigationId,
  });

  const { data: logFiles } = useQuery<LogFile[]>({
    queryKey: ["/api/investigations", investigationId, "logs"],
    enabled: !!investigationId,
  });

  const handleExportPDF = async () => {
    try {
      const response = await fetch(`/api/investigations/${investigationId}/export-pdf`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to generate PDF");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${investigation?.name.replace(/[^a-z0-9]/gi, "_")}_report.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Error exporting PDF:", error);
      window.print();
    }
  };

  if (loadingInvestigation) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!investigation) {
    return (
      <Card className="p-12 text-center">
        <AlertTriangle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Investigation Not Found</h2>
        <p className="text-muted-foreground mb-4">
          The investigation you're looking for doesn't exist
        </p>
        <Link href="/cases">
          <Button>Back to Cases</Button>
        </Link>
      </Card>
    );
  }

  const getCategoryName = (category: string) => {
    const names: Record<string, string> = {
      privilege_escalation: "Privilege Escalation",
      unusual_iam: "Unusual IAM Activity",
      lateral_movement: "Lateral Movement",
      resource_manipulation: "Resource Manipulation",
      suspicious_api: "Suspicious API Calls",
      secret_leakage: "Secret Leakage",
    };
    return names[category] || category;
  };

  const riskScore = report?.riskScore || 0;
  const riskLevel = riskScore >= 80 ? "Critical" : riskScore >= 60 ? "High" : riskScore >= 40 ? "Medium" : "Low";
  const riskColor = riskScore >= 80 ? "text-destructive" : riskScore >= 60 ? "text-destructive/80" : riskScore >= 40 ? "text-accent" : "text-primary";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/cases">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold mb-2">{investigation.name}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <SeverityBadge severity={investigation.severity as any} />
            <Badge variant="outline" className="capitalize">
              {investigation.status}
            </Badge>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <CloudProviderIcon provider={investigation.cloudProvider as any} className="h-4 w-4" />
              <span className="uppercase tracking-wider">{investigation.cloudProvider}</span>
            </div>
          </div>
        </div>
        {report && (
          <Button onClick={handleExportPDF} variant="outline" data-testid="button-export-pdf">
            <Download className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 border-card-border">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Risk Score</h3>
          </div>
          <div className="space-y-4">
            <div className="text-center">
              <div className={`text-5xl font-bold ${riskColor}`} data-testid="risk-score">
                {riskScore}
              </div>
              <div className="text-sm text-muted-foreground mt-1">{riskLevel} Risk</div>
            </div>
            <Progress value={riskScore} className="h-2" />
          </div>
        </Card>

        <Card className="p-6 border-card-border">
          <div className="flex items-center gap-3 mb-4">
            <AlertTriangle className="h-5 w-5 text-accent" />
            <h3 className="font-semibold">Findings</h3>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-foreground" data-testid="findings-count">
              {findings?.length || 0}
            </div>
            <div className="text-sm text-muted-foreground mt-1">Security Issues Detected</div>
          </div>
        </Card>

        <Card className="p-6 border-card-border">
          <div className="flex items-center gap-3 mb-4">
            <FileText className="h-5 w-5 text-accent" />
            <h3 className="font-semibold">Log Files</h3>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-foreground" data-testid="logs-count">
              {logFiles?.length || 0}
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              {logFiles?.reduce((sum, log) => sum + log.parsedEntries, 0) || 0} Entries
            </div>
          </div>
        </Card>
      </div>

      <Tabs defaultValue="findings" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="findings" data-testid="tab-findings">
            Findings
          </TabsTrigger>
          <TabsTrigger value="report" data-testid="tab-report">
            AI Report
          </TabsTrigger>
          <TabsTrigger value="timeline" data-testid="tab-timeline">
            Timeline
          </TabsTrigger>
        </TabsList>

        <TabsContent value="findings" className="space-y-4">
          {loadingFindings ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : findings && findings.length === 0 ? (
            <Card className="p-12 text-center border-card-border">
              <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Analysis in Progress</h3>
              <p className="text-muted-foreground">
                The system is analyzing your logs. Findings will appear here shortly.
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {findings?.map((finding) => (
                <Card
                  key={finding.id}
                  className="p-6 border-card-border"
                  data-testid={`finding-${finding.id}`}
                >
                  <div className="flex items-start gap-4">
                    <AlertTriangle className="h-5 w-5 text-accent mt-1" />
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div>
                          <h3 className="text-lg font-semibold mb-1">{finding.title}</h3>
                          <div className="flex items-center gap-2">
                            <SeverityBadge severity={finding.severity as any} />
                            <Badge variant="outline" className="text-xs">
                              {getCategoryName(finding.category)}
                            </Badge>
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {format(new Date(finding.timestamp), "MMM d, HH:mm:ss")}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">{finding.description}</p>
                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="font-semibold text-foreground">Affected Resources: </span>
                          <span className="font-mono text-xs text-primary">
                            {Array.isArray(finding.affectedResources)
                              ? finding.affectedResources.join(", ")
                              : JSON.stringify(finding.affectedResources)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="report" className="space-y-6">
          {loadingReport ? (
            <div className="space-y-4">
              <Skeleton className="h-64 w-full" />
            </div>
          ) : !report ? (
            <Card className="p-12 text-center border-card-border">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Report Generating</h3>
              <p className="text-muted-foreground">
                AI is analyzing your findings to generate a comprehensive report.
              </p>
            </Card>
          ) : (
            <div className="space-y-6">
              <Card className="p-6 border-card-border bg-primary/5">
                <h3 className="text-xl font-semibold mb-3 flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Executive Summary
                </h3>
                <p className="text-foreground leading-relaxed" data-testid="report-summary">
                  {report.summary}
                </p>
              </Card>

              <Accordion type="single" collapsible className="space-y-4">
                <AccordionItem value="attacker-path" className="border-card-border">
                  <Card className="border-card-border">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Activity className="h-5 w-5 text-accent" />
                        <span className="font-semibold">Attacker Path Analysis</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-4">
                      <ScrollArea className="h-64">
                        <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                          {report.attackerPath}
                        </p>
                      </ScrollArea>
                    </AccordionContent>
                  </Card>
                </AccordionItem>

                <AccordionItem value="intent" className="border-card-border">
                  <Card className="border-card-border">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-accent" />
                        <span className="font-semibold">Predicted Attacker Intent</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-4">
                      <p className="text-muted-foreground leading-relaxed">{report.attackerIntent}</p>
                    </AccordionContent>
                  </Card>
                </AccordionItem>

                <AccordionItem value="mitigation" className="border-card-border">
                  <Card className="border-card-border">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Shield className="h-5 w-5 text-accent" />
                        <span className="font-semibold">Mitigation Steps</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-4">
                      <ol className="space-y-3 list-decimal list-inside">
                        {Array.isArray(report.mitigationSteps) ? (
                          report.mitigationSteps.map((step: string, index: number) => (
                            <li key={index} className="text-muted-foreground">
                              {step}
                            </li>
                          ))
                        ) : (
                          <li className="text-muted-foreground">{JSON.stringify(report.mitigationSteps)}</li>
                        )}
                      </ol>
                    </AccordionContent>
                  </Card>
                </AccordionItem>
              </Accordion>
            </div>
          )}
        </TabsContent>

        <TabsContent value="timeline" className="space-y-4">
          {findings && findings.length > 0 ? (
            <Card className="p-6 border-card-border">
              <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Attack Timeline
              </h3>
              <div className="space-y-4">
                {[...findings]
                  .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
                  .map((finding, index) => (
                    <div key={finding.id} className="flex gap-4" data-testid={`timeline-item-${finding.id}`}>
                      <div className="flex flex-col items-center">
                        <div className="w-3 h-3 rounded-full bg-primary shadow-neon-sm" />
                        {index < findings.length - 1 && (
                          <div className="w-0.5 h-full bg-border mt-2" />
                        )}
                      </div>
                      <div className="flex-1 pb-8">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-mono text-primary">
                            {format(new Date(finding.timestamp), "HH:mm:ss")}
                          </span>
                          <SeverityBadge severity={finding.severity as any} />
                        </div>
                        <h4 className="font-semibold mb-1">{finding.title}</h4>
                        <p className="text-sm text-muted-foreground">{finding.description}</p>
                      </div>
                    </div>
                  ))}
              </div>
            </Card>
          ) : (
            <Card className="p-12 text-center border-card-border">
              <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Timeline Data</h3>
              <p className="text-muted-foreground">
                Timeline will be available once findings are detected.
              </p>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
