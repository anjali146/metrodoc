import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { documentService } from "./services/documentService";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertDocumentSchema, DocumentStatus, Department } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Document upload
  app.post("/api/documents/upload", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      const upload = documentService.getUploadMiddleware();
      
      upload(req, res, async (err) => {
        if (err) {
          console.error("Upload error:", err);
          return res.status(400).json({ message: err.message });
        }

        const files = req.files as any[];
        if (!files || files.length === 0) {
          return res.status(400).json({ message: "No files uploaded" });
        }

        try {
          const uploadedDocuments = [];
          
          for (const file of files) {
            const document = await documentService.processUploadedDocument(
              file,
              userId,
              user.department
            );
            uploadedDocuments.push(document);
          }

          res.json({
            message: "Files uploaded successfully",
            documents: uploadedDocuments,
          });
        } catch (error) {
          console.error("Processing error:", error);
          res.status(500).json({ message: "Failed to process uploaded files" });
        }
      });
    } catch (error) {
      console.error("Upload route error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get documents
  app.get("/api/documents", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      const {
        page = "1",
        limit = "20",
        department,
        status,
        search,
      } = req.query;

      const offset = (parseInt(page) - 1) * parseInt(limit);
      
      // Admin can see all documents, others see their department's
      const documentOptions = {
        userId: user?.role !== "admin" ? userId : undefined,
        department: user?.role !== "admin" ? user?.department : department,
        status,
        search,
        limit: parseInt(limit),
        offset,
      };

      const result = await storage.getDocuments(documentOptions);
      res.json(result);
    } catch (error) {
      console.error("Get documents error:", error);
      res.status(500).json({ message: "Failed to fetch documents" });
    }
  });

  // Get single document
  app.get("/api/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);

      const document = await storage.getDocument(id);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      // Check access permissions
      if (user?.role !== "admin" && document.uploadedBy !== userId && document.department !== user?.department) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(document);
    } catch (error) {
      console.error("Get document error:", error);
      res.status(500).json({ message: "Failed to fetch document" });
    }
  });

  // Update document
  app.put("/api/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);

      const document = await storage.getDocument(id);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      // Check permissions
      if (user?.role !== "admin" && document.uploadedBy !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const updateSchema = z.object({
        title: z.string().optional(),
        description: z.string().optional(),
        isBookmarked: z.boolean().optional(),
        tags: z.array(z.string()).optional(),
      });

      const validatedData = updateSchema.parse(req.body);
      const updatedDocument = await storage.updateDocument(id, validatedData);
      
      res.json(updatedDocument);
    } catch (error) {
      console.error("Update document error:", error);
      res.status(500).json({ message: "Failed to update document" });
    }
  });

  // Delete document
  app.delete("/api/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);

      const document = await storage.getDocument(id);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      // Check permissions
      if (user?.role !== "admin" && document.uploadedBy !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      await storage.deleteDocument(id);
      await documentService.deleteFile(document.filePath);
      
      res.json({ message: "Document deleted successfully" });
    } catch (error) {
      console.error("Delete document error:", error);
      res.status(500).json({ message: "Failed to delete document" });
    }
  });

  // Get recent documents
  app.get("/api/documents/recent/:limit?", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.params.limit) || 10;
      
      const documents = await storage.getRecentDocuments(userId, limit);
      res.json(documents);
    } catch (error) {
      console.error("Get recent documents error:", error);
      res.status(500).json({ message: "Failed to fetch recent documents" });
    }
  });

  // Get dashboard stats
  app.get("/api/dashboard/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      const stats = await storage.getDashboardStats(
        user.role === "admin" ? undefined : userId,
        user.role === "admin" ? undefined : user.department
      );
      
      res.json(stats);
    } catch (error) {
      console.error("Get dashboard stats error:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Get alerts
  app.get("/api/alerts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { isRead, limit = "50" } = req.query;
      
      const alerts = await storage.getAlerts(userId, {
        isRead: isRead !== undefined ? isRead === "true" : undefined,
        limit: parseInt(limit),
      });
      
      res.json(alerts);
    } catch (error) {
      console.error("Get alerts error:", error);
      res.status(500).json({ message: "Failed to fetch alerts" });
    }
  });

  // Mark alert as read
  app.put("/api/alerts/:id/read", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;

      const alert = await storage.updateAlert(id, { isRead: true });
      res.json(alert);
    } catch (error) {
      console.error("Mark alert read error:", error);
      res.status(500).json({ message: "Failed to mark alert as read" });
    }
  });

  // Download document file
  app.get("/api/documents/:id/download", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);

      const document = await storage.getDocument(id);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      // Check access permissions
      if (user?.role !== "admin" && document.uploadedBy !== userId && document.department !== user?.department) {
        return res.status(403).json({ message: "Access denied" });
      }

      const fileContent = await documentService.getFileContent(document.filePath);
      
      res.setHeader('Content-Disposition', `attachment; filename="${document.originalFilename}"`);
      res.setHeader('Content-Type', document.mimeType);
      res.send(fileContent);
    } catch (error) {
      console.error("Download document error:", error);
      res.status(500).json({ message: "Failed to download document" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
