import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useOath } from "@/contexts/OathContext";
import { Language, LANGUAGE_LABELS } from "@/types/oath";
import { Globe } from "lucide-react";
import { IdleTimerDisplay } from "@/components/IdleTimerDisplay";

const LanguageSelection = () => {
  const navigate = useNavigate();
  const { setLanguage } = useOath();

  const handleLanguageSelect = (lang: Language) => {
    setLanguage(lang);
    navigate("/form");
  };

  const languages: Language[] = ["english", "hindi", "gujarati"];

  return (
    <div className="min-h-screen gradient-nature flex flex-col items-center justify-center p-6 animate-fade-in">
      <IdleTimerDisplay showHomeButton={true} />
      <div className="max-w-2xl w-full space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <Globe className="w-16 h-16 text-primary mx-auto mb-4" />
          <h1 className="text-4xl md:text-5xl font-bold text-primary">
            Select Your Language
          </h1>
          <p className="text-xl text-muted-foreground">
            Choose your preferred language for the oath ceremony
          </p>
        </div>

        {/* Language Buttons */}
        <div className="space-y-4 mt-12">
          {languages.map((lang) => (
            <Button
              key={lang}
              onClick={() => handleLanguageSelect(lang)}
              className="btn-touch w-full bg-card hover:bg-primary hover:text-primary-foreground text-foreground border-2 border-border text-2xl py-8 justify-center"
            >
              {LANGUAGE_LABELS[lang]}
            </Button>
          ))}
        </div>

        {/* Info Text */}
        <p className="text-center text-sm text-muted-foreground mt-8">
          This language will be used throughout your oath experience
        </p>
      </div>
    </div>
  );
};

export default LanguageSelection;
