import { 
  type User, 
  type InsertUser, 
  type Question, 
  type InsertQuestion,
  type UserAnswer,
  type InsertUserAnswer,
  type StudySession,
  type InsertStudySession,
  type DailyGoal,
  type InsertDailyGoal,
  type PdfDocument,
  type InsertPdfDocument,
  type WeakArea,
  type StudyStats
} from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { users, questions, userAnswers, studySessions, dailyGoals, pdfDocuments } from "@shared/schema";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // PDF Documents
  createPdfDocument(document: InsertPdfDocument): Promise<PdfDocument>;
  getPdfDocuments(): Promise<PdfDocument[]>;
  getPdfDocumentById(id: string): Promise<PdfDocument | undefined>;
  
  // Questions
  getQuestions(limit?: number, category?: string, pdfDocumentId?: string): Promise<Question[]>;
  getQuestion(id: string): Promise<Question | undefined>;
  createQuestion(question: InsertQuestion): Promise<Question>;
  getRandomQuestions(count: number, category?: string, excludeIds?: string[]): Promise<Question[]>;
  getQuestionsByPdfDocument(pdfDocumentId: string): Promise<Question[]>;
  
  // User Answers
  saveUserAnswer(userAnswer: InsertUserAnswer): Promise<UserAnswer>;
  getUserAnswers(userId: string, questionId?: string): Promise<UserAnswer[]>;
  getWrongAnswers(userId: string, category?: string): Promise<(UserAnswer & { question: Question })[]>;
  
  // Study Sessions
  createStudySession(session: InsertStudySession): Promise<StudySession>;
  updateStudySession(id: string, updates: Partial<StudySession>): Promise<StudySession | undefined>;
  getUserStudySessions(userId: string, limit?: number): Promise<StudySession[]>;
  
  // Daily Goals
  getDailyGoal(userId: string, date: string): Promise<DailyGoal | undefined>;
  createOrUpdateDailyGoal(goal: InsertDailyGoal): Promise<DailyGoal>;
  
  // Analytics
  getUserStats(userId: string): Promise<StudyStats>;
  getWeakAreas(userId: string): Promise<WeakArea[]>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    // Database will be initialized automatically through the db connection
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // PDF Documents
  async createPdfDocument(document: InsertPdfDocument): Promise<PdfDocument> {
    const [pdfDoc] = await db.insert(pdfDocuments).values(document).returning();
    return pdfDoc;
  }

  async getPdfDocuments(): Promise<PdfDocument[]> {
    return await db.select().from(pdfDocuments).orderBy(desc(pdfDocuments.uploadedAt));
  }

  async getPdfDocumentById(id: string): Promise<PdfDocument | undefined> {
    const [pdfDoc] = await db.select().from(pdfDocuments).where(eq(pdfDocuments.id, id));
    return pdfDoc;
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  // Questions
  async getQuestions(limit?: number, category?: string): Promise<Question[]> {
    let questions = Array.from(this.questions.values());
    
    if (category) {
      questions = questions.filter(q => q.category === category);
    }
    
    if (limit) {
      questions = questions.slice(0, limit);
    }
    
    return questions;
  }

  async getQuestion(id: string): Promise<Question | undefined> {
    return this.questions.get(id);
  }

  async createQuestion(insertQuestion: InsertQuestion): Promise<Question> {
    const id = randomUUID();
    const question: Question = {
      ...insertQuestion,
      id,
      createdAt: new Date()
    };
    this.questions.set(id, question);
    return question;
  }

  async getRandomQuestions(count: number, category?: string, excludeIds?: string[]): Promise<Question[]> {
    let questions = Array.from(this.questions.values());
    
    if (category) {
      questions = questions.filter(q => q.category === category);
    }
    
    if (excludeIds?.length) {
      questions = questions.filter(q => !excludeIds.includes(q.id));
    }
    
    // Shuffle and take requested count
    const shuffled = questions.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  // User Answers
  async saveUserAnswer(insertUserAnswer: InsertUserAnswer): Promise<UserAnswer> {
    const id = randomUUID();
    const userAnswer: UserAnswer = {
      ...insertUserAnswer,
      id,
      answeredAt: new Date()
    };
    this.userAnswers.set(id, userAnswer);
    return userAnswer;
  }

  async getUserAnswers(userId: string, questionId?: string): Promise<UserAnswer[]> {
    let answers = Array.from(this.userAnswers.values()).filter(a => a.userId === userId);
    
    if (questionId) {
      answers = answers.filter(a => a.questionId === questionId);
    }
    
    return answers;
  }

  async getWrongAnswers(userId: string, category?: string): Promise<(UserAnswer & { question: Question })[]> {
    const wrongAnswers = Array.from(this.userAnswers.values())
      .filter(a => a.userId === userId && !a.isCorrect);
    
    const results = [];
    for (const answer of wrongAnswers) {
      const question = this.questions.get(answer.questionId);
      if (question && (!category || question.category === category)) {
        results.push({ ...answer, question });
      }
    }
    
    return results.sort((a, b) => b.answeredAt.getTime() - a.answeredAt.getTime());
  }

  // Study Sessions
  async createStudySession(insertSession: InsertStudySession): Promise<StudySession> {
    const id = randomUUID();
    const session: StudySession = {
      ...insertSession,
      id,
      startedAt: new Date(),
      completedAt: null
    };
    this.studySessions.set(id, session);
    return session;
  }

  async updateStudySession(id: string, updates: Partial<StudySession>): Promise<StudySession | undefined> {
    const session = this.studySessions.get(id);
    if (!session) return undefined;
    
    const updated = { ...session, ...updates };
    this.studySessions.set(id, updated);
    return updated;
  }

  async getUserStudySessions(userId: string, limit?: number): Promise<StudySession[]> {
    let sessions = Array.from(this.studySessions.values())
      .filter(s => s.userId === userId)
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
    
    if (limit) {
      sessions = sessions.slice(0, limit);
    }
    
    return sessions;
  }

  // Daily Goals
  async getDailyGoal(userId: string, date: string): Promise<DailyGoal | undefined> {
    return Array.from(this.dailyGoals.values())
      .find(g => g.userId === userId && g.date === date);
  }

  async createOrUpdateDailyGoal(insertGoal: InsertDailyGoal): Promise<DailyGoal> {
    const existing = await this.getDailyGoal(insertGoal.userId, insertGoal.date);
    
    if (existing) {
      const updated = { ...existing, ...insertGoal };
      this.dailyGoals.set(existing.id, updated);
      return updated;
    } else {
      const id = randomUUID();
      const goal: DailyGoal = { ...insertGoal, id };
      this.dailyGoals.set(id, goal);
      return goal;
    }
  }

  // Analytics
  async getUserStats(userId: string): Promise<StudyStats> {
    const userAnswers = Array.from(this.userAnswers.values()).filter(a => a.userId === userId);
    const totalQuestions = userAnswers.length;
    const correctAnswers = userAnswers.filter(a => a.isCorrect).length;
    const correctRate = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
    
    // Week count (last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekCount = userAnswers.filter(a => a.answeredAt >= weekAgo).length;
    
    const wrongCount = totalQuestions - correctAnswers;
    
    return {
      totalQuestions,
      correctRate,
      weekCount,
      wrongCount
    };
  }

  async getWeakAreas(userId: string): Promise<WeakArea[]> {
    const userAnswers = Array.from(this.userAnswers.values()).filter(a => a.userId === userId);
    const categoryStats = new Map<string, { total: number, correct: number }>();
    
    for (const answer of userAnswers) {
      const question = this.questions.get(answer.questionId);
      if (!question) continue;
      
      const current = categoryStats.get(question.category) || { total: 0, correct: 0 };
      current.total++;
      if (answer.isCorrect) current.correct++;
      categoryStats.set(question.category, current);
    }
    
    const weakAreas: WeakArea[] = [];
    for (const [category, stats] of categoryStats) {
      const percentage = stats.total > 0 ? Math.round(((stats.total - stats.correct) / stats.total) * 100) : 0;
      weakAreas.push({
        category,
        totalQuestions: stats.total,
        correctAnswers: stats.correct,
        percentage
      });
    }
    
    return weakAreas.sort((a, b) => b.percentage - a.percentage);
  }
}

export const storage = new MemStorage();
