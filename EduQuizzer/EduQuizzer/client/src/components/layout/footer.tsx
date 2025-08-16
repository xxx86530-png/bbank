import { BookOpen } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <BookOpen className="text-primary-500 text-xl" />
              <span className="font-bold text-gray-900 font-ui">국어 문제은행</span>
            </div>
            <p className="text-gray-600 text-sm">
              체계적인 국어 학습을 위한 스마트 문제은행 서비스입니다.
            </p>
          </div>
          
          <div>
            <h3 className="font-bold text-gray-900 mb-4">학습 지원</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li><a href="#" className="hover:text-primary-500">학습 가이드</a></li>
              <li><a href="#" className="hover:text-primary-500">문제 유형별 해설</a></li>
              <li><a href="#" className="hover:text-primary-500">학습 통계</a></li>
              <li><a href="#" className="hover:text-primary-500">FAQ</a></li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-bold text-gray-900 mb-4">고객 지원</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li><a href="#" className="hover:text-primary-500">문의하기</a></li>
              <li><a href="#" className="hover:text-primary-500">이용약관</a></li>
              <li><a href="#" className="hover:text-primary-500">개인정보처리방침</a></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-gray-200 mt-8 pt-8 text-center text-sm text-gray-500">
          <p>&copy; 2024 국어 문제은행. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
