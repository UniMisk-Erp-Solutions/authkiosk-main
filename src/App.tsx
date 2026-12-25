import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { OathProvider } from "./contexts/OathContext";
import Welcome from "./pages/Welcome";
import LanguageSelection from "./pages/LanguageSelection";
import UserForm from "./pages/UserForm";
import Camera from "./pages/Camera";
import OathSelection from "./pages/OathSelection";
import OathReading from "./pages/OathReading";
import Quiz from "./pages/Quiz";
import Certificate from "./pages/Certificate";
import Feedback from "./pages/Feedback";
import Verify from "./pages/Verify";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <OathProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Welcome />} />
            <Route path="/language" element={<LanguageSelection />} />
            <Route path="/form" element={<UserForm />} />
            <Route path="/camera" element={<Camera />} />
            <Route path="/oath-selection" element={<OathSelection />} />
            <Route path="/oath-reading" element={<OathReading />} />
            <Route path="/quiz" element={<Quiz />} />
            <Route path="/certificate" element={<Certificate />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/verify/:oathId" element={<Verify />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </OathProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
