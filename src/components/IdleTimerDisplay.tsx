import { Clock, Home } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface IdleTimerDisplayProps {
  secondsLeft?: number;
  showHomeButton?: boolean;
}

export const IdleTimerDisplay = ({ secondsLeft, showHomeButton = true }: IdleTimerDisplayProps) => {
  const navigate = useNavigate();
  
  return (
    <div className="fixed top-4 right-4 flex items-center gap-2 z-50 flex-row-reverse">
      {/* Home Button - Always on the rightmost position */}
      {showHomeButton && (
        <Button
          onClick={() => navigate("/")}
          variant="outline"
          size="icon"
          className="bg-card/90 backdrop-blur-sm rounded-2xl shadow-medium w-12 h-12 hover:bg-primary hover:text-primary-foreground border-2"
          aria-label="Go to home"
        >
          <Home className="w-5 h-5" />
        </Button>
      )}
      
      {/* Timer - To the left of home button */}
      {secondsLeft !== undefined && (
        <div className="bg-card/90 backdrop-blur-sm rounded-2xl shadow-medium px-4 py-2 flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          <span className="text-sm font-semibold text-foreground">
            Time left: {Math.floor(secondsLeft / 60)}:{(secondsLeft % 60).toString().padStart(2, '0')}
          </span>
        </div>
      )}
    </div>
  );
};
