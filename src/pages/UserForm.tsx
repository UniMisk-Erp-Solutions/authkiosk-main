import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOath } from "@/contexts/OathContext";
import { UserFormData, Language } from "@/types/oath";
import { User } from "lucide-react";
import { toast } from "sonner";
import Keyboard from "react-simple-keyboard";
import "react-simple-keyboard/build/css/index.css";
import { useIdleTimer } from "@/hooks/use-idle-timer";
import { IdleTimerDisplay } from "@/components/IdleTimerDisplay";

// Translations for form text
const FORM_TEXTS = {
  english: {
    title: "Your Details",
    subtitle: "Please provide your information",
    nameLabel: "Full Name",
    emailLabel: "Email Address",
    optional: "(Optional)",
    namePlaceholder: "Enter your full name",
    emailPlaceholder: "Enter your email address",
    continue: "Continue",
    nameError: "Please enter your name",
    keyboardDone: "Done",
    keyboardSpace: "Space",
  },
  hindi: {
    title: "आपकी जानकारी",
    subtitle: "कृपया अपनी जानकारी प्रदान करें",
    nameLabel: "पूरा नाम",
    emailLabel: "ईमेल पता",
    optional: "(वैकल्पिक)",
    namePlaceholder: "अपना पूरा नाम दर्ज करें",
    emailPlaceholder: "अपना ईमेल पता दर्ज करें",
    continue: "जारी रखें",
    nameError: "कृपया अपना नाम दर्ज करें",
    keyboardDone: "पूर्ण",
    keyboardSpace: "स्पेस",
  },
  gujarati: {
    title: "તમારી વિગતો",
    subtitle: "કૃપા કરીને તમારી માહિતી પ્રદાન કરો",
    nameLabel: "પૂરું નામ",
    emailLabel: "ઇમેઇલ સરનામું",
    optional: "(વૈકલ્પિક)",
    namePlaceholder: "તમારું પૂરું નામ દાખલ કરો",
    emailPlaceholder: "તમારું ઇમેઇલ સરનામું દાખલ કરો",
    continue: "ચાલુ રાખો",
    nameError: "કૃપા કરીને તમારું નામ દાખલ કરો",
    keyboardDone: "પૂર્ણ",
    keyboardSpace: "સ્પેસ",
  },
};

const UserForm = () => {
  const navigate = useNavigate();
  const { language, setUserData } = useOath();
  const [formData, setFormData] = useState<UserFormData>({
    name: "",
    email: "",
  });
  const [activeInput, setActiveInput] = useState<string>("");
  const [capsLock, setCapsLock] = useState<boolean>(false); // OFF by default
  const keyboardRef = useRef<any>(null);
  
  const { secondsLeft } = useIdleTimer(60); // 60 seconds idle timeout

  if (!language) {
    navigate("/language");
    return null;
  }

  const texts = FORM_TEXTS[language];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error(texts.nameError);
      return;
    }

    setUserData(formData);
    navigate("/camera");
  };

  const onKeyPress = (button: string) => {
    if (button === "{bksp}") {
      if (activeInput && formData[activeInput as keyof UserFormData]) {
        setFormData({
          ...formData,
          [activeInput]: formData[activeInput as keyof UserFormData].slice(0, -1),
        });
      }
    } else if (button === "{space}") {
      setFormData({
        ...formData,
        [activeInput]: (formData[activeInput as keyof UserFormData] || "") + " ",
      });
    } else if (button === "{enter}") {
      setActiveInput("");
    } else if (button === "{shift}" || button === "{lock}") {
      setCapsLock(!capsLock);
    } else if (button.length === 1) {
      const currentValue = formData[activeInput as keyof UserFormData] || "";
      const isFirstChar = currentValue.length === 0;
      const lastChar = currentValue.slice(-1);
      const shouldCapitalize = isFirstChar || lastChar === " ";
      
      let char = button;
      if (shouldCapitalize) {
        // Always capitalize first letter of word
        char = button.toUpperCase();
      } else {
        // Use caps lock state for other letters
        char = capsLock ? button.toUpperCase() : button.toLowerCase();
      }
      
      setFormData({
        ...formData,
        [activeInput]: currentValue + char,
      });
    }
  };

  const onInputFocus = (inputName: string) => {
    setActiveInput(inputName);
  };

  return (
    <div className="min-h-screen gradient-nature flex flex-col items-center justify-center p-6 animate-fade-in">
      <IdleTimerDisplay secondsLeft={secondsLeft} />
      <div className="max-w-2xl w-full">
        <div className="bg-card rounded-3xl shadow-medium p-8 md:p-12">
          {/* Header */}
          <div className="text-center space-y-4 mb-8">
            <User className="w-16 h-16 text-primary mx-auto" />
            <h1 className="text-4xl font-bold text-primary">{texts.title}</h1>
            <p className="text-lg text-muted-foreground">
              {texts.subtitle}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-lg font-semibold">
                {texts.nameLabel} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                type="text"
                placeholder={texts.namePlaceholder}
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                onFocus={() => onInputFocus("name")}
                className="h-14 text-lg"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-lg font-semibold">
                {texts.emailLabel} <span className="text-muted-foreground">{texts.optional}</span>
              </Label>
              <Input
                id="email"
                type="email"
                placeholder={texts.emailPlaceholder}
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                onFocus={() => onInputFocus("email")}
                className="h-14 text-lg"
              />
            </div>

            <Button
              type="submit"
              className="btn-touch w-full bg-gradient-forest text-white mt-8"
            >
              {texts.continue}
            </Button>
          </form>

          {/* On-Screen Keyboard */}
          {activeInput && (
            <div className="mt-6">
              <Keyboard
                keyboardRef={(r) => (keyboardRef.current = r)}
                onKeyPress={onKeyPress}
                layout={{
                  default: capsLock
                    ? [
                        "1 2 3 4 5 6 7 8 9 0",
                        "Q W E R T Y U I O P",
                        "A S D F G H J K L",
                        "{shift} Z X C V B N M {bksp}",
                        "{space} @ . {enter}",
                      ]
                    : [
                        "1 2 3 4 5 6 7 8 9 0",
                        "q w e r t y u i o p",
                        "a s d f g h j k l",
                        "{shift} z x c v b n m {bksp}",
                        "{space} @ . {enter}",
                      ],
                }}
                display={{
                  "{bksp}": "⌫",
                  "{enter}": texts.keyboardDone,
                  "{space}": texts.keyboardSpace,
                  "{shift}": "⇧",
                }}
                theme="hg-theme-default hg-layout-default touch-keyboard"
                buttonTheme={[
                  {
                    class: "hg-button-space",
                    buttons: "{space}",
                  },
                  {
                    class: "hg-button-enter",
                    buttons: "{enter}",
                  },
                  {
                    class: capsLock ? "hg-button-shift-active" : "hg-button-shift",
                    buttons: "{shift}",
                  },
                ]}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserForm;
