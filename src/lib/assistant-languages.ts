export const assistantLanguages = {
  "en-IN": { label: "English (India)", speech: "en-IN", style: "Indian English" },
  "ml-IN": { label: "മലയാളം", speech: "ml-IN", style: "standard Malayalam" },
  "ml-Malabar": { label: "മലയാളം · മലബാർ", speech: "ml-IN", style: "natural Malabar Malayalam, using everyday regional vocabulary" },
  "ml-Travancore": { label: "മലയാളം · തെക്കൻ കേരളം", speech: "ml-IN", style: "natural southern Kerala Malayalam, using everyday regional vocabulary" },
  "hi-IN": { label: "हिन्दी", speech: "hi-IN", style: "standard Hindi in Devanagari" },
  "hi-Hinglish": { label: "Hinglish", speech: "hi-IN", style: "natural Hindi–English code-switching, using the script the visitor uses" },
  "hi-Awadhi": { label: "अवधी", speech: "hi-IN", style: "natural Awadhi in Devanagari, using everyday regional vocabulary" },
  "ta-IN": { label: "தமிழ்", speech: "ta-IN", style: "standard Tamil" },
  "ta-Kongu": { label: "தமிழ் · கொங்கு", speech: "ta-IN", style: "natural Kongu Tamil, using everyday regional vocabulary" },
  "te-IN": { label: "తెలుగు", speech: "te-IN", style: "standard Telugu" },
  "te-Telangana": { label: "తెలుగు · తెలంగాణ", speech: "te-IN", style: "natural Telangana Telugu" },
  "kn-IN": { label: "ಕನ್ನಡ", speech: "kn-IN", style: "standard Kannada" },
  "kn-North": { label: "ಕನ್ನಡ · ಉತ್ತರ ಕರ್ನಾಟಕ", speech: "kn-IN", style: "natural North Karnataka Kannada" },
  "bn-IN": { label: "বাংলা", speech: "bn-IN", style: "Indian Bengali" },
  "mr-IN": { label: "मराठी", speech: "mr-IN", style: "standard Marathi" },
  "mr-Varhadi": { label: "मराठी · वऱ्हाडी", speech: "mr-IN", style: "natural Varhadi Marathi from Vidarbha" },
  "gu-IN": { label: "ગુજરાતી", speech: "gu-IN", style: "standard Gujarati" },
  "pa-IN": { label: "ਪੰਜਾਬੀ", speech: "pa-IN", style: "Indian Punjabi in Gurmukhi" },
  "pa-Majhi": { label: "ਪੰਜਾਬੀ · ਮਾਝੀ", speech: "pa-IN", style: "natural Majhi Punjabi from Indian Punjab in Gurmukhi" },
} as const;

export type AssistantLanguage = keyof typeof assistantLanguages;
export const defaultAssistantLanguage: AssistantLanguage = "en-IN";
export const assistantMessageLimit = 800;
export const assistantHistoryLimit = 6;
export const assistantSuggestions = ["Plan a trip to Munnar", "Find a vehicle for 12", "Plan a wedding"];

export const assistantWelcome = {
  "en-IN": "Welcome to Happiness Projects. How can I help with your trip, transport, or event?",
  "ml-IN": "യാത്ര ആസൂത്രണം ചെയ്യാനോ വാഹനം തിരഞ്ഞെടുക്കാനോ പരിപാടി ഒരുക്കാനോ സഹായിക്കാം. എന്താണ് വേണ്ടത്?",
  "hi-IN": "यात्रा की योजना बनाने, गाड़ी चुनने या कार्यक्रम की तैयारी में मदद कर सकता हूँ। कहाँ से शुरू करें?",
  "ta-IN": "பயணத்தைத் திட்டமிட, வாகனத்தைத் தேர்ந்தெடுக்க அல்லது நிகழ்ச்சி ஏற்பாடு செய்ய உதவுகிறேன். எதில் தொடங்கலாம்?",
  "te-IN": "ప్రయాణం, వాహనం లేదా కార్యక్రమం ప్లాన్ చేయడంలో సహాయం చేస్తాను. దేనితో మొదలుపెడదాం?",
  "kn-IN": "ಪ್ರಯಾಣ, ವಾಹನ ಅಥವಾ ಕಾರ್ಯಕ್ರಮವನ್ನು ಯೋಜಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. ಯಾವುದರಿಂದ ಪ್ರಾರಂಭಿಸೋಣ?",
  "bn-IN": "ভ্রমণের পরিকল্পনা, গাড়ি বাছাই বা অনুষ্ঠানের আয়োজনে সাহায্য করতে পারি। কী দিয়ে শুরু করবেন?",
  "mr-IN": "सहल, वाहन किंवा कार्यक्रमाचे नियोजन करण्यास मदत करू शकतो. कुठून सुरू करूया?",
  "gu-IN": "પ્રવાસનું આયોજન, વાહન પસંદગી અથવા કાર્યક્રમની તૈયારીમાં મદદ કરી શકું છું. ક્યાંથી શરૂ કરીએ?",
  "pa-IN": "ਯਾਤਰਾ ਦੀ ਯੋਜਨਾ, ਗੱਡੀ ਚੁਣਨ ਜਾਂ ਸਮਾਗਮ ਦੀ ਤਿਆਰੀ ਵਿੱਚ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ। ਕਿੱਥੋਂ ਸ਼ੁਰੂ ਕਰੀਏ?",
} as const;
