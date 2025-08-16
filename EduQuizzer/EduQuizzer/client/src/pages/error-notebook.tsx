import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import type { UserAnswer, Question } from "@shared/schema";

export default function ErrorNotebook() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const { data: wrongAnswers = [], isLoading } = useQuery({
    queryKey: ["/api/answers/wrong", selectedCategory === "all" ? undefined : selectedCategory],
    queryFn: () => {
      const url = selectedCategory === "all" 
        ? "/api/answers/wrong" 
        : `/api/answers/wrong?category=${selectedCategory}`;
      return fetch(url).then(res => res.json());
    },
  });

  const totalPages = Math.ceil(wrongAnswers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = wrongAnswers.slice(startIndex, startIndex + itemsPerPage);

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "문법":
        return "bg-error-100 text-error-600";
      case "비문학":
        return "bg-warning-100 text-warning-600";
      case "문학":
        return "bg-primary-100 text-primary-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const optionLabels = ["①", "②", "③", "④", "⑤"];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-gray-900">
                <RotateCcw className="inline text-error-500 mr-2" />
                오답 노트
              </h2>
              <div className="flex items-center space-x-3">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">전체 유형</SelectItem>
                    <SelectItem value="문법">문법</SelectItem>
                    <SelectItem value="문학">문학</SelectItem>
                    <SelectItem value="비문학">비문학</SelectItem>
                  </SelectContent>
                </Select>
                <Link href="/practice">
                  <Button className="bg-primary-500 hover:bg-primary-600 text-sm font-medium" data-testid="button-start-review">
                    복습 시작
                  </Button>
                </Link>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-8">
                <p>오답을 불러오는 중...</p>
              </div>
            ) : wrongAnswers.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>오답이 없습니다.</p>
                <p className="text-sm mt-2">문제를 더 풀어보세요!</p>
              </div>
            ) : (
              <>
                {/* Wrong Questions List */}
                <div className="space-y-4">
                  {currentItems.map((item: UserAnswer & { question: Question }, index: number) => (
                    <div 
                      key={item.id} 
                      className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                      data-testid={`wrong-question-${index}`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <Badge className={getCategoryColor(item.question.category)}>
                            {item.question.category}
                          </Badge>
                          <span className="text-sm text-gray-500">
                            {item.answeredAt ? new Date(item.answeredAt).toLocaleDateString('ko-KR') : ''}
                          </span>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="text-primary-500 hover:text-primary-600 text-sm font-medium"
                          data-testid={`button-retry-${index}`}
                        >
                          다시 풀기
                        </Button>
                      </div>
                      
                      <h3 className="font-medium text-gray-900 mb-2 leading-relaxed" data-testid={`question-text-${index}`}>
                        {item.question.text}
                      </h3>
                      
                      <div className="text-sm text-gray-600 mb-2">
                        <span className="text-error-600 font-medium">내 답안:</span> 
                        <span className="ml-1">{optionLabels[item.selectedAnswer]}번</span>
                        <span className="mx-2">|</span>
                        <span className="text-success-600 font-medium">정답:</span> 
                        <span className="ml-1">{optionLabels[item.question.correctAnswer]}번</span>
                      </div>
                      
                      <p className="text-sm text-gray-600 line-clamp-2" data-testid={`explanation-${index}`}>
                        {item.question.explanation}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center space-x-2 mt-6">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      data-testid="button-prev-page"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(page)}
                        className={currentPage === page ? "bg-primary-500 text-white" : ""}
                        data-testid={`button-page-${page}`}
                      >
                        {page}
                      </Button>
                    ))}
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      data-testid="button-next-page"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
