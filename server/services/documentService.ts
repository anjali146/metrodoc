import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { storage } from "../storage";
import { aiService } from "./aiService";
import type { Document, InsertDocument } from "@shared/schema";

export interface UploadedFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  destination: string;
  filename: string;
  path: string;
  buffer?: Buffer;
}

export class DocumentService {
  private uploadDir = "uploads";

  constructor() {
    this.ensureUploadDir();
  }

  private async ensureUploadDir() {
    try {
      await fs.access(this.uploadDir);
    } catch {
      await fs.mkdir(this.uploadDir, { recursive: true });
    }
  }

  // Configure multer for file uploads
  getUploadMiddleware() {
    return multer({
      storage: multer.diskStorage({
        destination: (req, file, cb) => {
          cb(null, this.uploadDir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
          cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
        }
      }),
      limits: {
        fileSize: 50 * 1024 * 1024, // 50MB limit
      },
      fileFilter: (req, file, cb) => {
        const allowedTypes = [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/jpeg',
          'image/png',
          'image/gif',
          'text/plain',
          'application/json', // For WhatsApp exports
          'message/rfc822', // For email files
        ];
        
        if (allowedTypes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error(`Unsupported file type: ${file.mimetype}`));
        }
      }
    }).array('files', 10); // Allow up to 10 files
  }

  // Process uploaded document
  async processUploadedDocument(
    file: UploadedFile,
    userId: string,
    department: string
  ): Promise<Document> {
    try {
      // Create document record
      const documentData: InsertDocument = {
        filename: file.filename,
        originalFilename: file.originalname,
        mimeType: file.mimetype,
        fileSize: file.size,
        filePath: file.path,
        status: "processing",
        department: department as any,
        uploadedBy: userId,
        processingStartedAt: new Date(),
      };

      const document = await storage.createDocument(documentData);

      // Start processing in background
      this.processDocumentContent(document.id, file.path).catch(error => {
        console.error(`Failed to process document ${document.id}:`, error);
        // Update document status to failed
        storage.updateDocument(document.id, { 
          status: "failed",
          metadata: { error: error.message }
        });
      });

      return document;
    } catch (error) {
      console.error("Failed to process uploaded document:", error);
      throw error;
    }
  }

  // Process document content with AI
  private async processDocumentContent(documentId: string, filePath: string) {
    try {
      // Log processing start
      await storage.createProcessingLog({
        documentId,
        step: "start",
        status: "started",
      });

      const startTime = Date.now();
      
      // Extract text based on file type
      let extractedText = "";
      let imageBase64: string | undefined;

      const fileBuffer = await fs.readFile(filePath);
      
      if (filePath.toLowerCase().endsWith('.pdf')) {
        // For PDF processing, we would typically use a PDF library
        // For now, we'll simulate text extraction
        extractedText = await this.extractTextFromPDF(fileBuffer);
      } else if (filePath.match(/\.(jpg|jpeg|png|gif)$/i)) {
        // Convert image to base64 for OCR
        imageBase64 = fileBuffer.toString('base64');
      } else if (filePath.match(/\.(txt|json)$/i)) {
        extractedText = fileBuffer.toString('utf-8');
      }

      // Log OCR step
      await storage.createProcessingLog({
        documentId,
        step: "ocr",
        status: "started",
      });

      // Process with AI
      const aiResults = await aiService.processDocument(extractedText, undefined, imageBase64);

      const processingTime = Date.now() - startTime;

      // Log completion
      await storage.createProcessingLog({
        documentId,
        step: "ocr",
        status: "completed",
        result: aiResults,
        processingTime,
      });

      // Update document with results
      const updateData: Partial<Document> = {
        status: "processed",
        extractedText: aiResults.ocr?.text || extractedText,
        summary: aiResults.summary.summary,
        translatedText: aiResults.translation?.translatedText,
        detectedLanguage: aiResults.translation?.detectedLanguage || aiResults.ocr?.language,
        department: aiResults.classification.department as any,
        processingCompletedAt: new Date(),
        metadata: {
          aiResults,
          processingTime,
          keyPoints: aiResults.summary.keyPoints,
          classificationConfidence: aiResults.classification.confidence,
        },
      };

      await storage.updateDocument(documentId, updateData);

      // Create alert for completion
      await storage.createAlert({
        type: "system",
        severity: "low",
        title: "Document Processing Complete",
        message: `Document has been successfully processed and is ready for review.`,
        documentId,
      });

    } catch (error) {
      console.error(`Document processing failed for ${documentId}:`, error);
      
      // Log failure
      await storage.createProcessingLog({
        documentId,
        step: "processing",
        status: "failed",
        error: (error as Error)?.message || 'Unknown error',
      });

      // Update document status
      await storage.updateDocument(documentId, {
        status: "failed",
        metadata: { error: (error as Error)?.message || 'Unknown error' }
      });

      // Create error alert
      await storage.createAlert({
        type: "system",
        severity: "high",
        title: "Document Processing Failed",
        message: `Failed to process document: ${(error as Error)?.message || 'Unknown error'}`,
        documentId,
      });

      throw error;
    }
  }

  // Simple PDF text extraction (placeholder - in production use pdf-parse or similar)
  private async extractTextFromPDF(buffer: Buffer): Promise<string> {
    // This is a placeholder. In production, use libraries like pdf-parse
    // For now, return empty string to trigger OCR processing
    return "";
  }

  // Get file content for preview
  async getFileContent(filePath: string): Promise<Buffer> {
    try {
      return await fs.readFile(filePath);
    } catch (error) {
      console.error("Failed to read file:", error);
      throw new Error("File not found");
    }
  }

  // Delete file from disk
  async deleteFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      console.error("Failed to delete file:", error);
      // Don't throw error if file doesn't exist
    }
  }
}

export const documentService = new DocumentService();
