import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

// Initialize Gemini client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { imageUrl } = body;

    if (!imageUrl) {
      return NextResponse.json({ success: false, error: "No image URL provided" }, { status: 400 });
    }

    // Fetch the image from the Supabase public URL and convert to Base64
    const imageResponse = await fetch(imageUrl);
    const arrayBuffer = await imageResponse.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = imageResponse.headers.get('content-type') || 'image/jpeg';

    // Call the Gemini model and force a JSON response
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: [
        {
          role: "user",
          parts: [
            { 
              text: `You are an expert data extraction assistant. Look at this certificate and extract the following into a JSON object:
              - "workerName": The full name of the person receiving the certificate.
              - "certName": The name or title of the certification (e.g., OSHA 30, CompTIA, CISSP, etc).
              - "expirationDate": The expiration date formatted as YYYY-MM-DD. If only an issue date is present, add 1 year. If no date is found, return an empty string.` 
            },
            { 
              inlineData: { data: base64Data, mimeType: mimeType } 
            }
          ],
        }
      ],
      config: {
        responseMimeType: "application/json",
      }
    });

    const extractedData = JSON.parse(response?.text || "{}");

    return NextResponse.json({ 
      success: true, 
      data: extractedData 
    });

  } catch (error: any) {
    console.error("AI Extraction Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to extract data" }, 
      { status: 500 }
    );
  }
}