import {
  users,
  documents,
  processingLogs,
  alerts,
  type User,
  type UpsertUser,
  type Document,
  type InsertDocument,
  type ProcessingLog,
  type InsertProcessingLog,
  type Alert,
  type InsertAlert,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, like, count, sql } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Document operations
  createDocument(document: InsertDocument): Promise<Document>;
  getDocument(id: string): Promise<Document | undefined>;
  getDocuments(options?: {
    userId?: string;
    department?: string;
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ documents: Document[]; total: number }>;
  updateDocument(id: string, updates: Partial<Document>): Promise<Document>;
  deleteDocument(id: string): Promise<void>;
  getRecentDocuments(userId: string, limit?: number): Promise<Document[]>;
  
  // Processing logs
  createProcessingLog(log: InsertProcessingLog): Promise<ProcessingLog>;
  getProcessingLogs(documentId: string): Promise<ProcessingLog[]>;
  
  // Alerts
  createAlert(alert: InsertAlert): Promise<Alert>;
  getAlerts(userId: string, options?: { isRead?: boolean; limit?: number }): Promise<Alert[]>;
  updateAlert(id: string, updates: Partial<Alert>): Promise<Alert>;
  
  // Dashboard stats
  getDashboardStats(userId?: string, department?: string): Promise<{
    totalDocuments: number;
    processedToday: number;
    pendingReview: number;
    aiProcessingRate: number;
    departmentBreakdown: { department: string; count: number }[];
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations (IMPORTANT) these user operations are mandatory for Replit Auth.
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Document operations
  async createDocument(document: InsertDocument): Promise<Document> {
    const [doc] = await db.insert(documents).values(document).returning();
    return doc;
  }

  async getDocument(id: string): Promise<Document | undefined> {
    const [document] = await db.select().from(documents).where(eq(documents.id, id));
    return document;
  }

  async getDocuments(options: {
    userId?: string;
    department?: string;
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ documents: Document[]; total: number }> {
    const { userId, department, status, search, limit = 50, offset = 0 } = options;

    let query = db.select().from(documents);
    let countQuery = db.select({ count: count() }).from(documents);

    const conditions = [];
    if (userId) conditions.push(eq(documents.uploadedBy, userId));
    if (department) conditions.push(eq(documents.department, department as any));
    if (status) conditions.push(eq(documents.status, status as any));
    if (search) {
      conditions.push(
        or(
          like(documents.filename, `%${search}%`),
          like(documents.title, `%${search}%`),
          like(documents.description, `%${search}%`)
        )
      );
    }

    if (conditions.length > 0) {
      const whereCondition = conditions.length === 1 ? conditions[0] : and(...conditions);
      query = query.where(whereCondition);
      countQuery = countQuery.where(whereCondition);
    }

    const [docsResult, totalResult] = await Promise.all([
      query.orderBy(desc(documents.createdAt)).limit(limit).offset(offset),
      countQuery,
    ]);

    return {
      documents: docsResult,
      total: totalResult[0]?.count || 0,
    };
  }

  async updateDocument(id: string, updates: Partial<Document>): Promise<Document> {
    const [document] = await db
      .update(documents)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(documents.id, id))
      .returning();
    return document;
  }

  async deleteDocument(id: string): Promise<void> {
    await db.delete(documents).where(eq(documents.id, id));
  }

  async getRecentDocuments(userId: string, limit = 10): Promise<Document[]> {
    return await db
      .select()
      .from(documents)
      .where(eq(documents.uploadedBy, userId))
      .orderBy(desc(documents.createdAt))
      .limit(limit);
  }

  // Processing logs
  async createProcessingLog(log: InsertProcessingLog): Promise<ProcessingLog> {
    const [processingLog] = await db.insert(processingLogs).values(log).returning();
    return processingLog;
  }

  async getProcessingLogs(documentId: string): Promise<ProcessingLog[]> {
    return await db
      .select()
      .from(processingLogs)
      .where(eq(processingLogs.documentId, documentId))
      .orderBy(desc(processingLogs.createdAt));
  }

  // Alerts
  async createAlert(alert: InsertAlert): Promise<Alert> {
    const [alertRecord] = await db.insert(alerts).values(alert).returning();
    return alertRecord;
  }

  async getAlerts(userId: string, options: { isRead?: boolean; limit?: number } = {}): Promise<Alert[]> {
    const { isRead, limit = 50 } = options;

    let query = db.select().from(alerts).where(eq(alerts.userId, userId));

    if (isRead !== undefined) {
      query = query.where(and(eq(alerts.userId, userId), eq(alerts.isRead, isRead)));
    }

    return await query.orderBy(desc(alerts.createdAt)).limit(limit);
  }

  async updateAlert(id: string, updates: Partial<Alert>): Promise<Alert> {
    const [alert] = await db
      .update(alerts)
      .set(updates)
      .where(eq(alerts.id, id))
      .returning();
    return alert;
  }

  // Dashboard stats
  async getDashboardStats(userId?: string, department?: string): Promise<{
    totalDocuments: number;
    processedToday: number;
    pendingReview: number;
    aiProcessingRate: number;
    departmentBreakdown: { department: string; count: number }[];
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Base conditions
    const baseConditions = [];
    if (userId) baseConditions.push(eq(documents.uploadedBy, userId));
    if (department) baseConditions.push(eq(documents.department, department as any));

    const whereClause = baseConditions.length > 0 ? and(...baseConditions) : undefined;

    // Get total documents
    const totalDocsResult = await db
      .select({ count: count() })
      .from(documents)
      .where(whereClause);

    // Get documents processed today
    const processedTodayResult = await db
      .select({ count: count() })
      .from(documents)
      .where(
        whereClause
          ? and(
              whereClause,
              eq(documents.status, "processed"),
              and(
                sql`${documents.processingCompletedAt} >= ${today}`,
                sql`${documents.processingCompletedAt} < ${tomorrow}`
              )
            )
          : and(
              eq(documents.status, "processed"),
              and(
                sql`${documents.processingCompletedAt} >= ${today}`,
                sql`${documents.processingCompletedAt} < ${tomorrow}`
              )
            )
      );

    // Get pending review documents
    const pendingReviewResult = await db
      .select({ count: count() })
      .from(documents)
      .where(
        whereClause
          ? and(whereClause, eq(documents.status, "processing"))
          : eq(documents.status, "processing")
      );

    // Get department breakdown
    const departmentBreakdownResult = await db
      .select({
        department: documents.department,
        count: count(),
      })
      .from(documents)
      .where(whereClause)
      .groupBy(documents.department);

    // Calculate AI processing rate (simple mock calculation)
    const totalDocs = totalDocsResult[0]?.count || 0;
    const processedDocs = await db
      .select({ count: count() })
      .from(documents)
      .where(
        whereClause
          ? and(whereClause, eq(documents.status, "processed"))
          : eq(documents.status, "processed")
      );

    const aiProcessingRate = totalDocs > 0 ? (processedDocs[0]?.count || 0) / totalDocs : 0;

    return {
      totalDocuments: totalDocs,
      processedToday: processedTodayResult[0]?.count || 0,
      pendingReview: pendingReviewResult[0]?.count || 0,
      aiProcessingRate: Math.round(aiProcessingRate * 100 * 100) / 100, // Percentage with 2 decimals
      departmentBreakdown: departmentBreakdownResult.map(row => ({
        department: row.department,
        count: row.count,
      })),
    };
  }
}

export const storage = new DatabaseStorage();
