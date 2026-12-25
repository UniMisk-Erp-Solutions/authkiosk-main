import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useOath } from "@/contexts/OathContext";
import { useIdleTimer } from "@/hooks/use-idle-timer";
import { IdleTimerDisplay } from "@/components/IdleTimerDisplay";
import { toast } from "sonner";

interface Question {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number; // Index of correct answer (0-based)
}

// Question pools for each language
const QUESTION_POOL_GUJARATI: Question[] = [
  {
    id: 1,
    question: "ખિજડિયા પક્ષી અભયારણ્ય ગુજરાતના કયા જિલ્લામાં આવેલું છે?",
    options: ["કચ્છ", "જામનગર", "ગીર સોમનાથ", "પંચમહાલ"],
    correctAnswer: 1,
  },
  {
    id: 2,
    question: "ખિજડિયા પક્ષી અભયારણ્ય મુખ્યત્વે કઈ બાબતના સંરક્ષણ માટે મહત્વપૂર્ણ છે?",
    options: ["રણના સરિસૃપો", "જળચર અને સ્થળાંતર કરતી પક્ષીઓ", "દરિયાઈ સસ્તનપ્રાણી", "ઘાસમેદાનના પ્રાણી"],
    correctAnswer: 1,
  },
  {
    id: 3,
    question: "ખિજડિયા પક્ષી અભયારણ્ય ગુજરાતના કયા પર્યાવરણીય તંત્રનું પ્રતિનિધિત્વ કરે છે?",
    options: ["જંગલ", "જળચર પ્રદેશ (વેટલેન્ડ)", "આલ્પાઈન", "રણ"],
    correctAnswer: 1,
  },
  {
    id: 4,
    question: "MISHTI પહેલ ગુજરાતમાં મુખ્યત્વે કઈ બાબતના સંરક્ષણ પર કેન્દ્રિત છે?",
    options: ["ઘાસમેદાન", "મૅન્ગ્રોવ", "રણ", "કોરલ રીફ"],
    correctAnswer: 1,
  },
  {
    id: 5,
    question: "ગુજરાતમાં મૅન્ગ્રોવ મુખ્યત્વે કયા વિસ્તારમાં જોવા મળે છે?",
    options: ["પર્વતીય વિસ્તાર", "આંતરિક મેદાનો", "તટવર્તી અને જ્વારીય વિસ્તાર", "જંગલ વિસ્તાર"],
    correctAnswer: 2,
  },
  {
    id: 6,
    question: "બાર્ડા વન્યજીવ અભયારણ્યને કયા હેતુથી વિકસાવવામાં આવી રહ્યું છે?",
    options: ["પક્ષી અભયારણ્ય", "દરિયાઈ અભયારણ્ય", "એશિયાટિક સિંહો માટે બીજું ઘર", "બોટાનિકલ ગાર્ડન"],
    correctAnswer: 2,
  },
  {
    id: 7,
    question: "વિશ્વમાં એશિયાટિક સિંહોનું એકમાત્ર કુદરતી નિવાસ સ્થાન કયું છે?",
    options: ["બાર્ડા", "ગીર જંગલ", "રણથંભોર", "કૉર્બેટ"],
    correctAnswer: 1,
  },
  {
    id: 8,
    question: "બાર્ડાને વૈકલ્પિક નિવાસસ્થાન તરીકે વિકસાવવાથી શું ફાયદો થાય છે?",
    options: ["ખનન વધે છે", "ગીર જંગલ પરનો દબાણ ઘટે છે", "શહેરો વિસ્તરે છે", "ખેતી પ્રોત્સાહિત થાય છે"],
    correctAnswer: 1,
  },
  {
    id: 9,
    question: "કરુણા અભિયાન કયા વિભાગની મુખ્ય પહેલ છે?",
    options: ["પ્રવાસન", "વન અને પર્યાવરણ વિભાગ", "ખેતી", "શિક્ષણ"],
    correctAnswer: 1,
  },
  {
    id: 10,
    question: "ગુજરાતમાં કરુણા અભિયાન કયા સમયગાળા દરમિયાન યોજાય છે?",
    options: ["1–10 જાન્યુઆરી", "10–20 જાન્યુઆરી", "15–25 જાન્યુઆરી", "1–15 ફેબ્રુઆરી"],
    correctAnswer: 1,
  },
  {
    id: 11,
    question: "કરુણા અભિયાન હેઠળ કયો પતંગ દોરો પ્રતિબંધિત છે?",
    options: ["કપાસનો દોરો", "ઊનનો દોરો", "ચાઇનીઝ માંઝા", "જુટનો દોરો"],
    correctAnswer: 2,
  },
  {
    id: 12,
    question: "ગુજરાતમાં 24×7 વન વિભાગની હેલ્પલાઇન નંબર કયો છે?",
    options: ["1913", "1875", "1926", "1956"],
    correctAnswer: 2,
  },
  {
    id: 13,
    question: "બ્લેકબક કયા રાજ્યનો રાજ્ય પ્રાણી છે?",
    options: ["રાજસ્થાન", "ગુજરાત", "મહારાષ્ટ્ર", "મધ્ય પ્રદેશ"],
    correctAnswer: 1,
  },
  {
    id: 14,
    question: "ગુજરાતમાં બ્લેકબક મુખ્યત્વે ક્યાં રહે છે?",
    options: ["ઘન જંગલો", "જળચર પ્રદેશ", "ઘાસમેદાન અને ખુલ્લા મેદાનો", "મૅન્ગ્રોવ"],
    correctAnswer: 2,
  },
  {
    id: 15,
    question: "નર બ્લેકબકની વિશિષ્ટ ઓળખ શું છે?",
    options: ["સપાટ શિંગડા", "સર્પાકાર શિંગડા", "નાની પૂંછડી", "શિંગડા નથી"],
    correctAnswer: 1,
  },
  {
    id: 16,
    question: "બ્લેકબકનું સંરક્ષણ મુખ્યત્વે કયા પર્યાવરણના સંરક્ષણમાં મદદ કરે છે?",
    options: ["દરિયાઈ પર્યાવરણ", "જંગલ પર્યાવરણ", "ઘાસમેદાન પર્યાવરણ", "શહેરી પર્યાવરણ"],
    correctAnswer: 2,
  },
  {
    id: 17,
    question: "MISHTI પહેલ મૅન્ગ્રોવ સંરક્ષણ સાથે કઈ બાબતને પ્રોત્સાહન આપે છે?",
    options: ["ઔદ્યોગિક વિકાસ", "સમુદાયની ભાગીદારી", "ખનન", "માત્ર પ્રવાસન"],
    correctAnswer: 1,
  },
  {
    id: 18,
    question: "મૅન્ગ્રોવ સંરક્ષણ ગુજરાતમાં શું મદદ કરે છે?",
    options: ["ભૂક્ષય વધે છે", "તટવર્તી વિસ્તારોનું રક્ષણ કરે છે", "જૈવ વૈવિધ્ય ઘટાડે છે", "જળચર પ્રદેશ સુકાઈ જાય છે"],
    correctAnswer: 1,
  },
  {
    id: 19,
    question: "કરુણા અભિયાનનો મુખ્ય હેતુ શું છે?",
    options: ["પતંગ વેચાણ વધારવું", "પક્ષી અને પ્રાણીઓનું રક્ષણ", "રાત્રિ પતંગ ઉડાડવું", "પ્લાસ્ટિકનો ઉપયોગ વધારવો"],
    correctAnswer: 1,
  },
  {
    id: 20,
    question: "ગુજરાતમાં એશિયાટિક સિંહોના સંરક્ષણથી શું લાભ થાય છે?",
    options: ["રણ પર્યાવરણ", "દરિયાઈ જીવન", "જંગલ પર્યાવરણનું સંતુલન", "શહેરી જૈવ વૈવિધ્ય"],
    correctAnswer: 2,
  },
  {
    id: 21,
    question: "કરુણા અભિયાન હેઠળ 24×7 વન વિભાગની હેલ્પલાઇન નંબર કયો છે?",
    options: ["1913", "1926", "1956", "1875"],
    correctAnswer: 1,
  },
  {
    id: 22,
    question: "ગુજરાતમાં કરુણા એનિમલ એમ્બ્યુલન્સ હેલ્પલાઇન નંબર કયો છે?",
    options: ["1948", "1956", "1975", "1962"],
    correctAnswer: 3,
  },
  {
    id: 23,
    question: "નજીકના સારવાર કેન્દ્ર વિશે માહિતી મેળવવા માટે નાગરિકો કયા વોટ્સએપ નંબર પર \"hi\" મોકલી શકે છે અથવા મિસ્ડ કોલ આપી શકે છે?",
    options: ["8320002000", "8320002010", "8320002200", "8320000020"],
    correctAnswer: 0,
  },
  {
    id: 24,
    question: "આપવામાં આવેલી માહિતી મુજબ ગુજરાતમાં એશિયાટિક સિંહોની હાલની વસ્તી કેટલી છે?",
    options: ["872", "883", "891", "905"],
    correctAnswer: 2,
  },
];

