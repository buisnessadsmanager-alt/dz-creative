
import { GoogleGenAI, Type } from "@google/genai";
import { ShootConfig, AlgerianContext, ModelType, MarketingSuggestion } from "../types";

const ensureBase64 = (data: string) => data.includes('base64,') ? data.split('base64,')[1] : data;

export const generateEcomShoot = async (
  base64Image: string,
  productName: string,
  angle: string,
  backgroundColor: string
): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const colorDesc = backgroundColor.startsWith('#') ? `the hex color ${backgroundColor}` : backgroundColor;

    const fullPrompt = `STRICT SYSTEM DIRECTIVE: 
    Act as a master commercial product photographer. 
    Subject: "${productName}". 
    Angle requested: ${angle}.
    Environment: Infinite studio cove with solid background ${colorDesc}.
    Shadows: Professional soft-contact ambient occlusion shadow at the base of the product only.
    MANDATORY: Keep the original product's geometry, branding, and colors EXACTLY as shown in the reference image. Do NOT add decorative elements. 
    Quality: Photorealistic, 8K, commercial grade, clean sharp edges.`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    { inlineData: { data: ensureBase64(base64Image), mimeType: 'image/png' } },
                    { text: fullPrompt },
                ],
            },
        });

        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        throw new Error("Aucune image générée");
    } catch (error) {
        console.error("E-commerce Generation Error:", error);
        throw error;
    }
};

export const analyzeProductMarketing = async (base64Image: string): Promise<MarketingSuggestion[]> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: {
                parts: [
                    { inlineData: { data: ensureBase64(base64Image), mimeType: 'image/png' } },
                    { text: `En tant qu'expert en marketing pour le marché algérien (agence publicitaire), analysez ce produit. 
                    Identifiez les 10 angles marketing les plus impactants et variés qui mettent le produit au centre de l'attention. 
                    Soyez créatif : explorez des thèmes de luxe, de tradition, de modernité urbaine, de fraîcheur, de technologie, etc.
                    Pour chaque angle, déterminez :
                    1. Un titre accrocheur (l'Angle).
                    2. Pourquoi cet angle est puissant pour le consommateur algérien.
                    3. La mise en scène visuelle précise pour le shooting.
                    4. Un Ad Copy (texte publicitaire) percutant en ARABE ALGERIEN (Darija ou Fusha).
                    5. Un Ad Copy (texte publicitaire) percutant en FRANÇAIS.
                    Répondez en JSON strict.` }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            angle: { type: Type.STRING, description: "Titre de l'angle marketing." },
                            description: { type: Type.STRING, description: "L'explication de l'impact psychologique." },
                            context_visual: { type: Type.STRING, description: "Détails précis de la mise en scène visuelle." },
                            adCopyAr: { type: Type.STRING, description: "Texte publicitaire en Arabe." },
                            adCopyFr: { type: Type.STRING, description: "Texte publicitaire en Français." },
                        },
                        required: ["angle", "description", "context_visual", "adCopyAr", "adCopyFr"],
                    }
                }
            }
        });
        const text = response.text || "[]";
        return JSON.parse(text);
    } catch (error) {
        console.error("Marketing Analysis Error:", error);
        return [];
    }
};

export const generateShoot = async (base64Image: string, config: ShootConfig): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const marketingContext = config.selectedSuggestion ? 
    `Focus specifically on this marketing angle: ${config.selectedSuggestion}. ` : '';

  const fullPrompt = `ADVERTISING MASTERPIECE: 
  Product: "${config.productName}". 
  Strategic Angle: ${marketingContext}
  Environment: ${config.context}. 
  Vibe: ${config.vibe}. 
  Lighting: High-end commercial lighting that emphasizes the product details.
  Constraint: Keep the product branding and shape 100% authentic. 
  Final Goal: A photo that looks like it belongs on a billboard in Algiers or Oran.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: ensureBase64(base64Image), mimeType: 'image/png' } },
          { text: fullPrompt },
        ],
      },
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("Génération échouée");
  } catch (error) {
    throw error;
  }
};

export const generateVariation = async (
  base64Image: string, 
  style: string, 
  customInstruction: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const fullPrompt = `PRO PHOTO EDITING TASK:
  Style to apply: ${style}.
  Custom user instruction: ${customInstruction || "Enhance the overall artistic quality."}.
  MANDATORY: Preserve the exact shape, labels, and identity of the main product in the image. 
  Only change the lighting, background style, and color grading to match the theme: ${style}. 
  Output should look like a professional high-budget ad.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: ensureBase64(base64Image), mimeType: 'image/png' } },
          { text: fullPrompt },
        ],
      },
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("Variation failed");
  } catch (error) {
    console.error("Variation Generation Error:", error);
    throw error;
  }
};
