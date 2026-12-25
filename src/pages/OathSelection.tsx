import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useOath } from "@/contexts/OathContext";
import { OATHS, OATH_TITLES } from "@/types/oath";
import { ScrollText } from "lucide-react";
import { useIdleTimer } from "@/hooks/use-idle-timer";
import { IdleTimerDisplay } from "@/components/IdleTimerDisplay";

const OathSelection = () => {
  const navigate = useNavigate();
  const { language, photo, setSelectedOath } = useOath();

  const { secondsLeft } = useIdleTimer(60); // 60 seconds idle timeout

  if (!language || !photo) {
    navigate("/");
    return null;
  }

  const oaths = OATHS[language];
  const oathTitles = OATH_TITLES[language];

  const handleOathSelect = (oath: string) => {
    setSelectedOath(oath);
    navigate("/oath-reading");
  };

  return (
    <div className="h-screen gradient-nature flex flex-col items-center justify-center p-4 overflow-hidden animate-fade-in">
      <IdleTimerDisplay secondsLeft={secondsLeft} />
      <div className="w-full h-full max-w-7xl flex flex-col">
        {/* Header - Compact */}
        <div className="text-center space-y-2 mb-4 flex-shrink-0">
          <ScrollText className="w-12 h-12 text-primary mx-auto" />
          <h1 className="text-3xl md:text-4xl font-bold text-primary">
            Choose Your Oath
          </h1>
          <p className="text-base md:text-lg text-muted-foreground">
            Select the pledge that resonates with you
          </p>
        </div>

        {/* Oath Options - Grid Layout */}
        <div className="grid grid-cols-2 gap-2.5 flex-1 overflow-hidden pb-2 auto-rows-fr">
          {oaths.map((oath, index) => (
            <Button
              key={index}
              onClick={() => handleOathSelect(oath)}
              className="btn-touch bg-card hover:bg-primary hover:text-primary-foreground text-foreground border-2 border-border text-left p-3 h-full flex flex-col justify-center whitespace-normal leading-snug"
            >
              <div className="w-full h-full flex flex-col justify-center">
                <div className="text-sm font-bold text-accent mb-1 flex-shrink-0 text-center">
                  Oath {index + 1}
                </div>
                <div className="text-base font-semibold flex-1 flex items-center justify-center overflow-hidden text-center">
                  <span>{oathTitles[index]}</span>
                </div>
              </div>
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OathSelection;
