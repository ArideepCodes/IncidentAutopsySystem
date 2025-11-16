import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { parseCloudLogs } from "./lib/logParser";
import { analyzeLogsForThreats } from "./lib/forensicAnalysis";
import { generateIncidentReport } from "./lib/openai";
import { insertInvestigationSchema } from "@shared/schema";

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/investigations", async (_req, res) => {
    try {
      const investigations = await storage.getAllInvestigations();
      res.json(investigations);
    } catch (error) {
      console.error("Error fetching investigations:", error);
      res.status(500).json({ error: "Failed to fetch investigations" });
    }
  });

  app.get("/api/investigations/:id", async (req, res) => {
    try {
      const investigation = await storage.getInvestigation(req.params.id);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      res.json(investigation);
    } catch (error) {
      console.error("Error fetching investigation:", error);
      res.status(500).json({ error: "Failed to fetch investigation" });
    }
  });

  app.post("/api/investigations/upload", upload.array("files"), async (req, res) => {
    try {
      const { name, cloudProvider } = req.body;
      const files = req.files as Express.Multer.File[];

      if (!name || !cloudProvider || !files || files.length === 0) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const investigation = await storage.createInvestigation({
        name,
        cloudProvider,
        status: "analyzing",
        severity: "medium",
      });

      let allEntries: any[] = [];
      let totalParsed = 0;

      for (const file of files) {
        const content = file.buffer.toString("utf-8");
        const entries = parseCloudLogs(content, cloudProvider);

        await storage.createLogFile({
          investigationId: investigation.id,
          fileName: file.originalname,
          fileSize: file.size,
          cloudProvider,
          parsedEntries: entries.length,
        });

        allEntries = allEntries.concat(entries);
        totalParsed += entries.length;
      }

      const findings = analyzeLogsForThreats(allEntries, investigation.id, cloudProvider);
      await storage.createFindings(findings);

      let severity: "critical" | "high" | "medium" | "low" = "low";
      const criticalCount = findings.filter((f) => f.severity === "critical").length;
      const highCount = findings.filter((f) => f.severity === "high").length;

      if (criticalCount > 0) {
        severity = "critical";
      } else if (highCount > 2) {
        severity = "high";
      } else if (highCount > 0 || findings.length > 5) {
        severity = "medium";
      }

      if (findings.length > 0) {
        try {
          const reportData = await generateIncidentReport({
            investigationName: investigation.name,
            cloudProvider,
            findings: findings.map((f) => ({
              category: f.category,
              severity: f.severity,
              title: f.title,
              description: f.description,
              affectedResources: f.affectedResources,
            })),
            logFileCount: files.length,
            totalEntries: totalParsed,
          });

          await storage.createReport({
            investigationId: investigation.id,
            summary: reportData.summary,
            attackerPath: reportData.attackerPath,
            affectedResources: findings.map((f) => f.affectedResources).flat(),
            attackerIntent: reportData.attackerIntent,
            mitigationSteps: reportData.mitigationSteps,
            riskScore: reportData.riskScore,
          });
        } catch (error) {
          console.error("Error generating AI report:", error);

          const fallbackRiskScore = criticalCount * 20 + highCount * 10 + findings.length * 2;

          await storage.createReport({
            investigationId: investigation.id,
            summary: `Analysis detected ${findings.length} security findings across ${files.length} log files with ${totalParsed} entries. ${criticalCount} critical and ${highCount} high severity issues require immediate attention.`,
            attackerPath: `Timeline analysis shows suspicious activity patterns. Review the findings tab for detailed information about each security event.`,
            affectedResources: findings.map((f) => f.affectedResources).flat(),
            attackerIntent: `Based on the detected patterns, the activity suggests potential ${findings[0]?.category.replace(/_/g, " ")} attempts. Further investigation recommended.`,
            mitigationSteps: [
              "Review all detected findings and affected resources",
              "Implement principle of least privilege for IAM policies",
              "Enable CloudTrail/audit logging with alerts",
              "Rotate compromised credentials immediately",
              "Review and update security group rules",
            ],
            riskScore: Math.min(100, fallbackRiskScore),
          });
        }
      }

      await storage.updateInvestigation(investigation.id, {
        status: "completed",
        severity,
        completedAt: new Date(),
      });

      const updated = await storage.getInvestigation(investigation.id);
      res.json(updated);
    } catch (error) {
      console.error("Error processing upload:", error);
      res.status(500).json({ error: "Failed to process upload" });
    }
  });

  app.get("/api/investigations/:id/findings", async (req, res) => {
    try {
      const findings = await storage.getFindingsByInvestigation(req.params.id);
      res.json(findings);
    } catch (error) {
      console.error("Error fetching findings:", error);
      res.status(500).json({ error: "Failed to fetch findings" });
    }
  });

  app.get("/api/investigations/:id/report", async (req, res) => {
    try {
      const report = await storage.getReportByInvestigation(req.params.id);
      if (!report) {
        return res.status(404).json({ error: "Report not found" });
      }
      res.json(report);
    } catch (error) {
      console.error("Error fetching report:", error);
      res.status(500).json({ error: "Failed to fetch report" });
    }
  });

  app.get("/api/investigations/:id/logs", async (req, res) => {
    try {
      const logs = await storage.getLogFilesByInvestigation(req.params.id);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching logs:", error);
      res.status(500).json({ error: "Failed to fetch logs" });
    }
  });

  app.post("/api/investigations/:id/export-pdf", async (req, res) => {
    try {
      const investigation = await storage.getInvestigation(req.params.id);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }

      const findings = await storage.getFindingsByInvestigation(req.params.id);
      const report = await storage.getReportByInvestigation(req.params.id);

      const PDFDocument = require("pdfkit");
      const doc = new PDFDocument({ margin: 50 });

      const buffers: Buffer[] = [];
      doc.on("data", buffers.push.bind(buffers));
      doc.on("end", () => {
        const pdfData = Buffer.concat(buffers);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${investigation.name.replace(/[^a-z0-9]/gi, "_")}_report.pdf"`
        );
        res.send(pdfData);
      });

      doc.fontSize(24).text("Cloud Incident Autopsy Report", { align: "center" });
      doc.moveDown();
      doc.fontSize(16).text(investigation.name, { align: "center" });
      doc.moveDown();

      doc.fontSize(12).text(`Status: ${investigation.status}`, { continued: true });
      doc.text(`   |   Severity: ${investigation.severity}`, { continued: true });
      doc.text(`   |   Provider: ${investigation.cloudProvider.toUpperCase()}`);
      doc.moveDown();

      if (report) {
        doc.fontSize(14).text("Risk Score", { underline: true });
        doc.fontSize(12).text(`${report.riskScore}/100`);
        doc.moveDown();

        doc.fontSize(14).text("Executive Summary", { underline: true });
        doc.fontSize(10).text(report.summary);
        doc.moveDown();
      }

      doc.fontSize(14).text("Findings", { underline: true });
      doc.fontSize(10).text(`Total findings detected: ${findings.length}`);
      doc.moveDown();

      findings.slice(0, 10).forEach((finding, index) => {
        doc.fontSize(11).text(`${index + 1}. ${finding.title}`, { underline: true });
        doc.fontSize(9).text(`Severity: ${finding.severity} | Category: ${finding.category}`);
        doc.fontSize(9).text(finding.description);
        doc.moveDown(0.5);
      });

      if (report?.mitigationSteps) {
        doc.addPage();
        doc.fontSize(14).text("Mitigation Steps", { underline: true });
        doc.fontSize(10);

        const steps = Array.isArray(report.mitigationSteps)
          ? report.mitigationSteps
          : [report.mitigationSteps];

        steps.forEach((step, index) => {
          doc.text(`${index + 1}. ${step}`);
          doc.moveDown(0.3);
        });
      }

      doc.end();
    } catch (error) {
      console.error("Error generating PDF:", error);
      res.status(500).json({ error: "Failed to generate PDF" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