const QUESTION_POOL_HINDI: Question[] = [
  {
    id: 1,
    question: "खिजड़िया पक्षी अभयारण्य गुजरात के किस जिले में स्थित है?",
    options: ["कच्छ", "जामनगर", "गिर सोमनाथ", "पंचमहल"],
    correctAnswer: 1,
  },
  {
    id: 2,
    question: "खिजड़िया पक्षी अभयारण्य मुख्य रूप से किसके संरक्षण के लिए महत्वपूर्ण है?",
    options: ["रेगिस्तानी सरीसृप", "आर्द्रभूमि और प्रवासी पक्षी", "समुद्री स्तनधारी", "घासभूमि के जानवर"],
    correctAnswer: 1,
  },
  {
    id: 3,
    question: "खिजड़िया पक्षी अभयारण्य गुजरात के किस पारिस्थितिकी तंत्र का प्रतिनिधित्व करता है?",
    options: ["वन", "आर्द्रभूमि", "अल्पाइन", "मरुस्थल"],
    correctAnswer: 1,
  },
  {
    id: 4,
    question: "MISHTI पहल गुजरात में किसके संरक्षण पर केंद्रित है?",
    options: ["घासभूमि", "मैंग्रोव", "मरुस्थल", "कोरल रीफ"],
    correctAnswer: 1,
  },
  {
    id: 5,
    question: "गुजरात में मैंग्रोव मुख्य रूप से कहाँ पाए जाते हैं?",
    options: ["पर्वतीय क्षेत्र", "आंतरिक मैदान", "तटीय एवं ज्वारीय क्षेत्र", "वन क्षेत्र"],
    correctAnswer: 2,
  },
  {
    id: 6,
    question: "बारडा वन्यजीव अभयारण्य को किस उद्देश्य से विकसित किया जा रहा है?",
    options: ["पक्षी अभयारण्य", "समुद्री अभयारण्य", "एशियाटिक शेरों का दूसरा घर", "वनस्पति उद्यान"],
    correctAnswer: 2,
  },
  {
    id: 7,
    question: "विश्व में एशियाटिक शेरों का एकमात्र प्राकृतिक आवास कौन-सा है?",
    options: ["बारडा", "गिर वन", "रणथंभोर", "कॉर्बेट"],
    correctAnswer: 1,
  },
  {
    id: 8,
    question: "बारडा को वैकल्पिक आवास के रूप में विकसित करने से क्या लाभ होता है?",
    options: ["खनन बढ़ता है", "गिर वन पर दबाव कम होता है", "शहरों का विस्तार होता है", "कृषि को बढ़ावा मिलता है"],
    correctAnswer: 1,
  },
  {
    id: 9,
    question: "करुणा अभियान किस विभाग की प्रमुख पहल है?",
    options: ["पर्यटन", "वन एवं पर्यावरण विभाग", "कृषि", "शिक्षा"],
    correctAnswer: 1,
  },
  {
    id: 10,
    question: "गुजरात में करुणा अभियान किस अवधि के दौरान आयोजित किया जाता है?",
    options: ["1–10 जनवरी", "10–20 जनवरी", "15–25 जनवरी", "1–15 फरवरी"],
    correctAnswer: 1,
  },
  {
    id: 11,
    question: "करुणा अभियान के तहत किस पतंग की डोर पर प्रतिबंध है?",
    options: ["कपास की डोर", "ऊन की डोर", "चाइनीज़ मांझा", "जूट की डोर"],
    correctAnswer: 2,
  },
  {
    id: 12,
    question: "गुजरात में 24×7 वन विभाग की हेल्पलाइन संख्या क्या है?",
    options: ["1913", "1875", "1926", "1956"],
    correctAnswer: 2,
  },
  {
    id: 13,
    question: "ब्लैकबक किस राज्य का राज्य पशु है?",
    options: ["राजस्थान", "गुजरात", "महाराष्ट्र", "मध्य प्रदेश"],
    correctAnswer: 1,
  },
  {
    id: 14,
    question: "गुजरात में ब्लैकबक मुख्य रूप से कहाँ पाए जाते हैं?",
    options: ["घने वन", "आर्द्रभूमि", "घासभूमि एवं खुले मैदान", "मैंग्रोव"],
    correctAnswer: 2,
  },
  {
    id: 15,
    question: "नर ब्लैकबक की विशिष्ट पहचान क्या है?",
    options: ["सपाट सींग", "सर्पिलाकार सींग", "छोटी पूंछ", "बिना सींग"],
    correctAnswer: 1,
  },
  {
    id: 16,
    question: "ब्लैकबक का संरक्षण मुख्य रूप से किस पारिस्थितिकी तंत्र को सुरक्षित रखने में सहायक है?",
    options: ["समुद्री", "वन", "घासभूमि", "शहरी"],
    correctAnswer: 2,
  },
  {
    id: 17,
    question: "MISHTI पहल मैंग्रोव संरक्षण के साथ किसे बढ़ावा देती है?",
    options: ["औद्योगिक विकास", "सामुदायिक भागीदारी", "खनन", "केवल पर्यटन"],
    correctAnswer: 1,
  },
  {
    id: 18,
    question: "मैंग्रोव संरक्षण गुजरात में किस प्रकार सहायक है?",
    options: ["कटाव बढ़ाता है", "तटीय क्षेत्रों की रक्षा करता है", "जैव विविधता घटाता है", "आर्द्रभूमि सुखाता है"],
    correctAnswer: 1,
  },
  {
    id: 19,
    question: "करुणा अभियान का मुख्य उद्देश्य क्या है?",
    options: ["पतंग बिक्री बढ़ाना", "पक्षियों और जानवरों की रक्षा", "रात्रि पतंग उड़ाना", "प्लास्टिक उपयोग बढ़ाना"],
    correctAnswer: 1,
  },
  {
    id: 20,
    question: "गुजरात में एशियाटिक शेरों का संरक्षण किसे समर्थन देता है?",
    options: ["मरुस्थलीय पारिस्थितिकी", "समुद्री जीवन", "वन पारिस्थितिकी संतुलन", "शहरी जैव विविधता"],
    correctAnswer: 2,
  },
  {
    id: 21,
    question: "करुणा अभियान के अंतर्गत 24×7 वन विभाग की हेल्पलाइन संख्या कौन-सी है?",
    options: ["1913", "1926", "1956", "1875"],
    correctAnswer: 1,
  },
  {
    id: 22,
    question: "गुजरात में करुणा एनिमल एंबुलेंस हेल्पलाइन संख्या क्या है?",
    options: ["1948", "1956", "1975", "1962"],
    correctAnswer: 3,
  },
  {
    id: 23,
    question: "निकटतम उपचार केंद्र की जानकारी के लिए नागरिक किस व्हाट्सएप नंबर पर \"hi\" भेज सकते हैं या मिस्ड कॉल दे सकते हैं?",
    options: ["8320002000", "8320002010", "8320002200", "8320000020"],
    correctAnswer: 0,
  },
  {
    id: 24,
    question: "उपलब्ध जानकारी के अनुसार गुजरात में एशियाटिक शेरों की वर्तमान संख्या कितनी है?",
    options: ["872", "883", "891", "905"],
    correctAnswer: 2,
  },
];

