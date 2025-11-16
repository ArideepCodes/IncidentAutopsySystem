import {
  type Investigation,
  type InsertInvestigation,
  type LogFile,
  type InsertLogFile,
  type Finding,
  type InsertFinding,
  type Report,
  type InsertReport,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getInvestigation(id: string): Promise<Investigation | undefined>;
  getAllInvestigations(): Promise<Investigation[]>;
  createInvestigation(investigation: InsertInvestigation): Promise<Investigation>;
  updateInvestigation(id: string, investigation: Partial<Investigation>): Promise<Investigation | undefined>;

  getLogFilesByInvestigation(investigationId: string): Promise<LogFile[]>;
  createLogFile(logFile: InsertLogFile): Promise<LogFile>;

  getFindingsByInvestigation(investigationId: string): Promise<Finding[]>;
  createFinding(finding: InsertFinding): Promise<Finding>;
  createFindings(findings: InsertFinding[]): Promise<Finding[]>;

  getReportByInvestigation(investigationId: string): Promise<Report | undefined>;
  createReport(report: InsertReport): Promise<Report>;
}

export class MemStorage implements IStorage {
  private investigations: Map<string, Investigation>;
  private logFiles: Map<string, LogFile>;
  private findings: Map<string, Finding>;
  private reports: Map<string, Report>;

  constructor() {
    this.investigations = new Map();
    this.logFiles = new Map();
    this.findings = new Map();
    this.reports = new Map();
  }

  async getInvestigation(id: string): Promise<Investigation | undefined> {
    return this.investigations.get(id);
  }

  async getAllInvestigations(): Promise<Investigation[]> {
    return Array.from(this.investigations.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async createInvestigation(insertInvestigation: InsertInvestigation): Promise<Investigation> {
    const id = randomUUID();
    const investigation: Investigation = {
      ...insertInvestigation,
      id,
      createdAt: new Date(),
      completedAt: null,
    };
    this.investigations.set(id, investigation);
    return investigation;
  }

  async updateInvestigation(
    id: string,
    updates: Partial<Investigation>
  ): Promise<Investigation | undefined> {
    const investigation = this.investigations.get(id);
    if (!investigation) return undefined;

    const updated = { ...investigation, ...updates };
    this.investigations.set(id, updated);
    return updated;
  }

  async getLogFilesByInvestigation(investigationId: string): Promise<LogFile[]> {
    return Array.from(this.logFiles.values()).filter(
      (log) => log.investigationId === investigationId
    );
  }

  async createLogFile(insertLogFile: InsertLogFile): Promise<LogFile> {
    const id = randomUUID();
    const logFile: LogFile = {
      ...insertLogFile,
      id,
      uploadedAt: new Date(),
    };
    this.logFiles.set(id, logFile);
    return logFile;
  }

  async getFindingsByInvestigation(investigationId: string): Promise<Finding[]> {
    return Array.from(this.findings.values())
      .filter((finding) => finding.investigationId === investigationId)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  async createFinding(insertFinding: InsertFinding): Promise<Finding> {
    const id = randomUUID();
    const finding: Finding = {
      ...insertFinding,
      id,
      detectedAt: new Date(),
    };
    this.findings.set(id, finding);
    return finding;
  }

  async createFindings(insertFindings: InsertFinding[]): Promise<Finding[]> {
    const findings: Finding[] = [];
    for (const insertFinding of insertFindings) {
      const finding = await this.createFinding(insertFinding);
      findings.push(finding);
    }
    return findings;
  }

  async getReportByInvestigation(investigationId: string): Promise<Report | undefined> {
    return Array.from(this.reports.values()).find(
      (report) => report.investigationId === investigationId
    );
  }

  async createReport(insertReport: InsertReport): Promise<Report> {
    const id = randomUUID();
    const report: Report = {
      ...insertReport,
      id,
      generatedAt: new Date(),
    };
    this.reports.set(id, report);
    return report;
  }
}

export const storage = new MemStorage();
