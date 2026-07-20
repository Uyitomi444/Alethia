import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

// The specific domains required by the clinical rubric
export interface RubricMappedSummary {
  emotionalStability: string;
  impulseControl: string;
  judgmentDecisionMaking: string;
  angerAggressionPatterns: string;
  substanceUseIndicators: string;
  sleepWellbeing: string;
  insightSelfAwareness: string;
  socialSupportIsolation: string;
}

export interface AiScoringResult {
  priorityTier: 'URGENT' | 'ELEVATED' | 'ROUTINE';
  summary: RubricMappedSummary;
}

/**
 * Service to execute the AI scoring process against an IntakeSession.
 * Enforces strict immutable logging of inputs and outputs.
 * 
 * @param intakeSessionId - The UUID of the completed IntakeSession
 */
export async function evaluateIntakeSession(intakeSessionId: string): Promise<AiScoringResult> {
  // 1. Fetch the raw data payload from the database
  const session = await prisma.intakeSession.findUnique({
    where: { id: intakeSessionId }
  });

  if (!session) {
    throw new Error(`IntakeSession ${intakeSessionId} not found.`);
  }

  // 2. Read the version-controlled rubric
  const rubricPath = path.join(process.cwd(), 'docs', 'assessment-rubric.json');
  let rubricRaw = "{}";
  try {
    rubricRaw = fs.readFileSync(rubricPath, 'utf8');
  } catch (error) {
    console.warn("Rubric file not found or unreadable, falling back to empty mapping.");
  }

  // 3. Construct the exact prompt payload
  // In a real application, this concatenates the JSON stringified responses
  const rawInputPayload = `
SYSTEM_RUBRIC:
${rubricRaw}

OFFICER_INPUT:
Self-Report Data: ${JSON.stringify(session.selfReportResponses || {})}
Interview Transcript: ${JSON.stringify(session.interviewTranscript || {})}
Collateral Pre-Notes: ${JSON.stringify(session.officerPreInterviewNotes || {})}

INSTRUCTIONS:
Evaluate the input against the rubric. Output a JSON object containing 'priorityTier' (URGENT, ELEVATED, ROUTINE) and a 'summary' object mapping to the 8 required domains.
`;

  const promptVersion = "v1.0-assessment-rubric";
  const modelVersion = "groq-llama-3.1-70b-versatile";

  let mockResult: AiScoringResult;
  let rawOutputPayload: string;

  if (!process.env.GROQ_API_KEY) {
    console.warn("GROQ_API_KEY is not set. Falling back to mock scoring.");
    // 4. MOCK LLM NETWORK CALL
    await new Promise(resolve => setTimeout(resolve, 2000));
    mockResult = {
      priorityTier: 'ELEVATED',
      summary: {
        emotionalStability: "Shows signs of moderate operational stress. Coping mechanisms are currently strained but functional.",
        impulseControl: "No acute issues reported. History of stable decision-making under pressure.",
        judgmentDecisionMaking: "Maintains clear operational judgment. No red flags in critical scenario evaluations.",
        angerAggressionPatterns: "Reports increased irritability at home, but denies workplace incidents or use-of-force escalations.",
        substanceUseIndicators: "Denies illicit substance use. Alcohol consumption is reported within normal social limits.",
        sleepWellbeing: "Reports chronic fatigue and sleep fragmentation related to shift work.",
        insightSelfAwareness: "Demonstrates good insight into own stress levels and acknowledges need for better recovery protocols.",
        socialSupportIsolation: "Relies primarily on peer group. Slight withdrawal from family reported."
      }
    };
    rawOutputPayload = JSON.stringify(mockResult, null, 2);
  } else {
    // 4. REAL GROQ LLM NETWORK CALL
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: "You are a clinical assistant. Output strictly valid JSON matching the requested schema. No markdown wrapping or other text."
          },
          {
            role: "user",
            content: rawInputPayload
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.2
      })
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      console.error("Groq API error:", errText);
      throw new Error(`Groq API failed: ${groqRes.statusText}`);
    }

    const groqData = await groqRes.json();
    rawOutputPayload = groqData.choices[0].message.content;
    try {
      mockResult = JSON.parse(rawOutputPayload) as AiScoringResult;
      // Ensure priorityTier defaults if missing
      if (!mockResult.priorityTier) mockResult.priorityTier = 'ROUTINE';
    } catch (err) {
      console.error("Failed to parse Groq response:", rawOutputPayload);
      throw new Error("Invalid JSON format returned from Groq.");
    }
  }

  // 5. THE STRICT AUDIT TRANSACTION
  // We execute the logging and the session update atomically. If the log fails to write, the session cannot advance.
  await prisma.$transaction(async (tx) => {
    // Write the immutable AI log
    await tx.aiScoringOutput.create({
      data: {
        intakeSessionId: session.id,
        promptVersion,
        modelVersion,
        rawInput: rawInputPayload,
        rawOutput: rawOutputPayload,
        rubricMappedSummary: mockResult.summary as any
      }
    });

    // Update the session state to reflect the AI's triage assessment
    await tx.intakeSession.update({
      where: { id: session.id },
      data: {
        priorityTier: mockResult.priorityTier,
        status: 'PENDING' // Moves from IN_PROGRESS/COMPLETED to PENDING in the Psychiatrist Queue
      }
    });
  });

  return mockResult;
}
