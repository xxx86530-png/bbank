import { CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

interface ResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNext: () => void;
  isCorrect: boolean;
  correctAnswer: number;
  selectedAnswer: number;
  explanation: string;
  options: string[];
}

export function ResultModal({
  isOpen,
  onClose,
  onNext,
  isCorrect,
  correctAnswer,
  selectedAnswer,
  explanation,
  options
}: ResultModalProps) {
  const optionLabels = ["①", "②", "③", "④", "⑤"];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="modal-result">
        <div className="p-6">
          {/* Result Header */}
          <div className="text-center mb-6">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
              isCorrect ? 'bg-success-100' : 'bg-error-100'
            }`}>
              {isCorrect ? (
                <CheckCircle className="text-success-500 text-2xl" />
              ) : (
                <XCircle className="text-error-500 text-2xl" />
              )}
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2" data-testid="text-result-title">
              {isCorrect ? '정답입니다!' : '틀렸습니다.'}
            </h3>
            <p className="text-gray-600">
              {isCorrect ? '훌륭해요. 다음 문제로 넘어가세요.' : '정답을 확인하고 다음 문제로 넘어가세요.'}
            </p>
          </div>

          {/* Answer Information */}
          <div className="space-y-4 mb-6">
            {/* Selected Answer (if wrong) */}
            {!isCorrect && (
              <div className="bg-error-50 border border-error-200 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <XCircle className="text-error-500 mt-1" />
                  <div>
                    <h4 className="font-medium text-error-800 mb-1">선택한 답</h4>
                    <p className="text-error-700" data-testid="text-selected-answer">
                      {optionLabels[selectedAnswer]} {options[selectedAnswer]}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Correct Answer */}
            <div className="bg-success-50 border border-success-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <CheckCircle className="text-success-500 mt-1" />
                <div>
                  <h4 className="font-medium text-success-800 mb-1">정답</h4>
                  <p className="text-success-700" data-testid="text-correct-answer">
                    {optionLabels[correctAnswer]} {options[correctAnswer]}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Explanation */}
          <div className="mb-6">
            <h4 className="font-bold text-gray-900 mb-3">해설</h4>
            <div className="text-gray-700 leading-relaxed" data-testid="text-explanation">
              <p>{explanation}</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
            <Button
              onClick={onNext}
              className="flex-1 bg-primary-500 hover:bg-primary-600 text-white"
              data-testid="button-next-question"
            >
              다음 문제
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
              data-testid="button-close-modal"
            >
              닫기
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
