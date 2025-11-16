import { CloudProvider } from "@shared/schema";

export interface ParsedLogEntry {
  timestamp: Date;
  eventName: string;
  userIdentity?: string;
  sourceIP?: string;
  userAgent?: string;
  resourceType?: string;
  resourceName?: string;
  errorCode?: string;
  requestParameters?: any;
  responseElements?: any;
  raw: any;
}

export function parseCloudLogs(
  content: string,
  provider: CloudProvider
): ParsedLogEntry[] {
  try {
    const entries: ParsedLogEntry[] = [];

    switch (provider) {
      case "aws":
        entries.push(...parseAWSCloudTrail(content));
        break;
      case "azure":
        entries.push(...parseAzureActivity(content));
        break;
      case "gcp":
        entries.push(...parseGCPAudit(content));
        break;
    }

    return entries;
  } catch (error) {
    console.error(`Error parsing ${provider} logs:`, error);
    return [];
  }
}

function parseAWSCloudTrail(content: string): ParsedLogEntry[] {
  const entries: ParsedLogEntry[] = [];

  try {
    const data = JSON.parse(content);
    const records = data.Records || [data];

    for (const record of records) {
      if (!record.eventTime) continue;

      entries.push({
        timestamp: new Date(record.eventTime),
        eventName: record.eventName || "Unknown",
        userIdentity: record.userIdentity?.userName || record.userIdentity?.principalId,
        sourceIP: record.sourceIPAddress,
        userAgent: record.userAgent,
        resourceType: record.resources?.[0]?.type,
        resourceName: record.resources?.[0]?.ARN,
        errorCode: record.errorCode,
        requestParameters: record.requestParameters,
        responseElements: record.responseElements,
        raw: record,
      });
    }
  } catch (error) {
    console.error("Error parsing AWS CloudTrail:", error);
  }

  return entries;
}

function parseAzureActivity(content: string): ParsedLogEntry[] {
  const entries: ParsedLogEntry[] = [];

  try {
    const data = JSON.parse(content);
    const records = Array.isArray(data) ? data : data.records || [data];

    for (const record of records) {
      if (!record.time && !record.eventTimestamp) continue;

      entries.push({
        timestamp: new Date(record.time || record.eventTimestamp),
        eventName: record.operationName?.value || record.operationName || "Unknown",
        userIdentity: record.caller || record.claims?.upn,
        sourceIP: record.httpRequest?.clientIpAddress || record.callerIpAddress,
        userAgent: record.httpRequest?.userAgent,
        resourceType: record.resourceType?.value || record.resourceType,
        resourceName: record.resourceId || record.resource,
        errorCode: record.status?.value === "Failed" ? "Error" : undefined,
        requestParameters: record.properties,
        responseElements: record.resultSignature,
        raw: record,
      });
    }
  } catch (error) {
    console.error("Error parsing Azure Activity logs:", error);
  }

  return entries;
}

function parseGCPAudit(content: string): ParsedLogEntry[] {
  const entries: ParsedLogEntry[] = [];

  try {
    const data = JSON.parse(content);
    const records = Array.isArray(data) ? data : data.entries || [data];

    for (const record of records) {
      if (!record.timestamp && !record.receiveTimestamp) continue;

      const protoPayload = record.protoPayload || {};

      entries.push({
        timestamp: new Date(record.timestamp || record.receiveTimestamp),
        eventName: protoPayload.methodName || "Unknown",
        userIdentity: protoPayload.authenticationInfo?.principalEmail,
        sourceIP: protoPayload.requestMetadata?.callerIp,
        userAgent: protoPayload.requestMetadata?.callerSuppliedUserAgent,
        resourceType: record.resource?.type,
        resourceName: protoPayload.resourceName || record.resource?.labels?.project_id,
        errorCode: record.severity === "ERROR" ? "Error" : undefined,
        requestParameters: protoPayload.request,
        responseElements: protoPayload.response,
        raw: record,
      });
    }
  } catch (error) {
    console.error("Error parsing GCP Audit logs:", error);
  }

  return entries;
}
