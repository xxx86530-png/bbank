import { BookOpen, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";

interface HeaderProps {
  user: any;
  logout: () => void;
}

export function Header({ user, logout }: HeaderProps) {

  const { data: dailyGoal } = useQuery({
    queryKey: ["/api/daily-goal"],
    enabled: !!user,
  });

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <BookOpen className="text-primary-500 text-2xl" />
              <h1 className="text-xl font-bold text-gray-900 font-ui">국어 문제은행</h1>
            </div>
          </div>
          
          {user && (
            <div className="flex items-center space-x-4">
              <div className="hidden sm:flex items-center space-x-3 text-sm text-gray-600">
                <span className="font-medium">{user.name}</span>
                <span className="text-gray-400">|</span>
                <span>
                  오늘 학습: <span className="text-primary-500 font-medium">
                    {(dailyGoal as any)?.currentProgress || 0}문제
                  </span>
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="p-2 text-gray-400 hover:text-gray-600"
                data-testid="button-logout"
              >
                <User className="text-xl" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
