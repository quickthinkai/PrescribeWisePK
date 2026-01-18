
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { AnalysisResult, Language } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const analyzePrescription = async (
  base64Image: string, 
  lang: Language, 
  otherConditions: string
): Promise<AnalysisResult> => {
  const model = "gemini-3-pro-preview";
  const isTextOnly = !base64Image || base64Image.length < 50;

  const prompt = `
    Context: Medical Prescription Assistant for Pakistan.
    User Selected Language: ${lang === 'en' ? 'English' : 'Urdu'}.
    User's other health conditions: ${otherConditions || 'None'}.

    Instructions:
    1. Extract/Analyze medicine info.
    2. Identify purpose (why it's used).
    3. Find cheaper Pakistani brand alternatives.
    
    IMPORTANT PRICING RULES:
    - approxPricePKR must be a PURE NUMBER (e.g., 3.5). Do NOT include "Rs" or "per tablet" in the NUMBER field.
    - suggestedBrandPrice must be a PURE NUMBER.
    
    TRANSLATION RULE (CRITICAL FOR URDU):
    If the language is 'Urdu', you MUST translate EVERY descriptive field into professional Urdu script (NOT Roman Urdu):
    - purpose: (e.g., "یہ دوا بخار اور جسمانی درد کو کم کرنے کے لیے استعمال ہوتی ہے")
    - suggestedBrandPricePerItem: (e.g., "4.5 روپے فی گولی")
    - pricePerItem for alternatives: (e.g., "3.5 روپے فی گولی")
    - recommendedFoods: List in Urdu (e.g., "تازہ پھلوں کا جوس")
    - restrictedFoods: List in Urdu (e.g., "الکحل اور چکنائی والی اشیاء")
    - summaryNote: Professional Urdu summary.
    - disclaimer: Full medical disclaimer in Urdu.

    Medicine names (e.g., Paracetamol) stay in English script.

    FOR IMAGES:
    For each alternative brand, provide a 'visualDescriptor' string that describes what the packaging or the pill generally looks like (e.g., "A box of white tablets", "Red syrup bottle").

    ${isTextOnly ? 'Input Medicine: ' + base64Image : 'Input: [Prescription Image Provided]'}`;

  const contents = isTextOnly 
    ? [{ parts: [{ text: prompt }] }]
    : [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image.split(',')[1] || base64Image
            }
          }
        ]
      }
    ];

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: model,
    contents: contents,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          medicines: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                originalName: { type: Type.STRING },
                activeIngredient: { type: Type.STRING },
                strength: { type: Type.STRING },
                dosageForm: { type: Type.STRING },
                dosageInstruction: { type: Type.STRING },
                frequency: { type: Type.STRING },
                duration: { type: Type.STRING },
                purpose: { type: Type.STRING },
                suggestedBrandPrice: { type: Type.NUMBER },
                suggestedBrandPricePerItem: { type: Type.STRING },
                uncertaintyNote: { type: Type.STRING },
                alternatives: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      brandName: { type: Type.STRING },
                      manufacturer: { type: Type.STRING },
                      approxPricePKR: { type: Type.NUMBER },
                      pricePerItem: { type: Type.STRING },
                      visualDescriptor: { type: Type.STRING }
                    }
                  }
                }
              }
            }
          },
          recommendedFoods: { type: Type.ARRAY, items: { type: Type.STRING } },
          restrictedFoods: { type: Type.ARRAY, items: { type: Type.STRING } },
          confidenceLevel: { type: Type.STRING },
          summaryNote: { type: Type.STRING },
          disclaimer: { type: Type.STRING }
        }
      }
    }
  });

  return JSON.parse(response.text || "{}") as AnalysisResult;
};

export const generateMedicineImage = async (descriptor: string): Promise<string | null> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `A clean, professional medical product photography of ${descriptor}. Studio lighting, white background, high quality.`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      },
    });
    
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
  } catch (e) {
    console.error("Image generation failed", e);
  }
  return null;
};
