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
Extract all questions cleanly (fixing any minor OCR typos), identify the chapter/topic and marks for each, and write clear step-by-step solutions.

Return ONLY valid JSON matching this exact structure (no markdown backticks):
{
  "examTitle": "string (e.g. Midterm Exam 2026)",
  "extractedRawText": "Clean, full text transcript of all questions from all pages combined",
  "questions": [
    {
      "qNum": "1",
      "topic": "Chapter/Topic Name",
      "marks": 3,
      "questionText": "Full clean question text",
      "answer": "Clear, step-by-step solution"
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
        model: "gemini-2.5-flash-lite",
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
       model: "gemini-2.5-flash-lite",
        contents: prompt,
        config: { responseMimeType: "application/json" },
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
