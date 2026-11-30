import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req) {
  try {
    const { topic, difficulty, count } = await req.json();

    const prompt = `Generate a ${difficulty} level quiz about "${topic}" with ${count} multiple-choice questions.
    Provide 4 distinct options for each question, the exact matching correctAnswer string from the options, and a clear 1-sentence explanation.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              correctAnswer: { type: Type.STRING },
              explanation: { type: Type.STRING },
            },
            required: ["question", "options", "correctAnswer", "explanation"],
          },
        },
      },
    });

    const quiz = JSON.parse(response.text);
    return NextResponse.json({ quiz });
  } catch (error) {
    console.error("Quiz API Error:", error);
    return NextResponse.json(
      { error: "Failed to generate quiz. Check API key or try again." },
      { status: 500 }
    );
  }
}
