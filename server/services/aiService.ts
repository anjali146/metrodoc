import OpenAI from "openai";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key" 
});

export interface OCRResult {
  text: string;
  confidence: number;
  language: string;
}

export interface TranslationResult {
  translatedText: string;
  detectedLanguage: string;
  targetLanguage: string;
}

export interface SummarizationResult {
  summary: string;
  keyPoints: string[];
  wordCount: number;
}

export interface ClassificationResult {
  department: string;
  confidence: number;
  reasoning: string;
}

export class AIService {
  // OCR for text extraction from images/PDFs
  async extractTextFromImage(base64Image: string): Promise<OCRResult> {
    try {
      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are an OCR specialist. Extract all text from the provided image with high accuracy. Detect the primary language. Respond with JSON in this format: { \"text\": \"extracted text\", \"confidence\": 0.95, \"language\": \"english\" }"
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Please extract all text from this image and identify the primary language."
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`
                }
              }
            ],
          },
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 2048,
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return {
        text: result.text || "",
        confidence: result.confidence || 0.8,
        language: result.language || "unknown"
      };
    } catch (error: any) {
      console.error("OCR extraction failed:", error);
      throw new Error("Failed to extract text from image: " + (error?.message || 'Unknown error'));
    }
  }

  // Translation service for Malayalam <-> English
  async translateText(text: string, targetLanguage: "malayalam" | "english" = "english"): Promise<TranslationResult> {
    try {
      const prompt = targetLanguage === "english" 
        ? "Translate the following text to English. If it's already in English, return it as-is. Also detect the source language."
        : "Translate the following text to Malayalam. If it's already in Malayalam, return it as-is. Also detect the source language.";

      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: `You are a professional translator specializing in Malayalam and English. ${prompt} Respond with JSON in this format: { "translatedText": "translated content", "detectedLanguage": "source language", "targetLanguage": "${targetLanguage}" }`
          },
          {
            role: "user",
            content: text,
          },
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return {
        translatedText: result.translatedText || text,
        detectedLanguage: result.detectedLanguage || "unknown",
        targetLanguage: targetLanguage
      };
    } catch (error: any) {
      console.error("Translation failed:", error);
      throw new Error("Failed to translate text: " + (error?.message || 'Unknown error'));
    }
  }

  // Document summarization
  async summarizeDocument(text: string): Promise<SummarizationResult> {
    try {
      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are a document analysis expert. Create a concise summary and extract key points from the provided text. Focus on important information, decisions, and actionable items. Respond with JSON in this format: { \"summary\": \"brief summary\", \"keyPoints\": [\"point1\", \"point2\"], \"wordCount\": 150 }"
          },
          {
            role: "user",
            content: `Please summarize this document and extract key points:\n\n${text}`,
          },
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return {
        summary: result.summary || "",
        keyPoints: result.keyPoints || [],
        wordCount: result.wordCount || 0
      };
    } catch (error: any) {
      console.error("Summarization failed:", error);
      throw new Error("Failed to summarize document: " + (error?.message || 'Unknown error'));
    }
  }

  // Department classification
  async classifyDocument(text: string, title?: string): Promise<ClassificationResult> {
    try {
      const departments = ["admin", "hr", "legal", "safety", "engineering", "procurement"];
      const content = title ? `Title: ${title}\n\nContent: ${text}` : text;

      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: `You are a document classifier for a metro rail organization (KMRL). Classify documents into one of these departments: ${departments.join(", ")}. Consider the content, terminology, and context. Respond with JSON in this format: { "department": "department_name", "confidence": 0.95, "reasoning": "explanation of classification" }`
          },
          {
            role: "user",
            content: `Please classify this document:\n\n${content}`,
          },
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return {
        department: departments.includes(result.department) ? result.department : "admin",
        confidence: result.confidence || 0.7,
        reasoning: result.reasoning || "Classified based on content analysis"
      };
    } catch (error: any) {
      console.error("Classification failed:", error);
      throw new Error("Failed to classify document: " + (error?.message || 'Unknown error'));
    }
  }

  // Comprehensive document processing
  async processDocument(text: string, title?: string, imageBase64?: string): Promise<{
    ocr?: OCRResult;
    translation?: TranslationResult;
    summary: SummarizationResult;
    classification: ClassificationResult;
  }> {
    const results: any = {};

    try {
      // OCR if image is provided
      if (imageBase64) {
        results.ocr = await this.extractTextFromImage(imageBase64);
        // Use OCR text if original text is empty/short
        if (!text || text.length < 50) {
          text = results.ocr.text;
        }
      }

      // Translation (only if text appears to be Malayalam)
      if (this.detectMalayalam(text)) {
        results.translation = await this.translateText(text, "english");
        text = results.translation.translatedText; // Use translated text for further processing
      }

      // Parallel processing of summary and classification
      const [summary, classification] = await Promise.all([
        this.summarizeDocument(text),
        this.classifyDocument(text, title)
      ]);

      results.summary = summary;
      results.classification = classification;

      return results;
    } catch (error: any) {
      console.error("Document processing failed:", error);
      throw new Error("Failed to process document: " + (error?.message || 'Unknown error'));
    }
  }

  // Simple Malayalam detection (basic heuristic)
  private detectMalayalam(text: string): boolean {
    // Malayalam Unicode range: \u0D00-\u0D7F
    const malayalamPattern = /[\u0D00-\u0D7F]/;
    return malayalamPattern.test(text);
  }
}

export const aiService = new AIService();
