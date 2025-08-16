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
import { db } from "./db";
import { users, questions, userAnswers, studySessions, dailyGoals, pdfDocuments } from "@shared/schema";
import { eq, and, desc, sql, inArray } from "drizzle-orm";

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

  // Questions
  async getQuestions(limit?: number, category?: string, pdfDocumentId?: string): Promise<Question[]> {
    const conditions = [];
    if (category) conditions.push(eq(questions.category, category));
    if (pdfDocumentId) conditions.push(eq(questions.pdfDocumentId, pdfDocumentId));
    
    let query = db.select().from(questions);
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    query = query.orderBy(questions.questionNumber);
    
    if (limit) {
      query = query.limit(limit);
    }
    
    return await query;
  }

  async getQuestion(id: string): Promise<Question | undefined> {
    const [question] = await db.select().from(questions).where(eq(questions.id, id));
    return question;
  }

  async createQuestion(question: InsertQuestion): Promise<Question> {
    const [newQuestion] = await db.insert(questions).values(question).returning();
    return newQuestion;
  }

  async getRandomQuestions(count: number, category?: string, excludeIds?: string[]): Promise<Question[]> {
    const conditions = [];
    if (category) conditions.push(eq(questions.category, category));
    if (excludeIds?.length) conditions.push(sql`${questions.id} NOT IN (${excludeIds.map(id => `'${id}'`).join(',')})`);
    
    let query = db.select().from(questions);
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    return await query.orderBy(sql`RANDOM()`).limit(count);
  }

  async getQuestionsByPdfDocument(pdfDocumentId: string): Promise<Question[]> {
    return await db.select().from(questions)
      .where(eq(questions.pdfDocumentId, pdfDocumentId))
      .orderBy(questions.questionNumber);
  }

  // User Answers
  async saveUserAnswer(userAnswer: InsertUserAnswer): Promise<UserAnswer> {
    const [answer] = await db.insert(userAnswers).values(userAnswer).returning();
    return answer;
  }

  async getUserAnswers(userId: string, questionId?: string): Promise<UserAnswer[]> {
    const conditions = [eq(userAnswers.userId, userId)];
    if (questionId) {
      conditions.push(eq(userAnswers.questionId, questionId));
    }
    
    return await db.select().from(userAnswers)
      .where(and(...conditions))
      .orderBy(desc(userAnswers.answeredAt));
  }

  async getWrongAnswers(userId: string, category?: string): Promise<(UserAnswer & { question: Question })[]> {
    const conditions = [
      eq(userAnswers.userId, userId),
      eq(userAnswers.isCorrect, false)
    ];
    
    if (category) {
      conditions.push(eq(questions.category, category));
    }

    return await db.select({
      id: userAnswers.id,
      userId: userAnswers.userId,
      questionId: userAnswers.questionId,
      selectedAnswer: userAnswers.selectedAnswer,
      isCorrect: userAnswers.isCorrect,
      timeSpent: userAnswers.timeSpent,
      answeredAt: userAnswers.answeredAt,
      question: questions
    })
    .from(userAnswers)
    .innerJoin(questions, eq(userAnswers.questionId, questions.id))
    .where(and(...conditions))
    .orderBy(desc(userAnswers.answeredAt));
  }

  // Study Sessions
  async createStudySession(session: InsertStudySession): Promise<StudySession> {
    const [newSession] = await db.insert(studySessions).values(session).returning();
    return newSession;
  }

  async updateStudySession(id: string, updates: Partial<StudySession>): Promise<StudySession | undefined> {
    const [updatedSession] = await db.update(studySessions)
      .set(updates)
      .where(eq(studySessions.id, id))
      .returning();
    return updatedSession;
  }

  async getUserStudySessions(userId: string, limit?: number): Promise<StudySession[]> {
    let query = db.select().from(studySessions)
      .where(eq(studySessions.userId, userId))
      .orderBy(desc(studySessions.startedAt));

    if (limit) {
      query = query.limit(limit);
    }

    return await query;
  }

  // Daily Goals
  async getDailyGoal(userId: string, date: string): Promise<DailyGoal | undefined> {
    const [goal] = await db.select().from(dailyGoals)
      .where(and(eq(dailyGoals.userId, userId), eq(dailyGoals.date, date)));
    return goal;
  }

  async createOrUpdateDailyGoal(goal: InsertDailyGoal): Promise<DailyGoal> {
    const existing = await this.getDailyGoal(goal.userId, goal.date);
    
    if (existing) {
      const [updated] = await db.update(dailyGoals)
        .set(goal)
        .where(eq(dailyGoals.id, existing.id))
        .returning();
      return updated;
    } else {
      const [newGoal] = await db.insert(dailyGoals).values(goal).returning();
      return newGoal;
    }
  }

  // Analytics
  async getUserStats(userId: string): Promise<StudyStats> {
    const userAnswersList = await db.select().from(userAnswers).where(eq(userAnswers.userId, userId));
    
    const totalQuestions = userAnswersList.length;
    const correctAnswers = userAnswersList.filter(a => a.isCorrect).length;
    const correctRate = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
    
    // Week count (last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekCount = userAnswersList.filter(a => a.answeredAt && a.answeredAt >= weekAgo).length;
    
    const wrongCount = totalQuestions - correctAnswers;
    
    return {
      totalQuestions,
      correctRate,
      weekCount,
      wrongCount
    };
  }

  async getWeakAreas(userId: string): Promise<WeakArea[]> {
    const results = await db.select({
      category: questions.category,
      isCorrect: userAnswers.isCorrect
    })
    .from(userAnswers)
    .innerJoin(questions, eq(userAnswers.questionId, questions.id))
    .where(eq(userAnswers.userId, userId));
    
    const categoryStats = new Map<string, { total: number, correct: number }>();
    
    for (const result of results) {
      const current = categoryStats.get(result.category) || { total: 0, correct: 0 };
      current.total++;
      if (result.isCorrect) current.correct++;
      categoryStats.set(result.category, current);
    }
    
    const weakAreas: WeakArea[] = [];
    Array.from(categoryStats.entries()).forEach(([category, stats]) => {
      const percentage = stats.total > 0 ? Math.round(((stats.total - stats.correct) / stats.total) * 100) : 0;
      weakAreas.push({
        category,
        totalQuestions: stats.total,
        correctAnswers: stats.correct,
        percentage
      });
    });
    
    return weakAreas.sort((a, b) => b.percentage - a.percentage);
  }
}

export const storage = new DatabaseStorage();