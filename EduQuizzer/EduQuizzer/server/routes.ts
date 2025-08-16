import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertUserAnswerSchema, insertStudySessionSchema, insertDailyGoalSchema, insertPdfDocumentSchema } from "@shared/schema";
import bcrypt from "bcrypt";
import session from "express-session";
import multer from "multer";
import path from "path";
import fs from "fs-extra";

declare module 'express-session' {
  interface SessionData {
    userId?: string;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Session configuration
  app.use(session({
    secret: process.env.SESSION_SECRET || 'korean-edutech-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true in production with HTTPS
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }));

  // Authentication middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: '로그인이 필요합니다.' });
    }
    next();
  };

  // Configure multer for PDF uploads
  const upload = multer({
    dest: 'uploads/',
    fileFilter: (req, file, cb) => {
      if (file.mimetype === 'application/pdf') {
        cb(null, true);
      } else {
        cb(new Error('Only PDF files are allowed'));
      }
    },
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB limit
    },
  });

  // Auth routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: '이미 존재하는 이메일입니다.' });
      }

      const existingUsername = await storage.getUserByUsername(userData.username);
      if (existingUsername) {
        return res.status(400).json({ message: '이미 존재하는 사용자명입니다.' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword
      });

      // Set session
      req.session.userId = user.id;

      // Return user without password
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error('Registration error:', error);
      res.status(400).json({ message: '회원가입에 실패했습니다.' });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: '이메일 또는 비밀번호가 올바르지 않습니다.' });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: '이메일 또는 비밀번호가 올바르지 않습니다.' });
      }

      // Set session
      req.session.userId = user.id;

      // Return user without password
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: '로그인에 실패했습니다.' });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: '로그아웃에 실패했습니다.' });
      }
      res.json({ message: '로그아웃되었습니다.' });
    });
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
      }

      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ message: '사용자 정보를 가져올 수 없습니다.' });
    }
  });

  // Question routes
  app.get("/api/questions", requireAuth, async (req, res) => {
    try {
      const { limit, category } = req.query;
      const questions = await storage.getQuestions(
        limit ? parseInt(limit as string) : undefined,
        category as string
      );
      res.json(questions);
    } catch (error) {
      console.error('Get questions error:', error);
      res.status(500).json({ message: '문제를 가져올 수 없습니다.' });
    }
  });

  app.get("/api/questions/random", requireAuth, async (req, res) => {
    try {
      const { count = "1", category, exclude } = req.query;
      const excludeIds = exclude ? (exclude as string).split(',') : [];
      
      const questions = await storage.getRandomQuestions(
        parseInt(count as string),
        category as string,
        excludeIds
      );
      res.json(questions);
    } catch (error) {
      console.error('Get random questions error:', error);
      res.status(500).json({ message: '문제를 가져올 수 없습니다.' });
    }
  });

  app.get("/api/questions/:id", requireAuth, async (req, res) => {
    try {
      const question = await storage.getQuestion(req.params.id);
      if (!question) {
        return res.status(404).json({ message: '문제를 찾을 수 없습니다.' });
      }
      res.json(question);
    } catch (error) {
      console.error('Get question error:', error);
      res.status(500).json({ message: '문제를 가져올 수 없습니다.' });
    }
  });

  // User answer routes
  app.post("/api/answers", requireAuth, async (req, res) => {
    try {
      const answerData = insertUserAnswerSchema.parse({
        ...req.body,
        userId: req.session.userId
      });

      const question = await storage.getQuestion(answerData.questionId);
      if (!question) {
        return res.status(404).json({ message: '문제를 찾을 수 없습니다.' });
      }

      const isCorrect = answerData.selectedAnswer === question.correctAnswer;
      
      const answer = await storage.saveUserAnswer({
        ...answerData,
        isCorrect
      });

      res.json({
        ...answer,
        isCorrect,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation
      });
    } catch (error) {
      console.error('Save answer error:', error);
      res.status(400).json({ message: '답안을 저장할 수 없습니다.' });
    }
  });

  app.get("/api/answers/wrong", requireAuth, async (req, res) => {
    try {
      const { category } = req.query;
      const wrongAnswers = await storage.getWrongAnswers(
        req.session.userId!,
        category as string
      );
      res.json(wrongAnswers);
    } catch (error) {
      console.error('Get wrong answers error:', error);
      res.status(500).json({ message: '오답을 가져올 수 없습니다.' });
    }
  });

  // Study session routes
  app.post("/api/study-sessions", requireAuth, async (req, res) => {
    try {
      const sessionData = insertStudySessionSchema.parse({
        ...req.body,
        userId: req.session.userId
      });

      const session = await storage.createStudySession(sessionData);
      res.json(session);
    } catch (error) {
      console.error('Create study session error:', error);
      res.status(400).json({ message: '학습 세션을 생성할 수 없습니다.' });
    }
  });

  app.patch("/api/study-sessions/:id", requireAuth, async (req, res) => {
    try {
      const session = await storage.updateStudySession(req.params.id, req.body);
      if (!session) {
        return res.status(404).json({ message: '학습 세션을 찾을 수 없습니다.' });
      }
      res.json(session);
    } catch (error) {
      console.error('Update study session error:', error);
      res.status(400).json({ message: '학습 세션을 업데이트할 수 없습니다.' });
    }
  });

  app.get("/api/study-sessions", requireAuth, async (req, res) => {
    try {
      const { limit } = req.query;
      const sessions = await storage.getUserStudySessions(
        req.session.userId!,
        limit ? parseInt(limit as string) : undefined
      );
      res.json(sessions);
    } catch (error) {
      console.error('Get study sessions error:', error);
      res.status(500).json({ message: '학습 세션을 가져올 수 없습니다.' });
    }
  });

  // Daily goal routes
  app.get("/api/daily-goal", requireAuth, async (req, res) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const goal = await storage.getDailyGoal(req.session.userId!, today);
      
      if (!goal) {
        // Create default goal
        const newGoal = await storage.createOrUpdateDailyGoal({
          userId: req.session.userId!,
          targetQuestions: 20,
          currentProgress: 0,
          date: today
        });
        return res.json(newGoal);
      }
      
      res.json(goal);
    } catch (error) {
      console.error('Get daily goal error:', error);
      res.status(500).json({ message: '일일 목표를 가져올 수 없습니다.' });
    }
  });

  app.post("/api/daily-goal", requireAuth, async (req, res) => {
    try {
      const goalData = insertDailyGoalSchema.parse({
        ...req.body,
        userId: req.session.userId
      });

      const goal = await storage.createOrUpdateDailyGoal(goalData);
      res.json(goal);
    } catch (error) {
      console.error('Update daily goal error:', error);
      res.status(400).json({ message: '일일 목표를 업데이트할 수 없습니다.' });
    }
  });

  // Analytics routes
  app.get("/api/analytics/stats", requireAuth, async (req, res) => {
    try {
      const stats = await storage.getUserStats(req.session.userId!);
      res.json(stats);
    } catch (error) {
      console.error('Get stats error:', error);
      res.status(500).json({ message: '통계를 가져올 수 없습니다.' });
    }
  });

  app.get("/api/analytics/weak-areas", requireAuth, async (req, res) => {
    try {
      const weakAreas = await storage.getWeakAreas(req.session.userId!);
      res.json(weakAreas);
    } catch (error) {
      console.error('Get weak areas error:', error);
      res.status(500).json({ message: '취약 유형을 가져올 수 없습니다.' });
    }
  });

  // PDF document routes
  app.post("/api/pdfs", requireAuth, upload.fields([
    { name: 'questions', maxCount: 1 },
    { name: 'answers', maxCount: 1 }
  ]), async (req, res) => {
    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      
      if (!files.questions || !files.answers) {
        return res.status(400).json({ message: '문제 파일과 답안 파일을 모두 업로드해주세요.' });
      }

      const questionFile = files.questions[0];
      const answerFile = files.answers[0];

      // Extract exam information from filename (e.g., "2024-11 고3 수능 1국어(언어와 매체)")
      const filenameMatch = questionFile.originalname.match(/(\d{4})-(\d{1,2})\s*고\d\s*수능.*국어.*\((.+)\)/);
      const examYear = filenameMatch ? parseInt(filenameMatch[1]) : new Date().getFullYear();
      const examMonth = filenameMatch ? parseInt(filenameMatch[2]) : new Date().getMonth() + 1;
      const subject = filenameMatch ? `국어(${filenameMatch[3]})` : '국어';

      // Create permanent storage directories
      const uploadDir = path.join(process.cwd(), 'uploads', 'pdfs');
      await fs.ensureDir(uploadDir);

      // Move files to permanent storage
      const questionPath = path.join(uploadDir, `${Date.now()}-questions-${questionFile.originalname}`);
      const answerPath = path.join(uploadDir, `${Date.now()}-answers-${answerFile.originalname}`);
      
      await fs.move(questionFile.path, questionPath);
      await fs.move(answerFile.path, answerPath);

      // Create PDF document records
      const questionDoc = await storage.createPdfDocument({
        title: `${examYear}-${examMonth} 국어 문제`,
        filename: questionFile.originalname,
        filePath: questionPath,
        documentType: 'questions',
        examYear,
        examMonth,
        subject,
        totalQuestions: 45 // Default for Korean SAT
      });

      const answerDoc = await storage.createPdfDocument({
        title: `${examYear}-${examMonth} 국어 해설`,
        filename: answerFile.originalname,
        filePath: answerPath,
        documentType: 'answers',
        examYear,
        examMonth,
        subject,
        totalQuestions: 45
      });

      // Create placeholder questions for the exam
      const questions = [];
      for (let i = 1; i <= 45; i++) {
        const category = i <= 15 ? '문법' : i <= 30 ? '문학' : '비문학';
        const question = await storage.createQuestion({
          questionNumber: i,
          category,
          pdfDocumentId: questionDoc.id,
          pageNumber: Math.floor((i - 1) / 3) + 1, // Approximate page calculation
          metadata: { examYear, examMonth, subject }
        });
        questions.push(question);
      }

      res.json({
        questionDocument: questionDoc,
        answerDocument: answerDoc,
        questionsCreated: questions.length,
        message: `${examYear}-${examMonth} 국어 모의고사가 성공적으로 업로드되었습니다.`
      });
    } catch (error) {
      console.error('PDF upload error:', error);
      res.status(500).json({ message: 'PDF 업로드 중 오류가 발생했습니다.' });
    }
  });

  app.get("/api/pdfs", requireAuth, async (req, res) => {
    try {
      const documents = await storage.getPdfDocuments();
      res.json(documents);
    } catch (error) {
      console.error('Get PDFs error:', error);
      res.status(500).json({ message: 'PDF 목록을 가져올 수 없습니다.' });
    }
  });

  app.get("/api/pdfs/:id/questions", requireAuth, async (req, res) => {
    try {
      const questions = await storage.getQuestionsByPdfDocument(req.params.id);
      res.json(questions);
    } catch (error) {
      console.error('Get PDF questions error:', error);
      res.status(500).json({ message: '문제를 가져올 수 없습니다.' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
