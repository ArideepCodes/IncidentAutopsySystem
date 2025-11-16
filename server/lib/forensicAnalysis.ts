import { ParsedLogEntry } from "./logParser";
import { InsertFinding, CloudProvider, Severity, FindingCategory } from "@shared/schema";

export function analyzeLogsForThreats(
  entries: ParsedLogEntry[],
  investigationId: string,
  provider: CloudProvider
): InsertFinding[] {
  const findings: InsertFinding[] = [];

  findings.push(...detectPrivilegeEscalation(entries, investigationId));
  findings.push(...detectUnusualIAM(entries, investigationId));
  findings.push(...detectLateralMovement(entries, investigationId));
  findings.push(...detectResourceManipulation(entries, investigationId));
  findings.push(...detectSuspiciousAPI(entries, investigationId));
  findings.push(...detectSecretLeakage(entries, investigationId));

  return findings;
}

function detectPrivilegeEscalation(
  entries: ParsedLogEntry[],
  investigationId: string
): InsertFinding[] {
  const findings: InsertFinding[] = [];
  const privilegeEvents = [
    "CreateRole",
    "PutRolePolicy",
    "AttachRolePolicy",
    "CreateUser",
    "AddUserToGroup",
    "UpdateAssumeRolePolicy",
    "CreateAccessKey",
    "ModifyDBInstance",
    "roleAssignments/write",
    "setIamPolicy",
  ];

  for (const entry of entries) {
    const isPrivilegeEvent = privilegeEvents.some((event) =>
      entry.eventName.toLowerCase().includes(event.toLowerCase())
    );

    if (isPrivilegeEvent) {
      const severity: Severity = entry.errorCode ? "high" : "medium";

      findings.push({
        investigationId,
        category: "privilege_escalation",
        severity,
        title: `Potential Privilege Escalation: ${entry.eventName}`,
        description: `Detected ${entry.eventName} operation by ${entry.userIdentity || "Unknown User"} from IP ${entry.sourceIP || "Unknown"}. This may indicate an attempt to escalate privileges.`,
        timestamp: entry.timestamp,
        affectedResources: [entry.resourceName || entry.eventName],
        evidence: {
          eventName: entry.eventName,
          user: entry.userIdentity,
          sourceIP: entry.sourceIP,
          userAgent: entry.userAgent,
          parameters: entry.requestParameters,
        },
      });
    }
  }

  return findings;
}

function detectUnusualIAM(entries: ParsedLogEntry[], investigationId: string): InsertFinding[] {
  const findings: InsertFinding[] = [];
  const userActivity: Map<string, number> = new Map();
  const ipActivity: Map<string, Set<string>> = new Map();

  for (const entry of entries) {
    if (entry.userIdentity) {
      userActivity.set(entry.userIdentity, (userActivity.get(entry.userIdentity) || 0) + 1);
    }

    if (entry.sourceIP && entry.userIdentity) {
      if (!ipActivity.has(entry.userIdentity)) {
        ipActivity.set(entry.userIdentity, new Set());
      }
      ipActivity.get(entry.userIdentity)!.add(entry.sourceIP);
    }
  }

  for (const [user, count] of userActivity.entries()) {
    if (count > 100) {
      findings.push({
        investigationId,
        category: "unusual_iam",
        severity: "medium",
        title: `Unusual IAM Activity: High Volume from ${user}`,
        description: `User ${user} performed ${count} actions, which is unusually high and may indicate compromised credentials or automated abuse.`,
        timestamp: new Date(),
        affectedResources: [user],
        evidence: {
          activityCount: count,
          user,
        },
      });
    }
  }

  for (const [user, ips] of ipActivity.entries()) {
    if (ips.size >= 3) {
      findings.push({
        investigationId,
        category: "unusual_iam",
        severity: "high",
        title: `Multiple IP Locations: ${user}`,
        description: `User ${user} accessed from ${ips.size} different IP addresses: ${Array.from(ips).join(", ")}. This may indicate credential sharing or account compromise.`,
        timestamp: new Date(),
        affectedResources: [user],
        evidence: {
          user,
          ipAddresses: Array.from(ips),
          ipCount: ips.size,
        },
      });
    }
  }

  return findings;
}

