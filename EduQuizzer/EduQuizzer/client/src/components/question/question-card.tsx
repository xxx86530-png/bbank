import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { SkipForward } from "lucide-react";
import type { Question } from "@shared/schema";

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  onSubmit: (selectedAnswer: number) => void;
  onSkip: () => void;
  onPrevious?: () => void;
  disabled?: boolean;
}

export function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
  onSubmit,
  onSkip,
  onPrevious,
  disabled = false
}: QuestionCardProps) {
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  const handleSubmit = () => {
    if (selectedAnswer !== null) {
      onSubmit(selectedAnswer);
    }
  };

  const progress = (questionNumber / totalQuestions) * 100;
  const optionLabels = ["①", "②", "③", "④", "⑤"];

  return (
    <Card className="w-full">
      <CardContent className="p-6 lg:p-8">
        {/* Question Header */}
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200">
          <div className="flex items-center space-x-4">
            <Badge className="bg-primary-500 text-white px-3 py-1 text-sm font-medium">
              문제 {questionNumber}
            </Badge>
            <Badge variant="secondary" className="bg-gray-100 text-gray-700 px-3 py-1 text-sm">
              {question.category}
            </Badge>
          </div>
          <div className="text-sm text-gray-500">
            <span data-testid="text-progress">{questionNumber} / {totalQuestions}</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-6">
          <Progress value={progress} className="w-full h-2" />
        </div>

        {/* Question Content */}
        <div className="mb-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4 leading-relaxed" data-testid="text-question">
            {question.text}
          </h3>
          
          {/* Question Context */}
          {question.context && (
            <div className="bg-gray-50 p-4 rounded-lg mb-6 text-sm leading-relaxed">
              <p className="text-gray-700">아래 지문을 읽고 물음에 답하시오.</p>
              <div className="mt-3 p-3 bg-white rounded border-l-4 border-primary-500">
                <p className="text-gray-800 whitespace-pre-line">{question.context}</p>
              </div>
            </div>
          )}
        </div>

        {/* Answer Options */}
        <div className="space-y-3 mb-8">
          {(question.options as string[]).map((option, index) => (
            <label
              key={index}
              className={`question-option ${selectedAnswer === index ? 'selected' : ''}`}
              data-testid={`option-${index}`}
            >
              <input
                type="radio"
                name="answer"
                value={index}
                checked={selectedAnswer === index}
                onChange={() => setSelectedAnswer(index)}
                className="mt-1 w-4 h-4 text-primary-500 border-gray-300 focus:ring-primary-500"
                disabled={disabled}
              />
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <span className="font-medium text-gray-700">{optionLabels[index]}</span>
                  <span className="text-gray-800 group-hover:text-gray-900">{option}</span>
                </div>
              </div>
            </label>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row justify-between items-center space-y-3 sm:space-y-0 sm:space-x-4">
          <Button
            variant="ghost"
            onClick={onSkip}
            disabled={disabled}
            className="w-full sm:w-auto text-gray-600 hover:text-gray-800"
            data-testid="button-skip"
          >
            <SkipForward className="w-4 h-4 mr-2" />
            건너뛰기
          </Button>
          
          <div className="flex space-x-3">
            {onPrevious && (
              <Button
                variant="outline"
                onClick={onPrevious}
                disabled={disabled}
                data-testid="button-previous"
              >
                이전
              </Button>
            )}
            <Button
              onClick={handleSubmit}
              disabled={selectedAnswer === null || disabled}
              className="px-8 bg-primary-500 hover:bg-primary-600"
              data-testid="button-submit"
            >
              정답 확인
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
