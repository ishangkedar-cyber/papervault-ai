import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const {
      action,
      schoolName,
      grade,
      subject,
      paperText,
      images, // Array of { base64, mimeType }
      pastPapers,
    } = await req.json();

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API });

    if (action === "solve") {
      const prompt = `You are an expert academic tutor and OCR specialist.
Analyze ALL pages of this exam paper for ${schoolName} (Grade ${grade}, ${subject}).
Ignore desks, backgrounds, hands, shadows, or page edges — focus ONLY on the printed/handwritten question paper content across every page in order.

IMPORTANT INSTRUCTIONS:
1. Scan EVERY SINGLE uploaded page from Page 1 through the last page.
2. Extract and solve EVERY question from EVERY section (Section A, Section B, Section C, Section D, etc.) in order.
3. Do NOT stop after Section A. Make sure Section B and all later sections are fully included in the "questions" array (e.g., qNum: "A1", "B1", etc. or original numbering).
4. Fix any minor OCR typos, identify the chapter/topic and marks for each question.
5. Keep long answers crisp, accurate, and exam-ready (3–5 clear bullet points max) so the entire paper finishes fast.

Return ONLY valid JSON matching this exact structure (no markdown backticks):
{
  "examTitle": "string (e.g. Midterm Exam 2026)",
  "extractedRawText": "Clean, full text transcript of all questions from all pages combined, grouped by section",
  "questions": [
    {
      "qNum": "1",
      "topic": "Chapter/Topic Name",
      "marks": 3,
      "questionText": "Full clean question text",
      "answer": "Clear, concise, exam-ready solution"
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

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents,
        config: {
          systemInstruction:
            "You are an expert exam solver. Read EVERY SINGLE attached page from top to bottom. " +
            "Never skip Section B, Section C, Section D, or questions on later pages. " +
            "Return ONLY valid JSON matching the requested schema. Keep answers accurate, concise, and exam-ready.",
          responseMimeType: "application/json",
          thinkingConfig: { thinkingLevel: "MINIMAL" },
        },
      });

      return NextResponse.json(JSON.parse(response.text));
    }

    if (action === "predict") {
      const prompt = `You are an exam pattern analyst. Based on these past papers from ${schoolName} (Grade ${grade}, ${subject}):
${JSON.stringify(pastPapers)}

Analyze the school's recurring chapters, difficulty style, and question formats, then generate a realistic predicted mock paper for their next exam with answers.
Return ONLY valid JSON matching this exact structure (no markdown backticks):
{
  "patternSummary": "2-sentence summary of this school's testing style and high-weightage topics",
  "predictedQuestions": [
    {
      "qNum": "1",
      "topic": "Topic Name",
      "marks": 3,
      "questionText": "Predicted exam question",
      "answer": "Complete answer key"
    }
  ]
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
        config: {
          systemInstruction:
            "You are an expert exam pattern analyst. Return ONLY valid JSON matching the requested schema.",
          responseMimeType: "application/json",
          thinkingConfig: { thinkingLevel: "MINIMAL" },
        },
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