const QUESTION_POOL_ENGLISH: Question[] = [
  {
    id: 1,
    question: "Khijadia Bird Sanctuary is located in which district of Gujarat?",
    options: ["Kutch", "Jamnagar", "Gir Somnath", "Panchmahal"],
    correctAnswer: 1,
  },
  {
    id: 2,
    question: "Khijadia Bird Sanctuary is important for conserving:",
    options: ["Desert reptiles", "Wetland and migratory birds", "Marine mammals", "Grassland animals"],
    correctAnswer: 1,
  },
  {
    id: 3,
    question: "Khijadia Bird Sanctuary represents which ecosystem of Gujarat?",
    options: ["Forest", "Wetland", "Alpine", "Desert"],
    correctAnswer: 1,
  },
  {
    id: 4,
    question: "MISHTI initiative of Gujarat focuses on conservation of:",
    options: ["Grasslands", "Mangroves", "Deserts", "Coral reefs"],
    correctAnswer: 1,
  },
  {
    id: 5,
    question: "Mangroves in Gujarat are mainly found in:",
    options: ["Mountain regions", "Inland plains", "Coastal and tidal areas", "Forest interiors"],
    correctAnswer: 2,
  },
  {
    id: 6,
    question: "Barda Wildlife Sanctuary is being developed as:",
    options: ["Bird sanctuary", "Marine reserve", "Second home for Asiatic lions", "Botanical garden"],
    correctAnswer: 2,
  },
  {
    id: 7,
    question: "The only natural habitat of Asiatic lions in the world is:",
    options: ["Barda", "Gir Forest", "Ranthambore", "Corbett"],
    correctAnswer: 1,
  },
  {
    id: 8,
    question: "Developing Barda as an alternative habitat helps to:",
    options: ["Increase mining", "Reduce pressure on Gir Forest", "Expand cities", "Promote farming"],
    correctAnswer: 1,
  },
  {
    id: 9,
    question: "Karuna Abhiyan is a flagship initiative of which department?",
    options: ["Tourism", "Forest & Environment Department", "Agriculture", "Education"],
    correctAnswer: 1,
  },
  {
    id: 10,
    question: "Karuna Abhiyan is observed in Gujarat during:",
    options: ["1–10 January", "10–20 January", "15–25 January", "1–15 February"],
    correctAnswer: 1,
  },
  {
    id: 11,
    question: "Which kite string is banned in Gujarat under Karuna Abhiyan?",
    options: ["Cotton string", "Wool string", "Chinese manjha", "Jute string"],
    correctAnswer: 2,
  },
  {
    id: 12,
    question: "The 24×7 Forest Department helpline number in Gujarat is:",
    options: ["1913", "1875", "1926", "1956"],
    correctAnswer: 2,
  },
  {
    id: 13,
    question: "Blackbuck is the state animal of:",
    options: ["Rajasthan", "Gujarat", "Maharashtra", "Madhya Pradesh"],
    correctAnswer: 1,
  },
  {
    id: 14,
    question: "Blackbucks in Gujarat mainly inhabit:",
    options: ["Dense forests", "Wetlands", "Grasslands and open plains", "Mangroves"],
    correctAnswer: 2,
  },
  {
    id: 15,
    question: "A distinctive feature of male Blackbucks is:",
    options: ["Flat horns", "Spiral horns", "Short tail", "No horns"],
    correctAnswer: 1,
  },
  {
    id: 16,
    question: "Conservation of Blackbucks mainly helps preserve:",
    options: ["Marine ecosystems", "Forest ecosystems", "Grassland ecosystems", "Urban ecosystems"],
    correctAnswer: 2,
  },
  {
    id: 17,
    question: "MISHTI promotes mangrove conservation along with:",
    options: ["Industrial growth", "Community participation", "Mining", "Tourism only"],
    correctAnswer: 1,
  },
  {
    id: 18,
    question: "Mangrove conservation helps Gujarat by:",
    options: ["Increasing erosion", "Protecting coastlines", "Reducing biodiversity", "Drying wetlands"],
    correctAnswer: 1,
  },
  {
    id: 19,
    question: "Karuna Abhiyan mainly aims to:",
    options: ["Promote kite sales", "Protect birds and animals", "Encourage night flying", "Increase plastic use"],
    correctAnswer: 1,
  },
  {
    id: 20,
    question: "Protection of Asiatic lions in Gujarat supports:",
    options: ["Desert ecology", "Marine life", "Forest ecosystem balance", "Urban biodiversity"],
    correctAnswer: 2,
  },
  {
    id: 21,
    question: "Under Karuna Abhiyan, which number is the 24×7 Forest Department helpline?",
    options: ["1913", "1926", "1956", "1875"],
    correctAnswer: 1,
  },
  {
    id: 22,
    question: "The Karuna Animal Ambulance Helpline number in Gujarat is:",
    options: ["1948", "1956", "1975", "1962"],
    correctAnswer: 3,
  },
  {
    id: 23,
    question: "To find the nearest treatment center, citizens can send \"hi\" or give a missed call on WhatsApp to:",
    options: ["8320002000", "8320002010", "8320002200", "8320000020"],
    correctAnswer: 0,
  },
  {
    id: 24,
    question: "As per the given information, the current population of Asiatic lions in Gujarat is:",
    options: ["872", "883", "891", "905"],
    correctAnswer: 2,
  },
];

