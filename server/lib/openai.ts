import OpenAI from "openai";

// This is using OpenAI's API, which points to OpenAI's API servers and requires your own API key.
// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function generateIncidentReport(params: {
  investigationName: string;
  cloudProvider: string;
  findings: Array<{
    category: string;
    severity: string;
    title: string;
    description: string;
    affectedResources: any;
  }>;
  logFileCount: number;
  totalEntries: number;
}): Promise<{
  summary: string;
  attackerPath: string;
  attackerIntent: string;
  mitigationSteps: string[];
  riskScore: number;
}> {
  const findingsSummary = params.findings
    .map((f) => `- ${f.severity.toUpperCase()}: ${f.title} (${f.category})`)
    .join("\n");

  const prompt = `You are an expert cloud security forensic analyst. Analyze the following security incident and provide a comprehensive report.

Investigation: ${params.investigationName}
Cloud Provider: ${params.cloudProvider.toUpperCase()}
Log Files Analyzed: ${params.logFileCount}
Total Log Entries: ${params.totalEntries}

Detected Findings:
${findingsSummary}

Provide a detailed forensic analysis in JSON format with the following structure:
{
  "summary": "A 2-3 sentence executive summary of the incident",
  "attackerPath": "A detailed chronological analysis of the attacker's actions, techniques, and progression through the environment",
  "attackerIntent": "Analysis of what the attacker was trying to achieve and their likely objectives",
  "mitigationSteps": ["Step 1", "Step 2", "Step 3", ...],
  "riskScore": <number between 0-100 based on severity and impact>
}

Be specific, technical, and actionable in your analysis.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content:
            "You are an expert cybersecurity forensic analyst specializing in cloud security incidents. Provide detailed, technical analysis in JSON format.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 8192,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");

    return {
      summary: result.summary || "Unable to generate summary",
      attackerPath: result.attackerPath || "Unable to analyze attacker path",
      attackerIntent: result.attackerIntent || "Unable to determine attacker intent",
      mitigationSteps: Array.isArray(result.mitigationSteps)
        ? result.mitigationSteps
        : ["Review and secure affected resources", "Enable additional monitoring"],
      riskScore: Math.max(0, Math.min(100, result.riskScore || 50)),
    };
  } catch (error) {
    console.error("Error generating incident report:", error);
    throw new Error("Failed to generate AI incident report");
  }
}
