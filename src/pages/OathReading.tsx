import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useOath } from "@/contexts/OathContext";
import { useIdleTimer } from "@/hooks/use-idle-timer";
import { IdleTimerDisplay } from "@/components/IdleTimerDisplay";

const OathReading = () => {
  const navigate = useNavigate();
  const { selectedOath } = useOath();
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const { secondsLeft } = useIdleTimer(60); // 60 seconds idle timeout

  if (!selectedOath) {
    navigate("/oath-selection");
    return null;
  }

  const words = selectedOath.split(" ");

  useEffect(() => {
    // Start karaoke animation
    const duration = 500; // milliseconds per word
    let currentIndex = 0;

    const interval = setInterval(() => {
      setHighlightedIndex(currentIndex);
      currentIndex++;

      if (currentIndex >= words.length) {
        clearInterval(interval);
        // Wait a bit before showing the continue button
        setTimeout(() => {
          setHighlightedIndex(words.length);
        }, 1000);
      }
    }, duration);

    return () => clearInterval(interval);
  }, [words.length]);

  const handleContinue = () => {
    navigate("/quiz");
  };

  return (
    <div className="min-h-screen gradient-nature flex flex-col items-center justify-center p-6 animate-fade-in">
      <IdleTimerDisplay secondsLeft={secondsLeft} />
      <div className="max-w-4xl w-full space-y-12">
        {/* Title */}
        <h1 className="text-4xl md:text-5xl font-bold text-center text-primary">
          Read Your Oath
        </h1>

        {/* Oath Text with Karaoke Effect */}
        <div className="bg-card rounded-3xl shadow-medium p-8 md:p-12">
          <div className="text-2xl md:text-4xl leading-relaxed text-center">
            {words.map((word, index) => (
              <span
                key={index}
                className={`karaoke-text inline-block mr-2 ${
                  index === highlightedIndex
                    ? "karaoke-highlight"
                    : index < highlightedIndex
                    ? "text-accent"
                    : "text-muted-foreground"
                }`}
              >
                {word}
              </span>
            ))}
          </div>
        </div>

        {/* Continue Button */}
        {highlightedIndex >= words.length && (
          <Button
            onClick={handleContinue}
            className="btn-touch w-full bg-gradient-forest text-white animate-scale-in"
          >
            Proceed to Quiz
          </Button>
        )}
      </div>
    </div>
  );
};

export default OathReading;
