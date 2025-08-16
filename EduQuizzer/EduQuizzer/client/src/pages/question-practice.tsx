import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { QuestionCard } from "@/components/question/question-card";
import { ResultModal } from "@/components/question/result-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Question, UserAnswer } from "@shared/schema";

export default function QuestionPractice() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Map<string, number>>(new Map());
  const [showResult, setShowResult] = useState(false);
  const [currentResult, setCurrentResult] = useState<{
    isCorrect: boolean;
    correctAnswer: number;
    selectedAnswer: number;
    explanation: string;
  } | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [selectedExam, setSelectedExam] = useState<any>(null);

  // Check for selected exam on mount
  useEffect(() => {
    const examData = sessionStorage.getItem('selectedExam');
    if (examData) {
      const exam = JSON.parse(examData);
      setSelectedExam(exam);
    }
  }, []);

  // Get questions based on selected exam or random
  const { data: initialQuestions, isLoading } = useQuery({
    queryKey: selectedExam ? ["/api/pdfs", selectedExam.id, "questions"] : ["/api/questions/random"],
    queryFn: () => {
      if (selectedExam) {
        return fetch(`/api/pdfs/${selectedExam.id}/questions`).then(res => res.json());
      } else {
        return fetch("/api/questions/random?count=20").then(res => res.json());
      }
    },
    enabled: !!selectedExam || !selectedExam, // Always enabled
  });

  // Create study session
  const createSessionMutation = useMutation({
    mutationFn: (data: { questionsAnswered: number; correctAnswers: number; category?: string }) =>
      apiRequest("POST", "/api/study-sessions", data),
    onSuccess: (response) => response.json().then(session => setSessionId(session.id)),
  });

  // Update study session
  const updateSessionMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: string; [key: string]: any }) =>
      apiRequest("PATCH", `/api/study-sessions/${id}`, data),
  });

  // Submit answer
  const submitAnswerMutation = useMutation({
    mutationFn: (data: { questionId: string; selectedAnswer: number; timeSpent?: number }) =>
      apiRequest("POST", "/api/answers", data),
    onSuccess: async (response) => {
      const result = await response.json();
      setCurrentResult({
        isCorrect: result.isCorrect,
        correctAnswer: result.correctAnswer,
        selectedAnswer: result.selectedAnswer,
        explanation: result.explanation,
      });
      setShowResult(true);
      
      // Update daily goal
      queryClient.invalidateQueries({ queryKey: ["/api/daily-goal"] });
    },
    onError: () => {
      toast({
        title: "오류",
        description: "답안 제출에 실패했습니다.",
        variant: "destructive",
      });
    },
  });

  // Update daily goal
  const updateDailyGoalMutation = useMutation({
    mutationFn: () => {
      const today = new Date().toISOString().split('T')[0];
      return apiRequest("POST", "/api/daily-goal", {
        date: today,
        currentProgress: answers.size + 1,
        targetQuestions: 20,
      });
    },
  });

  useEffect(() => {
    if (initialQuestions) {
      setQuestions(initialQuestions);
      // Create study session
      createSessionMutation.mutate({
        questionsAnswered: 0,
        correctAnswers: 0,
      });
    }
  }, [initialQuestions]);

  const currentQuestion = questions[currentQuestionIndex];

  const handleSubmitAnswer = (selectedAnswer: number) => {
    if (!currentQuestion) return;

    setAnswers(prev => new Map(prev).set(currentQuestion.id, selectedAnswer));
    
    submitAnswerMutation.mutate({
      questionId: currentQuestion.id,
      selectedAnswer,
    });

    // Update daily goal
    updateDailyGoalMutation.mutate();
  };

  const handleNextQuestion = () => {
    setShowResult(false);
    setCurrentResult(null);

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      // End of questions - finish session
      finishSession();
    }
  };

  const handleSkipQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      finishSession();
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const finishSession = () => {
    const correctAnswers = Array.from(answers.values()).reduce((count, answer, index) => {
      const question = questions[index];
      return count + (answer === question?.correctAnswer ? 1 : 0);
    }, 0);

    if (sessionId) {
      updateSessionMutation.mutate({
        id: sessionId,
        questionsAnswered: answers.size,
        correctAnswers,
        completedAt: new Date().toISOString(),
      });
    }

    toast({
      title: "학습 완료",
      description: `${answers.size}문제를 풀었습니다. 정답률: ${Math.round((correctAnswers / answers.size) * 100)}%`,
    });

    setLocation("/");
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-8 text-center">
            <p>문제를 불러오는 중...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-8 text-center">
            <p>문제를 찾을 수 없습니다.</p>
            <Button onClick={() => setLocation("/")} className="mt-4">
              돌아가기
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Exam Header */}
      {selectedExam && (
        <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-blue-900">{selectedExam.title}</h2>
              <p className="text-sm text-blue-700">
                {selectedExam.examYear}년 {selectedExam.examMonth}월 • {selectedExam.subject}
              </p>
            </div>
            <Badge variant="secondary" className="bg-blue-100 text-blue-800">
              PDF 모의고사
            </Badge>
          </div>
        </div>
      )}

      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">
          {selectedExam ? '모의고사 풀기' : '문제 풀기'}
        </h1>
        <div className="flex items-center space-x-2">
          <Badge variant="outline">{questions.length}문제</Badge>
          <Button
            variant="outline"
            onClick={finishSession}
            size="sm"
            data-testid="button-finish-session"
          >
            학습 종료
          </Button>
        </div>
      </div>

      <QuestionCard
        question={currentQuestion}
        questionNumber={currentQuestionIndex + 1}
        totalQuestions={questions.length}
        onSubmit={handleSubmitAnswer}
        onSkip={handleSkipQuestion}
        onPrevious={currentQuestionIndex > 0 ? handlePreviousQuestion : undefined}
        disabled={submitAnswerMutation.isPending}
      />

      {currentResult && (
        <ResultModal
          isOpen={showResult}
          onClose={() => setShowResult(false)}
          onNext={handleNextQuestion}
          isCorrect={currentResult.isCorrect}
          correctAnswer={currentResult.correctAnswer}
          selectedAnswer={currentResult.selectedAnswer}
          explanation={currentResult.explanation}
          options={currentQuestion.options as string[]}
        />
      )}
    </div>
  );
}
