import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { action, schoolName, grade, subject, paperText, imageBase64, mimeType, pastPapers } = await req.json();
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    if (action === "solve") {
      const prompt = `You are an expert academic tutor. Analyze this exam paper for ${schoolName} (Grade ${grade}, ${subject}).
Extract all questions, identify the chapter/topic and marks for each, and write clear step-by-step solutions.
Return ONLY valid JSON matching this exact structure (no markdown backticks):
{
  "examTitle": "string (e.g. Midterm Exam 2026)",
  "questions": [
    {
      "qNum": "1",
      "topic": "Chapter/Topic Name",
      "marks": 3,
      "questionText": "Full question text",
      "answer": "Clear, step-by-step solution"
    }
  ]
}`;

      const contents = imageBase64
        ? [{ inlineData: { data: imageBase64, mimeType: mimeType || "image/jpeg" } }, prompt]
        : `${prompt}\n\nQuestion Paper Text:\n${paperText}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: { responseMimeType: "application/json" },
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
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });

      return NextResponse.json(JSON.parse(response.text));
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "AI processing failed" }, { status: 500 });
  }
}
