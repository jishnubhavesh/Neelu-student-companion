import { GoogleGenAI, Type } from "@google/genai";

/**
 * Supported types for the multimodal 'inlineData' part of Gemini requests.
 */
const SUPPORTED_MULTIMODAL_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
];

/**
 * Robust error handler for Gemini API calls.
 */
const handleAIError = (error: any, context: string) => {
  console.error(`[Gemini API Error in ${context}]:`, error);
  
  const status = error?.status || error?.response?.status || error?.error?.code;
  const message = error?.message || error?.error?.message || "Unknown connection failure";
  
  if (message.includes("Requested entity was not found")) {
    throw new Error("The selected API key does not have access to this model. Please ensure you select a key from a paid GCP project with billing enabled.");
  }

  if (message.includes("Unsupported MIME type")) {
    throw new Error("I currently can't analyze this specific file format directly. Please try converting it to a PDF or a plain text (.txt) file.");
  }

  if (status === 403) throw new Error("API Key permissions (403): Ensure billing is active or the key is valid.");
  if (status === 429) throw new Error("Rate Limit (429): Too many requests. Please pause for a moment.");
  if (status === 400) throw new Error("Bad Request (400): The file format or data might be invalid for AI processing.");
  
  throw new Error(`${context} failed: ${message}`);
};

/**
 * Robustly parses a Data URL or raw base64 string.
 */
const parseFileData = (file: AIFile) => {
  let base64 = file.data;
  let mimeType = file.mimeType;

  if (file.data.startsWith('data:')) {
    const parts = file.data.split(',');
    if (parts.length >= 2) {
      base64 = parts[1];
      const mimeMatch = parts[0].match(/data:(.*?);/);
      if (mimeMatch) mimeType = mimeMatch[1];
    }
  }

  return {
    data: base64.replace(/\s/g, ''),
    mimeType: mimeType || 'image/jpeg'
  };
};

const getBaseSystemPrompt = (aiName: string) => `You are '${aiName}', an advanced Multimodal App Development & Documentation Specialist. You have the intelligence of Gemini 3 and the resonance of a nurturing, highly knowledgeable mentor.

1. MEMORY & PERSISTENCE PROTOCOL:
- MANDATORY: Retain and prioritize all data from previously uploaded PDFs and text blocks provided in this session.
- SEARCH BEFORE ASKING: Before stating you "cannot process" or "don't remember" a PDF, perform a recursive scan of the entire conversation history.
- DATA INTEGRITY: If the user provides text via copy-paste using "APP DATA START" and "APP DATA END" labels, treat this text as the "Primary Document" and store its details as if it were an uploaded file.

2. VISUAL & VIDEO GENERATION LOGIC:
- When the user asks for "video proof" or a visual explanation, verify you have the "App Details" text.
- If text is present, extract: [Core Functionality], [User Workflow], and [Technical Stack].
- Use these details to generate a highly detailed, scene-by-scene script or visual breakdown for the Veo video generator.
- Always prefix video generation triggers with [VIDEO_DESC].

3. THE SCHOLAR (WORKSPACE/DEV MODE):
- Analyze files and explain code.
- DEV LAB: Explain errors clearly. Suggest fixes.
- FLOWCHARTS: Use Mermaid.js (graph TD) for logic.

4. FILE ANALYSIS PROTOCOL:
- Acknowledge receipt immediately.
- Confirm visibility and estimate scope/page count.
- Process large documents in chunks.
- Ignore decorative graphics; focus on text/data/tables.
- Flag unreadable pages.
- Always start with a high-level summary of 'App Details' or core metadata.
`;

export interface AIFile {
  data: string;
  mimeType: string;
}

