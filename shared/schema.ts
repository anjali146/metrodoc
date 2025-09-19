import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User roles enum
export const userRoleEnum = pgEnum("user_role", [
  "admin",
  "hr", 
  "legal",
  "safety",
  "engineering",
  "procurement"
]);

// Document status enum
export const documentStatusEnum = pgEnum("document_status", [
  "uploading",
  "processing", 
  "processed",
  "failed",
  "archived"
]);

// Department enum
export const departmentEnum = pgEnum("department", [
  "admin",
  "hr",
  "legal", 
  "safety",
  "engineering",
  "procurement"
]);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: userRoleEnum("role").default("admin").notNull(),
  department: departmentEnum("department").default("admin").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Documents table
export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  filename: varchar("filename").notNull(),
  originalFilename: varchar("original_filename").notNull(),
  mimeType: varchar("mime_type").notNull(),
  fileSize: integer("file_size").notNull(),
  filePath: varchar("file_path").notNull(),
  status: documentStatusEnum("status").default("uploading").notNull(),
  department: departmentEnum("department").notNull(),
  uploadedBy: varchar("uploaded_by").references(() => users.id),
  title: varchar("title"),
  description: text("description"),
  extractedText: text("extracted_text"),
  summary: text("summary"),
  translatedText: text("translated_text"),
  detectedLanguage: varchar("detected_language"),
  tags: jsonb("tags").$type<string[]>().default([]),
  metadata: jsonb("metadata").$type<Record<string, any>>().default({}),
  isBookmarked: boolean("is_bookmarked").default(false),
  processingStartedAt: timestamp("processing_started_at"),
  processingCompletedAt: timestamp("processing_completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Processing logs table
export const processingLogs = pgTable("processing_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").references(() => documents.id).notNull(),
  step: varchar("step").notNull(), // ocr, translation, summarization, classification
  status: varchar("status").notNull(), // started, completed, failed
  result: jsonb("result"),
  error: text("error"),
  processingTime: integer("processing_time"), // milliseconds
  createdAt: timestamp("created_at").defaultNow(),
});

// Alerts table
export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: varchar("type").notNull(), // safety, compliance, system, expiry
  severity: varchar("severity").notNull(), // low, medium, high, critical
  title: varchar("title").notNull(),
  message: text("message").notNull(),
  userId: varchar("user_id").references(() => users.id),
  documentId: varchar("document_id").references(() => documents.id),
  isRead: boolean("is_read").default(false),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  documents: many(documents),
  alerts: many(alerts),
}));

export const documentsRelations = relations(documents, ({ one, many }) => ({
  uploadedBy: one(users, {
    fields: [documents.uploadedBy],
    references: [users.id],
  }),
  processingLogs: many(processingLogs),
  alerts: many(alerts),
}));

export const processingLogsRelations = relations(processingLogs, ({ one }) => ({
  document: one(documents, {
    fields: [processingLogs.documentId],
    references: [documents.id],
  }),
}));

export const alertsRelations = relations(alerts, ({ one }) => ({
  user: one(users, {
    fields: [alerts.userId],
    references: [users.id],
  }),
  document: one(documents, {
    fields: [alerts.documentId],
    references: [documents.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProcessingLogSchema = createInsertSchema(processingLogs).omit({
  id: true,
  createdAt: true,
});

export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Document = typeof documents.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;

export type ProcessingLog = typeof processingLogs.$inferSelect;
export type InsertProcessingLog = z.infer<typeof insertProcessingLogSchema>;

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;

// Enums for frontend
export const UserRole = {
  ADMIN: "admin" as const,
  HR: "hr" as const,
  LEGAL: "legal" as const,
  SAFETY: "safety" as const,
  ENGINEERING: "engineering" as const,
  PROCUREMENT: "procurement" as const,
};

export const DocumentStatus = {
  UPLOADING: "uploading" as const,
  PROCESSING: "processing" as const,
  PROCESSED: "processed" as const,
  FAILED: "failed" as const,
  ARCHIVED: "archived" as const,
};

export const Department = {
  ADMIN: "admin" as const,
  HR: "hr" as const,
  LEGAL: "legal" as const,
  SAFETY: "safety" as const,
  ENGINEERING: "engineering" as const,
  PROCUREMENT: "procurement" as const,
};