function detectLateralMovement(
  entries: ParsedLogEntry[],
  investigationId: string
): InsertFinding[] {
  const findings: InsertFinding[] = [];
  const lateralEvents = [
    "AssumeRole",
    "GetSessionToken",
    "DescribeInstances",
    "ListBuckets",
    "DescribeDBInstances",
    "ListVirtualMachines",
    "compute.instances.list",
  ];

  const userLateralActivity: Map<string, number> = new Map();

  for (const entry of entries) {
    const isLateralEvent = lateralEvents.some((event) =>
      entry.eventName.toLowerCase().includes(event.toLowerCase())
    );

    if (isLateralEvent && entry.userIdentity) {
      const count = userLateralActivity.get(entry.userIdentity) || 0;
      userLateralActivity.set(entry.userIdentity, count + 1);
    }
  }

  for (const [user, count] of userLateralActivity.entries()) {
    if (count >= 5) {
      findings.push({
        investigationId,
        category: "lateral_movement",
        severity: "high",
        title: `Potential Lateral Movement: ${user}`,
        description: `User ${user} performed ${count} reconnaissance or lateral movement operations, suggesting an attempt to explore and move across the cloud environment.`,
        timestamp: new Date(),
        affectedResources: [user],
        evidence: {
          user,
          lateralActivityCount: count,
        },
      });
    }
  }

  return findings;
}

function detectResourceManipulation(
  entries: ParsedLogEntry[],
  investigationId: string
): InsertFinding[] {
  const findings: InsertFinding[] = [];
  const destructiveEvents = [
    "DeleteBucket",
    "DeleteObject",
    "TerminateInstances",
    "DeleteDBInstance",
    "DeleteVolume",
    "DeleteSnapshot",
    "virtualMachines/delete",
    "storageAccounts/delete",
    "compute.instances.delete",
  ];

  for (const entry of entries) {
    const isDestructive = destructiveEvents.some((event) =>
      entry.eventName.toLowerCase().includes(event.toLowerCase())
    );

    if (isDestructive) {
      findings.push({
        investigationId,
        category: "resource_manipulation",
        severity: "critical",
        title: `Resource Deletion: ${entry.eventName}`,
        description: `Detected ${entry.eventName} operation by ${entry.userIdentity || "Unknown User"}. Resource ${entry.resourceName || "Unknown"} was deleted, which could indicate data destruction or sabotage.`,
        timestamp: entry.timestamp,
        affectedResources: [entry.resourceName || entry.eventName],
        evidence: {
          eventName: entry.eventName,
          user: entry.userIdentity,
          sourceIP: entry.sourceIP,
          resource: entry.resourceName,
        },
      });
    }
  }

  return findings;
}

function detectSuspiciousAPI(
  entries: ParsedLogEntry[],
  investigationId: string
): InsertFinding[] {
  const findings: InsertFinding[] = [];

  for (const entry of entries) {
    if (entry.errorCode && entry.errorCode.toLowerCase().includes("denied")) {
      const suspiciousPatterns = [
        "unauthorized",
        "forbidden",
        "accessdenied",
        "permissiondenied",
      ];

      const isSuspicious = suspiciousPatterns.some((pattern) =>
        entry.errorCode?.toLowerCase().includes(pattern)
      );

      if (isSuspicious) {
        findings.push({
          investigationId,
          category: "suspicious_api",
          severity: "medium",
          title: `Access Denied: ${entry.eventName}`,
          description: `User ${entry.userIdentity || "Unknown"} attempted ${entry.eventName} but was denied access. Multiple failed access attempts may indicate reconnaissance or brute force.`,
          timestamp: entry.timestamp,
          affectedResources: [entry.resourceName || entry.eventName],
          evidence: {
            eventName: entry.eventName,
            user: entry.userIdentity,
            sourceIP: entry.sourceIP,
            errorCode: entry.errorCode,
          },
        });
      }
    }
  }

  return findings;
}

function detectSecretLeakage(
  entries: ParsedLogEntry[],
  investigationId: string
): InsertFinding[] {
  const findings: InsertFinding[] = [];
  const secretEvents = [
    "GetSecretValue",
    "ListSecrets",
    "DescribeSecret",
    "GetParameter",
    "secrets/read",
    "secretmanager.secrets.get",
  ];

  for (const entry of entries) {
    const isSecretAccess = secretEvents.some((event) =>
      entry.eventName.toLowerCase().includes(event.toLowerCase())
    );

    if (isSecretAccess) {
      findings.push({
        investigationId,
        category: "secret_leakage",
        severity: "high",
        title: `Secret Access: ${entry.eventName}`,
        description: `User ${entry.userIdentity || "Unknown"} accessed secrets via ${entry.eventName}. This may indicate an attempt to exfiltrate credentials or sensitive data.`,
        timestamp: entry.timestamp,
        affectedResources: [entry.resourceName || "Secret Store"],
        evidence: {
          eventName: entry.eventName,
          user: entry.userIdentity,
          sourceIP: entry.sourceIP,
        },
      });
    }
  }

  return findings;
}
