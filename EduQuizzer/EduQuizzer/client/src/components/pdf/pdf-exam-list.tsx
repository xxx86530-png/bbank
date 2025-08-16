import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Play, Calendar } from "lucide-react";
import { useLocation } from "wouter";
import type { PdfDocument } from "@shared/schema";

interface PdfExamListProps {
  onExamSelect?: (examId: string) => void;
}

export function PdfExamList({ onExamSelect }: PdfExamListProps) {
  const [, setLocation] = useLocation();

  const { data: documents, isLoading } = useQuery({
    queryKey: ["/api/pdfs"],
  });

  const handleStartExam = (questionDoc: PdfDocument) => {
    // Store selected exam in sessionStorage for the practice page
    sessionStorage.setItem('selectedExam', JSON.stringify(questionDoc));
    
    if (onExamSelect) {
      onExamSelect(questionDoc.id);
    } else {
      setLocation('/practice');
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-gray-500">모의고사 목록을 불러오는 중...</p>
        </CardContent>
      </Card>
    );
  }

  // Group documents by exam (question and answer pairs)
  const questionDocs = (documents as PdfDocument[] || []).filter(doc => doc.documentType === 'questions');

  if (questionDocs.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center space-y-4">
            <FileText className="h-12 w-12 text-gray-400 mx-auto" />
            <div>
              <p className="text-lg font-medium text-gray-900">업로드된 모의고사가 없습니다</p>
              <p className="text-sm text-gray-500 mt-1">
                상단의 업로드 섹션에서 모의고사 파일을 업로드해주세요.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">업로드된 모의고사</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {questionDocs.map((doc) => (
          <Card key={doc.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-500" />
                {doc.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="h-4 w-4" />
                <span>{doc.examYear}년 {doc.examMonth}월</span>
              </div>
              
              <div className="text-sm text-gray-600">
                <p>과목: {doc.subject}</p>
                <p>문항 수: {doc.totalQuestions || 45}문제</p>
              </div>

              <div className="text-xs text-gray-400">
                업로드: {new Date(doc.uploadedAt!).toLocaleDateString('ko-KR')}
              </div>

              <Button
                onClick={() => handleStartExam(doc)}
                className="w-full mt-4"
                data-testid={`button-start-exam-${doc.id}`}
              >
                <Play className="h-4 w-4 mr-2" />
                문제 풀기 시작
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}