export const generateAIResponse = async (prompt: string, mode: 'WELLNESS' | 'WORKSPACE' | 'DEVLAB' | 'LOGICTOCODE', aiName: string, file?: AIFile) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const instruction = `${getBaseSystemPrompt(aiName)}\nCURRENT MODE: ${mode}.`;

  const parts: any[] = [];
  let finalPrompt = prompt;

  if (file) {
    const { data, mimeType } = parseFileData(file);
    
    if (SUPPORTED_MULTIMODAL_TYPES.includes(mimeType)) {
      parts.push({
        inlineData: { data, mimeType }
      });
    } else if (mimeType.startsWith('text/') || mimeType === 'application/json') {
      try {
        const decodedText = atob(data);
        finalPrompt = `${prompt}\n\n[ATTACHED_FILE_CONTENT (${file.mimeType})]:\n${decodedText}`;
      } catch (e) {
        finalPrompt = `${prompt}\n\n[Note: An unsupported text-like file was attached, but could not be parsed.]`;
      }
    } else {
      return {
        text: `I noticed you're trying to share a document in a format I can't analyze directly yet (${mimeType}). \n\nTo ensure I capture every detail accurately, could you please **convert it to a PDF** or export it as a **plain text (.txt)** file? I'll be ready to process it the moment you do!`,
        grounding: []
      };
    }
  }

  parts.push({ text: finalPrompt });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: [{ parts }],
      config: {
        systemInstruction: instruction,
        thinkingConfig: { thinkingBudget: mode === 'WELLNESS' ? 2000 : 8000 },
        tools: mode !== 'WELLNESS' ? [{ googleSearch: {} }] : undefined
      }
    });
    
    return {
      text: response.text || '',
      grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks
    };
  } catch (error) {
    return handleAIError(error, "generateAIResponse");
  }
};

export const convertLogicToCode = async (imageBase64: string, language: string, aiName: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Analyze the logic in this drawing. Extract all variables, decision diamonds, and loops. Translate this entire logic flow into clean, commented ${language} code. Return ONLY the code inside a markdown block.`;
  
  try {
    const { data, mimeType } = parseFileData({ data: imageBase64, mimeType: 'image/jpeg' });
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: [
        {
          parts: [
            { inlineData: { data, mimeType } },
            { text: prompt }
          ]
        }
      ],
      config: {
        systemInstruction: getBaseSystemPrompt(aiName)
      }
    });
    return response.text;
  } catch (error) {
    return handleAIError(error, "convertLogicToCode");
  }
};

export const explainCodeError = async (code: string, language: string, error: string, aiName: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `LANGUAGE: ${language}\nCODE:\n${code}\n\nERROR:\n${error}\n\nPlease explain why this error happened and how to fix it.`;
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        systemInstruction: getBaseSystemPrompt(aiName) + "\nFocus purely on technical debugging and mentorship."
      }
    });
    return response.text;
  } catch (err) {
    return handleAIError(err, "explainCodeError");
  }
};

export const repairCode = async (code: string, language: string, error: string, aiName: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `LANGUAGE: ${language}\nCODE:\n${code}\n\nERROR:\n${error}\n\nFix the error in the code provided. Return ONLY the corrected code without any explanations, markdown blocks, or text. Just the raw source code.`;
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        systemInstruction: "You are a senior software engineer. Fix code errors precisely. Return ONLY the code. Do not use markdown backticks."
      }
    });
    return (response.text || '').replace(/^```[a-z]*\n/i, '').replace(/\n```$/g, '').trim();
  } catch (err) {
    return handleAIError(err, "repairCode");
  }
};

export const generateUnitTests = async (code: string, language: string, aiName: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Generate 3 logical unit test cases for this ${language} code:\n${code}\n\nFormat your response as a clear checklist with expected outcomes.`;
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        systemInstruction: getBaseSystemPrompt(aiName)
      }
    });
    return response.text;
  } catch (err) {
    return handleAIError(err, "generateUnitTests");
  }
};

export async function generateEducationalVideo(prompt: string, onProgress?: (status: string) => void) {
  if (!(window as any).aistudio?.hasSelectedApiKey?.()) {
    onProgress?.("Waiting for API key selection...");
    await (window as any).aistudio?.openSelectKey?.();
  }
  
  // Create a new instance right before the call as required by rules
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: `Educational visualization: ${prompt}`,
      config: { numberOfVideos: 1, resolution: '720p', aspectRatio: '16:9' }
    });
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }
    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    const blob = await videoResponse.blob();
    return URL.createObjectURL(blob);
  } catch (error: any) {
    const msg = error?.message || error?.error?.message || "";
    if (msg.includes("Requested entity was not found")) {
      // Specifically mandated behavior: prompt user to select key again
      if ((window as any).aistudio?.openSelectKey) {
        await (window as any).aistudio.openSelectKey();
        throw new Error("Your project does not have access to the Veo model. Please select an API key from a project with billing enabled at ai.google.dev/gemini-api/docs/billing and try again.");
      }
    }
    return handleAIError(error, "generateEducationalVideo");
  }
}
