export type Language = "english" | "hindi" | "gujarati";

export interface UserFormData {
  name: string;
  email?: string;
}

export interface OathData {
  language: Language;
  oathText: string;
  userData: UserFormData;
  photo?: string;
  oathId?: string;
}

export const OATHS = {
  english: [
    "I'll plant trees in my community and support reforestation efforts.",
    "I'll reduce my paper usage by switching to digital documents and products.",
    "I'll choose wood products certified as sustainably sourced.",
    "I'll support conservation efforts that protect wildlife habitats and forests.",
    "I'll recycle paper and cardboard to reduce the demand for wood pulp.",
    "I'll donate to organizations working to protect and restore forests.",
    "I'll educate others about the importance of forests and the impact of deforestation.",
    "I'll choose products that are certified as sustainably sourced and produced.",
    "I'll support efforts to restore degraded forests and promote sustainable land use.",
    "I'll reduce my carbon footprint by using public transport, carpooling, or driving electric or hybrid vehicles."
  ],
  hindi: [
    "मैं अपने समुदाय में पेड़ लगाऊँगा/लगाऊँगी और पुनर्वनीकरण के प्रयासों का समर्थन करूँगा/करूँगी।",
    "मैं डिजिटल दस्तावेज़ों और उत्पादों का उपयोग करके कागज़ की खपत कम करूँगा/करूँगी।",
    "मैं प्रमाणित और सतत स्रोतों से प्राप्त लकड़ी के उत्पादों का चयन करूँगा/करूँगी।",
    "मैं वन्यजीवों के आवास और वनों की रक्षा करने वाले संरक्षण प्रयासों का समर्थन करूँगा/करूँगी।",
    "मैं लकड़ी के गूदे की माँग कम करने के लिए कागज़ और गत्ते का पुनर्चक्रण करूँगा/करूँगी।",
    "मैं वनों की रक्षा और पुनर्स्थापन के लिए कार्यरत संगठनों को दान करूँगा/करूँगी।",
    "मैं दूसरों को वनों के महत्व और वनों की कटाई के प्रभावों के बारे में जागरूक करूँगा/करूँगी।",
    "मैं प्रमाणित और सतत रूप से निर्मित उत्पादों का चयन करूँगा/करूँगी।",
    "मैं क्षतिग्रस्त वनों को पुनर्स्थापित करने और सतत भूमि उपयोग को बढ़ावा देने वाले प्रयासों का समर्थन करूँगा/करूँगी।",
    "मैं सार्वजनिक परिवहन का उपयोग करके, कारपूलिंग करके या इलेक्ट्रिक/हाइब्रिड वाहन चलाकर अपना कार्बन फुटप्रिंट कम करूँगा/करूँगी।"
  ],
  gujarati: [
    "હું મારા સમુદાયમાં વૃક્ષો વાવીશ અને પુનર્વનીકરણના પ્રયાસોને સમર્થન આપીશ।",
    "હું ડિજિટલ દસ્તાવેજો અને ઉત્પાદનોનો ઉપયોગ કરીને કાગળનો ઉપયોગ ઘટાડિશ।",
    "હું પ્રમાણિત અને ટકાઉ સ્ત્રોતોમાંથી મેળવેલા લાકડાના ઉત્પાદનો પસંદ કરીશ।",
    "હું વન્યજીવોના નિવાસસ્થાનો અને વનોનું રક્ષણ કરનારા સંરક્ષણ પ્રયાસોને સમર્થન આપીશ।",
    "હું લાકડાના પલ્પની માંગ ઘટાડવા માટે કાગળ અને કાર્ડબોર્ડનું પુનઃચક્રણ કરીશ।",
    "હું વનોનું સંરક્ષણ અને પુનઃસ્થાપન કરવા માટે કાર્યરત સંસ્થાઓને દાન આપીશ।",
    "હું વનોના મહત્વ અને વનવિનાશના પ્રભાવ વિશે અન્ય લોકોને જાગૃત કરીશ।",
    "હું પ્રમાણિત અને ટકાઉ રીતે ઉત્પન્ન થયેલા ઉત્પાદનો પસંદ કરીશ।",
    "હું બગડેલા વનોને પુનઃસ્થાપિત કરવા અને ટકાઉ જમીન ઉપયોગને પ્રોત્સાહન આપતા પ્રયાસોને સમર્થન આપીશ।",
    "હું જાહેર પરિવહનનો ઉપયોગ કરીને, કારપૂલિંગ કરીને અથવા ઇલેક્ટ્રિક અથવા હાઇબ્રિડ વાહનો ચલાવીને મારું કાર્બન ફૂટપ્રિન્ટ ઘટાડિશ।"
  ]
};

export const OATH_TITLES = {
  english: [
    "Plant Trees",
    "Reduce Paper Usage",
    "Choose Sustainable Wood",
    "Support Conservation",
    "Recycle Paper",
    "Donate to Forest Organizations",
    "Educate Others",
    "Choose Certified Products",
    "Restore Degraded Forests",
    "Reduce Carbon Footprint"
  ],
  hindi: [
    "पेड़ लगाएं",
    "कागज़ की खपत कम करें",
    "टिकाऊ लकड़ी चुनें",
    "संरक्षण का समर्थन करें",
    "कागज़ का पुनर्चक्रण करें",
    "वन संगठनों को दान करें",
    "दूसरों को शिक्षित करें",
    "प्रमाणित उत्पाद चुनें",
    "क्षतिग्रस्त वनों को पुनर्स्थापित करें",
    "कार्बन फुटप्रिंट कम करें"
  ],
  gujarati: [
    "વૃક્ષો વાવો",
    "કાગળનો ઉપયોગ ઘટાડો",
    "ટકાઉ લાકડું પસંદ કરો",
    "સંરક્ષણને સમર્થન આપો",
    "કાગળનું પુનઃચક્રણ કરો",
    "વન સંસ્થાઓને દાન આપો",
    "અન્ય લોકોને શિક્ષિત કરો",
    "પ્રમાણિત ઉત્પાદનો પસંદ કરો",
    "બગડેલા વનોને પુનઃસ્થાપિત કરો",
    "કાર્બન ફૂટપ્રિન્ટ ઘટાડો"
  ]
};

export const LANGUAGE_LABELS = {
  english: "English",
  hindi: "हिंदी",
  gujarati: "ગુજરાતી"
};
