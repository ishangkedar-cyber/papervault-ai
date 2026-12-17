import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

const FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.0-flash",
  "gemini-3.0-flash-lite",
];

async function generateWithFallback(ai, contents, config) {
  let lastError;
  for (const model of FALLBACK_MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        return await ai.models.generateContent({
          model,
          contents,
          config,
        });
      } catch (err) {
        lastError = err;
        const msg = String(err?.message || "");
        const isRetryable =
          msg.includes("503") ||
          msg.includes("UNAVAILABLE") ||
          msg.includes("429") ||
          msg.includes("high demand") ||
          msg.includes("404") ||
          msg.includes("NOT_FOUND") ||
          msg.includes("no longer available");
        if (!isRetryable) throw err;
        if (msg.includes("404") || msg.includes("NOT_FOUND")) break;
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
  }
  throw lastError;
}

export async function POST(req) {
  try {
    const {
      action,
      board = "CBSE",
      term = "Term 1",
      schoolName,
      grade,
      subject,
      paperText,
      images,
      pastPapers,
    } = await req.json();

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API });

    const boardPersona = `You are a senior ${board} board examiner and academic tutor for Grade ${grade} ${subject}. Follow the exact ${board} syllabus terminology, chapter names, marking scheme, and question paper format.`;

    if (action === "solve") {
      const prompt = `Analyze ALL pages of this ${board} exam paper (${term}) for ${schoolName} (Grade ${grade}, ${subject}).
Ignore desks, backgrounds, hands, shadows, or page edges — focus ONLY on the printed/handwritten question paper content across every page in order.

IMPORTANT INSTRUCTIONS:
1. Scan EVERY SINGLE uploaded page from Page 1 through the last page.
2. Extract and solve EVERY question from EVERY section (Section A, Section B, Section C, Section D, etc.) in order.
3. Do NOT stop after Section A. Make sure Section B and all later sections are fully included in the "questions" array.
4. Use accurate ${board} Grade ${grade} ${subject} chapter/topic names only — do not guess unrelated chapters.
5. Keep long answers crisp, accurate, and aligned with ${board} marking points (3–5 clear bullet points max) so the entire paper finishes fast.

Return ONLY valid JSON matching this exact structure (no markdown backticks):
{
  "examTitle": "string (e.g. ${term} Exam 2026)",
  "term": "${term}",
  "extractedRawText": "Clean, full text transcript of all questions from all pages combined, grouped by section",
  "questions": [
    {
      "qNum": "1",
      "topic": "Exact ${board} Chapter/Topic Name",
      "marks": 3,
      "questionText": "Full clean question text",
      "answer": "Clear, concise, ${board}-style exam-ready solution"
    }
  ]
}`;

      const contents = [];

      if (images && Array.isArray(images) && images.length > 0) {
        images.forEach((img) => {
          contents.push({
            inlineData: {
              data: img.base64,
              mimeType: img.mimeType || "image/jpeg",
            },
          });
        });
      }

      contents.push(
        paperText && paperText.trim()
          ? `${prompt}\n\nAdditional Pasted Text:\n${paperText}`
          : prompt
      );

      const response = await generateWithFallback(ai, contents, {
        systemInstruction: `${boardPersona} Read EVERY SINGLE attached page from top to bottom. Never skip Section B, Section C, Section D, or questions on later pages. Return ONLY valid JSON matching the requested schema.`,
        responseMimeType: "application/json",
      });

      return NextResponse.json(JSON.parse(response.text));
    }

    if (action === "predict") {
      const prompt = `Based strictly on these past papers from ${schoolName} (${board}, Grade ${grade}, ${subject}, Target Term: ${term}):
${JSON.stringify(pastPapers)}

CRITICAL INSTRUCTIONS:
1. Total Marks Rule: Generate a FULL 80-mark mock question paper. The sum of all "marks" values in "predictedQuestions" MUST equal 80 (e.g., mix of 1-mark MCQs/VSA, 2-mark SA-I, 3-mark SA-II, 4/5-mark LA/Case-based questions following ${board} pattern).
2. Exact Syllabus & Weightage Rule: Identify EVERY unique chapter/topic present across the provided past papers (do NOT stop at 4 chapters if there are 8; do NOT invent chapters that aren't in the syllabus/past papers). Calculate realistic percentage weightages that add up to 100% across all those chapters.
3. Board & Term Mindset: Write every question and marking-scheme answer strictly in the style of a real ${board} Grade ${grade} ${subject} ${term} exam paper.

Return ONLY valid JSON matching this exact structure (no markdown backticks):
{
  "totalMarks": 80,
  "term": "${term}",
  "patternSummary": "2-3 sentences summarizing this school's ${board} testing style, ${term} focus, section structure, and weightage across ALL chapters found.",
  "chapterWeightage": [
    {
      "chapter": "Exact ${board} Chapter Name",
      "weightagePercent": 15
    }
  ],
  "predictedQuestions": [
    {
      "qNum": "A1",
      "section": "Section A",
      "topic": "Exact ${board} Chapter Name",
      "marks": 1,
      "questionText": "Predicted ${board}-style exam question",
      "answer": "Complete ${board} marking-scheme answer"
    }
  ]
}`;

      const response = await generateWithFallback(ai, prompt, {
        systemInstruction: `${boardPersona} You are building an exact 80-mark predicted question paper for ${term}. Every unique chapter from the past papers must be accounted for, and the sum of marks MUST be exactly 80. Return ONLY valid JSON matching the requested schema.`,
        responseMimeType: "application/json",
      });

      return NextResponse.json(JSON.parse(response.text));
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "AI processing failed" },
      { status: 500 }
    );
  }
}
