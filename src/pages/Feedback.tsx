import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useOath } from "@/contexts/OathContext";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useIdleTimer } from "@/hooks/use-idle-timer";
import { IdleTimerDisplay } from "@/components/IdleTimerDisplay";

const Feedback = () => {
  const navigate = useNavigate();
  const { oathId, resetContext } = useOath();
  const [rating, setRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { secondsLeft } = useIdleTimer(60);

  const handleStarClick = (starValue: number) => {
    setRating(starValue);
  };

  const handleStarHover = (starValue: number) => {
    setHoveredRating(starValue);
  };

  const handleStarLeave = () => {
    setHoveredRating(0);
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error("Please select a rating before submitting");
      return;
    }

    if (!oathId) {
      toast.error("Unable to submit feedback. Please try again.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from("feedback")
        .insert({
          oath_id: oathId,
          rating: rating,
        });

      if (error) throw error;

      toast.success("Thank you for your feedback!");
      
      // Navigate to home after a short delay
      setTimeout(() => {
        resetContext();
        navigate("/");
      }, 1500);
    } catch (error) {
      console.error("Error submitting feedback:", error);
      toast.error("Failed to submit feedback. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    resetContext();
    navigate("/");
  };

  const displayRating = hoveredRating || rating;

  return (
    <div className="min-h-screen gradient-nature flex flex-col items-center justify-center p-6 animate-fade-in">
      <IdleTimerDisplay secondsLeft={secondsLeft} />
      <div className="max-w-2xl w-full">
        <div className="bg-card rounded-3xl shadow-medium p-8 md:p-12 text-center space-y-8">
          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl font-bold text-primary mb-2">
              How was your experience?
            </h1>
            <p className="text-xl text-muted-foreground">
              Please rate your experience with us
            </p>
          </div>

          {/* Star Rating */}
          <div className="flex items-center justify-center gap-3 md:gap-4 py-8">
            {[1, 2, 3, 4, 5].map((starValue) => (
              <button
                key={starValue}
                type="button"
                onClick={() => handleStarClick(starValue)}
                onMouseEnter={() => handleStarHover(starValue)}
                onMouseLeave={handleStarLeave}
                className="transition-transform duration-200 hover:scale-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-full p-1"
                disabled={isSubmitting}
                aria-label={`Rate ${starValue} out of 5 stars`}
              >
                <Star
                  className={`w-16 h-16 md:w-20 md:h-20 transition-colors duration-200 ${
                    starValue <= displayRating
                      ? "fill-yellow-400 text-yellow-400"
                      : "fill-gray-300 text-gray-300"
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Rating Text */}
          {rating > 0 && (
            <p className="text-lg font-semibold text-primary">
              {rating === 1 && "Poor"}
              {rating === 2 && "Fair"}
              {rating === 3 && "Good"}
              {rating === 4 && "Very Good"}
              {rating === 5 && "Excellent"}
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Button
              onClick={handleSubmit}
              disabled={rating === 0 || isSubmitting}
              className="btn-touch flex-1 bg-gradient-forest text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Submitting..." : "Submit Feedback"}
            </Button>
            <Button
              onClick={handleSkip}
              variant="outline"
              className="btn-touch flex-1"
              disabled={isSubmitting}
            >
              Skip
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Feedback;