// Function to get question pool based on language
const getQuestionPool = (lang: string | null): Question[] => {
  switch (lang) {
    case "gujarati":
      return QUESTION_POOL_GUJARATI;
    case "hindi":
      return QUESTION_POOL_HINDI;
    case "english":
    default:
      return QUESTION_POOL_ENGLISH;
  }
};

// Function to randomly select 5 questions from the pool
const selectRandomQuestions = (lang: string | null): Question[] => {
  const pool = getQuestionPool(lang);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 5);
};

const Quiz = () => {
  const navigate = useNavigate();
  const { selectedOath, resetContext, language } = useOath();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [quizPassed, setQuizPassed] = useState(false);
  const [attemptCount, setAttemptCount] = useState(1); // Track number of attempts
  const attemptCountRef = useRef(1); // Persistent ref to track attempts
  const [answerRevealed, setAnswerRevealed] = useState<boolean[]>([]); // Track if answer is revealed for each question

  const { secondsLeft } = useIdleTimer(60); // 60 seconds idle timeout

  useEffect(() => {
    if (!selectedOath) {
      navigate("/oath-selection");
      return;
    }

    // Initialize quiz with random questions only on first mount
    // Don't reset attemptCount when selectedOath changes
    const randomQuestions = selectRandomQuestions(language);
    setQuestions(randomQuestions);
    setSelectedAnswers(new Array(randomQuestions.length).fill(-1));
    setAnswerRevealed(new Array(randomQuestions.length).fill(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOath]);

  const handleAnswerSelect = (answerIndex: number) => {
    // Don't allow changing answer after it's been revealed
    if (answerRevealed[currentQuestionIndex]) {
      return;
    }
    
    const newAnswers = [...selectedAnswers];
    newAnswers[currentQuestionIndex] = answerIndex;
    setSelectedAnswers(newAnswers);
    
    // Immediately reveal the answer
    const newRevealed = [...answerRevealed];
    newRevealed[currentQuestionIndex] = true;
    setAnswerRevealed(newRevealed);
  };

  const handleNext = () => {
    if (selectedAnswers[currentQuestionIndex] === -1) {
      toast.error("Please select an answer before proceeding");
      return;
    }

    // Make sure answer is revealed before proceeding
    if (!answerRevealed[currentQuestionIndex]) {
      return;
    }

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      // Last question - calculate results
      calculateResults();
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const calculateResults = () => {
    let correctCount = 0;
    let wrongCount = 0;

    questions.forEach((question, index) => {
      if (selectedAnswers[index] === question.correctAnswer) {
        correctCount++;
      } else {
        wrongCount++;
      }
    });

    // Need at least 3 correct answers to pass (2 wrong is allowed, 3 wrong fails)
    if (correctCount >= 3) {
      setQuizPassed(true);
    } else {
      setQuizPassed(false);
    }

    setShowResult(true);
  };

  const handleRetry = () => {
    // Prevent retry if already at max attempts (using ref for reliable check)
    if (attemptCountRef.current >= 2) {
      handleGoToHomepage();
      return;
    }
    
    // Increment attempt count and reset quiz with new random questions
    const newAttemptCount = attemptCountRef.current + 1;
    attemptCountRef.current = newAttemptCount;
    setAttemptCount(newAttemptCount);
    const randomQuestions = selectRandomQuestions(language);
    setQuestions(randomQuestions);
    setSelectedAnswers(new Array(randomQuestions.length).fill(-1));
    setAnswerRevealed(new Array(randomQuestions.length).fill(false));
    setCurrentQuestionIndex(0);
    setShowResult(false);
    setQuizPassed(false);
  };

  const handleGoToHomepage = () => {
    resetContext();
    navigate("/");
  };

  const handleProceedToCertificate = () => {
    navigate("/certificate");
  };

  if (questions.length === 0) {
    return (
      <div className="min-h-screen gradient-nature flex items-center justify-center">
        <div className="text-center text-primary text-xl">Loading quiz...</div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  if (showResult) {
    const correctCount = questions.filter(
      (q, i) => selectedAnswers[i] === q.correctAnswer
    ).length;
    const wrongCount = questions.length - correctCount;

    return (
      <div className="min-h-screen gradient-nature flex flex-col items-center justify-center p-6 animate-fade-in">
        <IdleTimerDisplay secondsLeft={secondsLeft} />
        <div className="max-w-2xl w-full space-y-8">
          <div className="bg-card rounded-3xl shadow-medium p-8 md:p-12 text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-primary mb-6">
              {quizPassed ? "Congratulations!" : "Quiz Failed"}
            </h1>

            <div className="space-y-4 mb-8">
              <p className="text-2xl text-muted-foreground">
                Your Score: {correctCount} / {questions.length}
              </p>
              <p className="text-xl">
                Correct Answers: {correctCount}
              </p>
              <p className="text-xl">
                Wrong Answers: {wrongCount}
              </p>
            </div>

            {quizPassed ? (
              <div className="space-y-4">
                <p className="text-xl text-green-600 font-semibold">
                  You have passed the quiz! You can now proceed to get your certificate.
                </p>
                <Button
                  onClick={handleProceedToCertificate}
                  className="btn-touch w-full bg-gradient-forest text-white animate-scale-in"
                >
                  Proceed to Certificate
                </Button>
              </div>
            ) : attemptCount >= 2 ? (
              <div className="space-y-4">
                <p className="text-xl text-red-600 font-semibold mb-4">
                  Sorry, better luck next time.
                </p>
                <p className="text-lg text-muted-foreground mb-6">
                  You have used both attempts. Please start over to take the oath again.
                </p>
                <Button
                  onClick={handleGoToHomepage}
                  className="btn-touch w-full bg-gradient-forest text-white animate-scale-in"
                >
                  Back to Homepage
                </Button>
              </div>
            ) : attemptCount === 1 ? (
              <div className="space-y-4">
                <p className="text-xl text-red-600 font-semibold">
                  You need to answer at least 3 out of 5 questions correctly to proceed.
                </p>
                <p className="text-lg text-muted-foreground">
                  You have one more attempt. Please try again to get your certificate.
                </p>
                <Button
                  onClick={handleRetry}
                  className="btn-touch w-full bg-gradient-forest text-white animate-scale-in"
                >
                  Retry Quiz
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-nature flex flex-col items-center justify-center p-6 animate-fade-in">
      <IdleTimerDisplay secondsLeft={secondsLeft} />
      <div className="max-w-4xl w-full space-y-8">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
            <span>{Math.round(progress)}% Complete</span>
          </div>
          <div className="w-full bg-muted rounded-full h-3">
            <div
              className="bg-gradient-forest h-3 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-card rounded-3xl shadow-medium p-8 md:p-12">
          <h2 className="text-2xl md:text-3xl font-bold text-primary mb-8">
            {currentQuestion.question}
          </h2>

          <div className="space-y-4">
            {currentQuestion.options.map((option, index) => {
              const isSelected = selectedAnswers[currentQuestionIndex] === index;
              const isCorrect = index === currentQuestion.correctAnswer;
              const isRevealed = answerRevealed[currentQuestionIndex];
              const isWrongSelected = isRevealed && isSelected && !isCorrect;
              const isCorrectAnswer = isRevealed && isCorrect;

              return (
                <button
                  key={index}
                  onClick={() => handleAnswerSelect(index)}
                  disabled={isRevealed}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 ${
                    isRevealed
                      ? isWrongSelected
                        ? "border-red-500 bg-red-50 text-red-700 font-semibold cursor-not-allowed"
                        : isCorrectAnswer
                        ? "border-green-500 bg-green-50 text-green-700 font-semibold cursor-not-allowed"
                        : "border-muted bg-muted/30 cursor-not-allowed opacity-60"
                      : isSelected
                      ? "border-primary bg-primary/10 text-primary font-semibold"
                      : "border-muted hover:border-primary/50 hover:bg-muted/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                          isRevealed
                            ? isWrongSelected
                              ? "border-red-500 bg-red-500"
                              : isCorrectAnswer
                              ? "border-green-500 bg-green-500"
                              : "border-muted"
                            : isSelected
                            ? "border-primary bg-primary"
                            : "border-muted"
                        }`}
                      >
                        {(isSelected || isCorrectAnswer) && (
                          <div className="w-3 h-3 rounded-full bg-white" />
                        )}
                      </div>
                      <span className="text-lg">{option}</span>
                    </div>
                    {isRevealed && (
                      <span
                        className={`text-sm font-semibold px-3 py-1 rounded-full ${
                          isWrongSelected
                            ? "bg-red-100 text-red-700"
                            : isCorrectAnswer
                            ? "bg-green-100 text-green-700"
                            : ""
                        }`}
                      >
                        {isWrongSelected ? "Wrong" : isCorrectAnswer ? "Correct" : ""}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex gap-4">
          {currentQuestionIndex > 0 && (
            <Button
              onClick={handlePrevious}
              variant="outline"
              className="btn-touch flex-1"
            >
              Previous
            </Button>
          )}
          {answerRevealed[currentQuestionIndex] && (
            <Button
              onClick={handleNext}
              className="btn-touch flex-1 bg-gradient-forest text-white"
            >
              {currentQuestionIndex === questions.length - 1 ? "Submit Quiz" : "Next"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Quiz;

