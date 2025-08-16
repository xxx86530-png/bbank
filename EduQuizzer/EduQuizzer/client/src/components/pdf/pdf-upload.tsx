import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, FileText, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface UploadResponse {
  questionDocument: any;
  answerDocument: any;
  questionsCreated: number;
  message: string;
}

export function PdfUpload() {
  const [questionFile, setQuestionFile] = useState<File | null>(null);
  const [answerFile, setAnswerFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (files: { questions: File; answers: File }) => {
      const formData = new FormData();
      formData.append('questions', files.questions);
      formData.append('answers', files.answers);
      
      return await apiRequest('/api/pdfs', {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: (data: UploadResponse) => {
      toast({
        title: "업로드 성공",
        description: data.message,
      });
      
      // Reset form
      setQuestionFile(null);
      setAnswerFile(null);
      
      // Clear file inputs
      const questionInput = document.getElementById('question-file') as HTMLInputElement;
      const answerInput = document.getElementById('answer-file') as HTMLInputElement;
      if (questionInput) questionInput.value = '';
      if (answerInput) answerInput.value = '';
      
      // Invalidate PDF documents query to refresh the list
      queryClient.invalidateQueries({ queryKey: ['/api/pdfs'] });
    },
    onError: (error: any) => {
      toast({
        title: "업로드 실패",
        description: error.message || "PDF 업로드 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!questionFile || !answerFile) {
      toast({
        title: "파일 선택 필요",
        description: "문제 파일과 해설 파일을 모두 선택해주세요.",
        variant: "destructive",
      });
      return;
    }

    uploadMutation.mutate({ questions: questionFile, answers: answerFile });
  };

  const handleQuestionFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setQuestionFile(file);
    } else {
      toast({
        title: "파일 형식 오류",
        description: "PDF 파일만 업로드 가능합니다.",
        variant: "destructive",
      });
    }
  };

  const handleAnswerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setAnswerFile(file);
    } else {
      toast({
        title: "파일 형식 오류",
        description: "PDF 파일만 업로드 가능합니다.",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          국어 모의고사 업로드
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Question File Upload */}
            <div className="space-y-2">
              <Label htmlFor="question-file">문제 파일 (PDF)</Label>
              <div className="relative">
                <Input
                  id="question-file"
                  type="file"
                  accept=".pdf"
                  onChange={handleQuestionFileChange}
                  className="cursor-pointer"
                  data-testid="input-question-file"
                />
                {questionFile && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span>{questionFile.name}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Answer File Upload */}
            <div className="space-y-2">
              <Label htmlFor="answer-file">해설 파일 (PDF)</Label>
              <div className="relative">
                <Input
                  id="answer-file"
                  type="file"
                  accept=".pdf"
                  onChange={handleAnswerFileChange}
                  className="cursor-pointer"
                  data-testid="input-answer-file"
                />
                {answerFile && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span>{answerFile.name}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-blue-50 p-4 rounded-md">
            <div className="flex items-start gap-3">
              <FileText className="h-5 w-5 text-blue-500 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-blue-800 mb-1">업로드 안내</p>
                <ul className="text-blue-700 space-y-1">
                  <li>• 파일명에 연도와 월이 포함되어야 합니다 (예: 2024-11)</li>
                  <li>• 문제 파일과 해설 파일을 모두 업로드해주세요</li>
                  <li>• 각 파일은 최대 50MB까지 업로드 가능합니다</li>
                  <li>• 업로드 후 45개의 문제가 자동으로 생성됩니다</li>
                </ul>
              </div>
            </div>
          </div>

          <Button
            type="submit"
            disabled={!questionFile || !answerFile || uploadMutation.isPending}
            className="w-full"
            data-testid="button-upload"
          >
            {uploadMutation.isPending ? "업로드 중..." : "모의고사 업로드"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}