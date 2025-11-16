import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const investigations = pgTable("investigations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  status: text("status").notNull().default("pending"),
  severity: text("severity").notNull().default("medium"),
  cloudProvider: text("cloud_provider").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const logFiles = pgTable("log_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investigationId: varchar("investigation_id").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  cloudProvider: text("cloud_provider").notNull(),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  parsedEntries: integer("parsed_entries").notNull().default(0),
});

export const findings = pgTable("findings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investigationId: varchar("investigation_id").notNull(),
  category: text("category").notNull(),
  severity: text("severity").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  timestamp: timestamp("timestamp").notNull(),
  affectedResources: jsonb("affected_resources").notNull(),
  evidence: jsonb("evidence").notNull(),
  detectedAt: timestamp("detected_at").notNull().defaultNow(),
});

export const reports = pgTable("reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investigationId: varchar("investigation_id").notNull(),
  summary: text("summary").notNull(),
  attackerPath: text("attacker_path").notNull(),
  affectedResources: jsonb("affected_resources").notNull(),
  attackerIntent: text("attacker_intent").notNull(),
  mitigationSteps: jsonb("mitigation_steps").notNull(),
  riskScore: integer("risk_score").notNull(),
  generatedAt: timestamp("generated_at").notNull().defaultNow(),
});

export const insertInvestigationSchema = createInsertSchema(investigations).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const insertLogFileSchema = createInsertSchema(logFiles).omit({
  id: true,
  uploadedAt: true,
});

export const insertFindingSchema = createInsertSchema(findings).omit({
  id: true,
  detectedAt: true,
});

export const insertReportSchema = createInsertSchema(reports).omit({
  id: true,
  generatedAt: true,
});

export type InsertInvestigation = z.infer<typeof insertInvestigationSchema>;
export type Investigation = typeof investigations.$inferSelect;

export type InsertLogFile = z.infer<typeof insertLogFileSchema>;
export type LogFile = typeof logFiles.$inferSelect;

export type InsertFinding = z.infer<typeof insertFindingSchema>;
export type Finding = typeof findings.$inferSelect;

export type InsertReport = z.infer<typeof insertReportSchema>;
export type Report = typeof reports.$inferSelect;

export type CloudProvider = "aws" | "azure" | "gcp";
export type InvestigationStatus = "pending" | "analyzing" | "completed" | "failed";
export type Severity = "critical" | "high" | "medium" | "low";
export type FindingCategory = 
  | "privilege_escalation"
  | "unusual_iam"
  | "lateral_movement"
  | "resource_manipulation"
  | "suspicious_api"
  | "secret_leakage";
