import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WeakAreasChart } from "@/components/charts/weak-areas-chart";
import { PdfUpload } from "@/components/pdf/pdf-upload";
import { PdfExamList } from "@/components/pdf/pdf-exam-list";
import { Calendar, Play, RotateCcw, Book, FileText, ArrowRight, Upload } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import type { StudyStats, WeakArea, DailyGoal, StudySession } from "@shared/schema";

export default function Dashboard() {
  const queryClient = useQueryClient();

  // Fetch dashboard data
  const { data: stats } = useQuery({
    queryKey: ["/api/analytics/stats"],
  });

  const { data: weakAreas = [] } = useQuery({
    queryKey: ["/api/analytics/weak-areas"],
  });

  const { data: dailyGoal } = useQuery({
    queryKey: ["/api/daily-goal"],
  });

  const { data: recentSessions = [] } = useQuery({
    queryKey: ["/api/study-sessions"],
    queryFn: () => fetch("/api/study-sessions?limit=3").then(res => res.json()),
  });

  const currentDate = new Date().toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const dailyProgress = dailyGoal 
    ? Math.round(((dailyGoal as any).currentProgress / (dailyGoal as any).targetQuestions) * 100)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Dashboard Overview Section */}
      <div className="mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Study Progress Card */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-gray-900">학습 현황</h2>
              <div className="text-sm text-gray-500 flex items-center">
                <Calendar className="w-4 h-4 mr-1" />
                <span>{currentDate}</span>
              </div>
            </div>
            
            {/* Progress Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              <div className="card-stats primary" data-testid="stat-total-questions">
                <div className="text-2xl font-bold">{(stats as any)?.totalQuestions || 0}</div>
                <div className="text-xs mt-1">총 문제 수</div>
              </div>
              <div className="card-stats success" data-testid="stat-correct-rate">
                <div className="text-2xl font-bold">{(stats as any)?.correctRate || 0}%</div>
                <div className="text-xs mt-1">정답률</div>
              </div>
              <div className="card-stats warning" data-testid="stat-week-count">
                <div className="text-2xl font-bold">{(stats as any)?.weekCount || 0}</div>
                <div className="text-xs mt-1">이번 주</div>
              </div>
              <div className="card-stats error" data-testid="stat-wrong-count">
                <div className="text-2xl font-bold">{(stats as any)?.wrongCount || 0}</div>
                <div className="text-xs mt-1">오답 문제</div>
              </div>
            </div>

            {/* Daily Goal Progress */}
            <div className="mb-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">오늘 학습 목표</span>
                <span className="text-sm text-gray-500" data-testid="text-daily-progress">
                  {(dailyGoal as any)?.currentProgress || 0}/{(dailyGoal as any)?.targetQuestions || 20} 문제
                </span>
              </div>
              <Progress value={dailyProgress} className="w-full h-2" />
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <Link href="/practice" className="flex-1">
                <Button className="w-full btn-primary" data-testid="button-start-study">
                  <Play className="w-4 h-4 mr-2" />
                  문제 풀기 시작
                </Button>
              </Link>
              <Link href="/error-notebook" className="flex-1">
                <Button variant="outline" className="w-full btn-secondary" data-testid="button-review-wrong">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  오답 문제 복습
                </Button>
              </Link>
            </div>
          </div>

          {/* Weak Areas Analysis */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">취약 유형 분석</h3>
            
            {/* Chart Container */}
            <WeakAreasChart data={weakAreas as WeakArea[]} />
            
            {/* Legend */}
            <div className="space-y-2 text-sm mt-4">
              {(weakAreas as any[]).map((area: any, index: number) => (
                <div key={index} className="flex items-center justify-between" data-testid={`weak-area-${area.category}`}>
                  <div className="flex items-center space-x-2">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{
                        backgroundColor: area.category === '문법' ? '#D32F2F' : 
                                        area.category === '비문학' ? '#F57C00' : '#1976D2'
                      }}
                    />
                    <span className="text-gray-700">{area.category}</span>
                  </div>
                  <span className="font-medium text-gray-900">{area.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* PDF Upload and Exam Selection Section */}
      <div className="mb-8">
        <Tabs defaultValue="exams" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="exams" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              모의고사 선택
            </TabsTrigger>
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              파일 업로드
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="exams" className="space-y-4 mt-6">
            <PdfExamList />
          </TabsContent>
          
          <TabsContent value="upload" className="space-y-4 mt-6">
            <PdfUpload />
          </TabsContent>
        </Tabs>
      </div>

      {/* Study History Section */}
      <div className="mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-gray-900">최근 학습 기록</h2>
              <Button variant="ghost" className="text-primary-500 hover:text-primary-600 text-sm font-medium">
                전체 보기 <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>

            {/* Study Sessions List */}
            <div className="space-y-4">
              {recentSessions.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>학습 기록이 없습니다.</p>
                  <p className="text-sm mt-2">문제를 풀어보세요!</p>
                </div>
              ) : (
                recentSessions.map((session: StudySession, index: number) => (
                  <div key={session.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg" data-testid={`session-${index}`}>
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                        <Book className="text-primary-500" />
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900">
                          {session.category ? `${session.category} 유형 연습` : '종합 연습'}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {session.startedAt ? new Date(session.startedAt).toLocaleString('ko-KR') : ''}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-gray-900">
                        {session.correctAnswers}/{session.questionsAnswered}
                      </div>
                      <div className="text-sm text-success-600">
                        {Math.round((session.correctAnswers / session.questionsAnswered) * 100)}% 정답률
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
