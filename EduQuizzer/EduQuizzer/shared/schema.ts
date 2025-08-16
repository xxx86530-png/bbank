import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const pdfDocuments = pgTable("pdf_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  filename: text("filename").notNull(),
  filePath: text("file_path").notNull(),
  documentType: text("document_type").notNull(), // "questions" or "answers"
  examYear: integer("exam_year"),
  examMonth: integer("exam_month"),
  subject: text("subject").notNull(), // "국어(언어와 매체)"
  totalQuestions: integer("total_questions"), // Number of questions in the exam
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

export const questions = pgTable("questions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  questionNumber: integer("question_number").notNull(), // Question number in exam (1-45)
  text: text("text"), // Question text (if extracted from PDF)
  context: text("context"), // Optional context/passage for the question
  options: jsonb("options"), // Array of 5 options (if extracted)
  correctAnswer: integer("correct_answer"), // Index of correct answer (0-4)
  explanation: text("explanation"), // Answer explanation
  category: text("category").notNull(), // "문법", "문학", "비문학"
  difficulty: integer("difficulty").default(1), // 1-5 difficulty level
  pdfDocumentId: varchar("pdf_document_id").references(() => pdfDocuments.id), // Link to source PDF
  pageNumber: integer("page_number"), // Page in PDF where question appears
  metadata: jsonb("metadata"), // Additional question metadata
  createdAt: timestamp("created_at").defaultNow(),
});

export const userAnswers = pgTable("user_answers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  questionId: varchar("question_id").notNull().references(() => questions.id),
  selectedAnswer: integer("selected_answer").notNull(), // Index of selected answer (0-4)
  isCorrect: boolean("is_correct").notNull(),
  timeSpent: integer("time_spent"), // Time spent in seconds
  answeredAt: timestamp("answered_at").defaultNow(),
});

export const studySessions = pgTable("study_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  questionsAnswered: integer("questions_answered").notNull(),
  correctAnswers: integer("correct_answers").notNull(),
  category: text("category"), // Optional category filter
  pdfDocumentId: varchar("pdf_document_id").references(() => pdfDocuments.id), // Link to exam PDF
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const dailyGoals = pgTable("daily_goals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  targetQuestions: integer("target_questions").default(20),
  currentProgress: integer("current_progress").default(0),
  date: text("date").notNull(), // YYYY-MM-DD format
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertPdfDocumentSchema = createInsertSchema(pdfDocuments).omit({
  id: true,
  uploadedAt: true,
});

export const insertQuestionSchema = createInsertSchema(questions).omit({
  id: true,
  createdAt: true,
});

export const insertUserAnswerSchema = createInsertSchema(userAnswers).omit({
  id: true,
  answeredAt: true,
});

export const insertStudySessionSchema = createInsertSchema(studySessions).omit({
  id: true,
  startedAt: true,
  completedAt: true,
});

export const insertDailyGoalSchema = createInsertSchema(dailyGoals).omit({
  id: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type PdfDocument = typeof pdfDocuments.$inferSelect;
export type InsertPdfDocument = z.infer<typeof insertPdfDocumentSchema>;
export type Question = typeof questions.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type UserAnswer = typeof userAnswers.$inferSelect;
export type InsertUserAnswer = z.infer<typeof insertUserAnswerSchema>;
export type StudySession = typeof studySessions.$inferSelect;
export type InsertStudySession = z.infer<typeof insertStudySessionSchema>;
export type DailyGoal = typeof dailyGoals.$inferSelect;
export type InsertDailyGoal = z.infer<typeof insertDailyGoalSchema>;

// Additional types for frontend
export type QuestionWithStats = Question & {
  userAnswered?: boolean;
  userCorrect?: boolean;
};

export type WeakArea = {
  category: string;
  totalQuestions: number;
  correctAnswers: number;
  percentage: number;
};

export type StudyStats = {
  totalQuestions: number;
  correctRate: number;
  weekCount: number;
  wrongCount: number;
};
