import { createContext, useContext, useState, ReactNode } from "react";
import { Language, UserFormData, OathData } from "@/types/oath";

interface OathContextType {
  language: Language | null;
  setLanguage: (lang: Language) => void;
  userData: UserFormData | null;
  setUserData: (data: UserFormData) => void;
  photo: string | null;
  setPhoto: (photo: string) => void;
  selectedOath: string | null;
  setSelectedOath: (oath: string) => void;
  oathId: string | null;
  setOathId: (id: string) => void;
  resetContext: () => void;
}

const OathContext = createContext<OathContextType | undefined>(undefined);

export const OathProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language | null>(null);
  const [userData, setUserData] = useState<UserFormData | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [selectedOath, setSelectedOath] = useState<string | null>(null);
  const [oathId, setOathId] = useState<string | null>(null);

  const resetContext = () => {
    setLanguage(null);
    setUserData(null);
    setPhoto(null);
    setSelectedOath(null);
    setOathId(null);
  };

  return (
    <OathContext.Provider
      value={{
        language,
        setLanguage,
        userData,
        setUserData,
        photo,
        setPhoto,
        selectedOath,
        setSelectedOath,
        oathId,
        setOathId,
        resetContext,
      }}
    >
      {children}
    </OathContext.Provider>
  );
};

export const useOath = () => {
  const context = useContext(OathContext);
  if (!context) {
    throw new Error("useOath must be used within OathProvider");
  }
  return context;
};
