
export const translations: Record<string, any> = {
  English: {
    appName: "AgriSmart",
    tagline: "Your friendly farm partner. Let's grow together!",
    startNow: "Start Now",
    skipSetup: "Skip setup",
    step: "Step",
    of: "of",
    next: "Next",
    back: "Back",
    continue: "Continue",
    finish: "Finish",
    tabs: {
      analysis: "Analysis",
      market: "Market",
      management: "Management"
    },
    weather: {
      alertTitle: "Critical Weather Alert",
      highSeverity: "Urgent Action Required",
      mediumSeverity: "Weather Warning",
      lowSeverity: "Weather Advisory",
      lastChecked: "Last checked",
      getAdvice: "Get Protection Advice",
      dismiss: "Dismiss",
      dontShowAgain: "Don't show again"
    },
    onboarding: {
      q1: "What is your farm's name?",
      q1Expl: "We'll use this name to personalize your dashboard and reports.",
      q1Placeholder: "e.g. Sunny Valley Farm",
      photoLabel: "Add a Photo",
      photoExpl: "Optional: Upload a picture of your farm to make it feel like home.",
      q2: "Tell us about yourself",
      q2Expl: "Help us understand your experience so we can provide the right level of advice.",
      q2Label: "Preferred Language",
      q3: "What crops do you grow?",
      q3Expl: "Knowing your crops helps us show you relevant market prices and advice.",
      q3Placeholder: "e.g. Corn, Soybeans",
      q3Hint: "List your main crops (e.g. Wheat, Apples, Rice)",
      q4: "Where is your farm?",
      q4Expl: "Your location lets us track local weather risks and nearby market trends.",
      q4Hint: "We need your location to show you local weather and crop prices.",
      locationButton: "Share My Location",
      locationLater: "I'll do this later"
    },
    sidebar: {
      newRequest: "New Help Request",
      settings: "Settings",
      feedback: "Feedback",
      recentChats: "Recent Chats",
      sortDate: "Sort by Date",
      sortAlpha: "Sort Alphabetically",
      ascending: "Ascending",
      descending: "Descending",
      close: "Close Menu"
    },
    header: {
      active: "AgriSmart Active",
      talk: "Talk to Assistant",
      listening: "Listening...",
      thinking: "AgriSmart is thinking..."
    },
    dashboard: {
      welcome: "Welcome Home!",
      helpPrompt: "What do you need help with today?",
      cards: {
        planting: { title: "Planting Guide", hint: "What to sow?" },
        check: { title: "Check Plants", hint: "Sick plant help?" },
        soil: { title: "Soil Check", hint: "Fertilizer tips?" },
        yield: { title: "Yield Forecast", hint: "Harvest prediction." },
        rotation: { title: "Rotation Plan", hint: "Next crop ideas." },
        prices: { title: "Crop Prices", hint: "Market rates." },
        map: { title: "Farm Map", hint: "Visualize fields." }
      }
    },
    modals: {
      yield: {
        title: "Yield Forecast",
        desc: "Select the crop you want to forecast. I'll use your soil data and local weather for accuracy.",
        placeholder: "e.g. Rice, Wheat, Tomatoes",
        button: "Calculate My Yield"
      },
      guide: {
        title: "Planting Advice",
        desc: "I will check the weather and your local soil to find the best crops for you to plant right now.",
        button: "Show Me Recommendations"
      },
      soil: {
        title: "Soil Check",
        desc: "Enter your soil test numbers if you have them:",
        button: "What does this mean?"
      },
      rotation: {
        title: "Rotation Plan",
        desc: "I'll design a 4-season plan to keep your soil healthy and pest-free.",
        button: "Create My Plan"
      },
      market: {
        title: "Market Dashboard",
        subtitle: "Live Price Pulse",
        local: "Local",
        global: "Global",
        profitability: "Profitability",
        potential: "Potential",
        sourceDate: "Data Source Date",
        history: "Last 7 Days Trend",
        aiStrategy: "Get AI Profit Strategy"
      },
      feedback: {
        title: "Send Feedback",
        msgLabel: "Your Message",
        msgPlaceholder: "Tell us what's on your mind or report a bug...",
        emailLabel: "Your Email (Optional)",
        button: "Submit Feedback",
        thanks: "Thank you for your feedback! We've received your message."
      }
    },
    chat: {
      placeholder: "Type your question here...",
      photoSelected: "Photo Selected",
      removePhoto: "Remove photo"
    }
  },
  Spanish: {
    appName: "AgriSmart",
    tagline: "Tu socio agrícola amigable. ¡Crezcamos juntos!",
    startNow: "Empezar ahora",
    skipSetup: "Omitir configuración",
    step: "Paso",
    of: "de",
    next: "Siguiente",
    back: "Atrás",
    continue: "Continuar",
    finish: "Finalizar",
    tabs: {
      analysis: "Análisis",
      market: "Mercado",
      management: "Gestión"
    },
    weather: {
      alertTitle: "Alerta Meteorológica Crítica",
      highSeverity: "Acción Urgente Requerida",
      mediumSeverity: "Advertencia de Clima",
      lowSeverity: "Aviso de Clima",
      lastChecked: "Última comprobación",
      getAdvice: "Obtener consejos de protección",
      dismiss: "Ignorar",
      dontShowAgain: "No volver a mostrar"
    },
    onboarding: {
      q1: "¿Cuál es el nombre de tu granja?",
      q1Expl: "Usaremos este nombre para personalizar tu tablero y reportes.",
      q1Placeholder: "ej. Granja Valle Soleado",
      photoLabel: "Añadir una foto",
      photoExpl: "Opcional: Sube una foto de tu granja para que se sienta como en casa.",
      q2: "Cuéntanos sobre ti",
      q2Expl: "Ayúdanos a entender tu experiencia para darte el nivel adecuado de consejos.",
      q2Label: "Idioma preferido",
      q3: "¿Qué cultivos siembras?",
      q3Expl: "Saber tus cultivos nos ayuda a mostrarte precios de mercado y consejos relevantes.",
      q3Placeholder: "ej. Maíz, Soja",
      q3Hint: "Enumera tus cultivos principales (ej. Trigo, Manzanas, Arroz)",
      q4: "¿Dónde está tu granja?",
      q4Expl: "Tu ubicación nos permite rastrear riesgos climáticos y tendencias de mercado cercanas.",
      q4Hint: "Necesitamos tu ubicación para mostrarte el clima y los precios locales.",
      locationButton: "Compartir mi ubicación",
      locationLater: "Lo haré más tarde"
    },
    sidebar: {
      newRequest: "Nueva solicitud de ayuda",
      settings: "Ajustes",
      feedback: "Comentarios",
      recentChats: "Chats recientes",
      sortDate: "Ordenar por fecha",
      sortAlpha: "Ordenar alfabéticamente",
      ascending: "Ascendente",
      descending: "Descendente",
      close: "Cerrar menú"
    },
    header: {
      active: "AgriSmart Activo",
      talk: "Hablar con el asistente",
      listening: "Escuchando...",
      thinking: "AgriSmart está pensando..."
    },
    dashboard: {
      welcome: "¡Bienvenido!",
      helpPrompt: "¿En qué necesitas ayuda hoy?",
      cards: {
        planting: { title: "Guía de siembra", hint: "¿Qué sembrar?" },
        check: { title: "Revisar plantas", hint: "¿Planta enferma?" },
        soil: { title: "Suelo", hint: "¿Consejos de abono?" },
        yield: { title: "Pronóstico", hint: "Predicción de cosecha." },
        rotation: { title: "Rotación", hint: "Ideas de cultivos." },
        prices: { title: "Precios", hint: "Tasas de mercado." },
        map: { title: "Mapa de Granja", hint: "Visualizar campos." }
      }
    },
    modals: {
      yield: {
        title: "Pronóstico de cosecha",
        desc: "Selecciona el cultivo. Usaré tus datos de suelo y el clima local para mayor precisión.",
        placeholder: "ej. Arroz, Trigo, Tomates",
        button: "Calcular mi cosecha"
      },
      guide: {
        title: "Consejo de siembra",
        desc: "Revisaré el clima y tu suelo local para encontrar los mejores cultivos para sembrar ahora.",
        button: "Mostrar recomendaciones"
      },
      soil: {
        title: "Revisión de suelo",
        desc: "Ingresa tus números de prueba de suelo si los tienes:",
        button: "¿Qué significa esto?"
      },
      rotation: {
        title: "Plan de rotación",
        desc: "Diseñaré un plan de 4 estaciones para mantener tu suelo sano.",
        button: "Crear mi plan"
      },
      market: {
        title: "Tablero de mercado",
        subtitle: "Pulso de precios en vivo",
        local: "Local",
        global: "Global",
        profitability: "Rentabilidad",
        potential: "Potencial",
        sourceDate: "Fecha de fuente",
        history: "Tendencia de últimos 7 días",
        aiStrategy: "Obtener estrategia de IA"
      },
      feedback: {
        title: "Enviar comentarios",
        msgLabel: "Tu mensaje",
        msgPlaceholder: "Cuéntanos qué piensas o reporta un error...",
        emailLabel: "Tu correo (Opcional)",
        button: "Enviar comentarios",
        thanks: "¡Gracias por tus comentarios! Hemos recibido tu mensaje."
      }
    },
    chat: {
      placeholder: "Escribe tu pregunta aquí...",
      photoSelected: "Foto seleccionada",
      removePhoto: "Eliminar foto"
    }
  },
  Hindi: {
    appName: "AgriSmart",
    tagline: "आपका मित्र किसान साथी। साथ मिलकर आगे बढ़ें!",
    startNow: "अभी शुरू करें",
    skipSetup: "सेटअप छोड़ें",
    step: "चरण",
    of: "का",
    next: "अगला",
    back: "पीछे",
    continue: "जारी रखें",
    finish: "समाप्त",
    tabs: {
      analysis: "विश्लेषण",
      market: "बाज़ार",
      management: "प्रबंधन"
    },
    weather: {
      alertTitle: "गंभीर मौसम चेतावनी",
      highSeverity: "तत्काल कार्रवाई की आवश्यकता",
      mediumSeverity: "मौसम चेतावनी",
      lowSeverity: "मौसम सलाह",
      lastChecked: "अंतिम बार जाँच की गई",
      getAdvice: "बचाव की सलाह लें",
      dismiss: "खारिज करें",
      dontShowAgain: "इसे दोबारा न दिखाएं"
    },
    onboarding: {
      q1: "आपके खेत का नाम क्या है?",
      q1Expl: "हम आपके डैशबोर्ड और रिपोर्ट को पसंद के अनुसार बनाने के लिए इस नाम का उपयोग करेंगे।",
      q1Placeholder: "जैसे: सनी वैली फार्म",
      photoLabel: "एक फोटो जोड़ें",
      photoExpl: "वैकल्पिक: अपने खेत की एक तस्वीर अपलोड करें ताकि यह अपना जैसा लगे।",
      q2: "अपने बारे में बताएं",
      q2Expl: "हमें अपना अनुभव समझने में मदद करें ताकि हम सही स्तर की सलाह दे सकें।",
      q2Label: "पसंदीदा भाषा",
      q3: "आप कौन सी फसलें उगाते हैं?",
      q3Expl: "आपकी फसलों को जानने से हमें आपको प्रासंगिक बाजार भाव और सलाह दिखाने में मदद मिलती है।",
      q3Placeholder: "जैसे: मक्का, सोयाबीन",
      q3Hint: "अपनी मुख्य फसलों के नाम लिखें (जैसे: गेहूं, सेब, चावल)",
      q4: "आपका खेत कहाँ है?",
      q4Expl: "आपकी लोकेशन से हमें स्थानीय मौसम के खतरों और आस-पास के बाजार भावों को ट्रैक करने में मदद मिलती है।",
      q4Hint: "स्थानीय मौसम और फसल के दाम दिखाने के लिए हमें आपकी लोकेशन चाहिए।",
      locationButton: "मेरी लोकेशन साझा करें",
      locationLater: "मैं यह बाद में करूँगा"
    },
    sidebar: {
      newRequest: "नई मदद का अनुरोध",
      settings: "सेटिंग्स",
      feedback: "फीडबैक",
      recentChats: "हालिया चैट",
      sortDate: "तारीख से क्रमबद्ध करें",
      sortAlpha: "वर्णानुक्रम में क्रमबद्ध करें",
      ascending: "आरोही",
      descending: "अवरोही",
      close: "मेनू बंद करें"
    },
    header: {
      active: "AgriSmart सक्रिय",
      talk: "असिस्टेंट से बात करें",
      listening: "सुन रहा हूँ...",
      thinking: "AgriSmart सोच रहा है..."
    },
    dashboard: {
      welcome: "स्वागत है!",
      helpPrompt: "आज आपको किस चीज़ में मदद चाहिए?",
      cards: {
        planting: { title: "बुवाई गाइड", hint: "अभी क्या बोएं?" },
        check: { title: "पौधों की जाँच", hint: "बीमार पौधे की मदद?" },
        soil: { title: "मिट्टी की जाँच", hint: "खाद के सुझाव?" },
        yield: { title: "पैदावार का अनुमान", hint: "फसल की भविष्यवाणी।" },
        rotation: { title: "फसल चक्र", hint: "अगली फसल के विचार।" },
        prices: { title: "फसल के दाम", hint: "बाजार भाव।" },
        map: { title: "खेत का नक्शा", hint: "खेतों को देखें।" }
      }
    },
    modals: {
      yield: {
        title: "पैदावार का अनुमान",
        desc: "उस फसल का चयन करें जिसका आप अनुमान लगाना चाहते हैं। मैं सटीकता के लिए आपकी मिट्टी और स्थानीय मौसम का उपयोग करूँगा।",
        placeholder: "जैसे: चावल, गेहूं, टमाटर",
        button: "मेरी पैदावार की गणना करें"
      },
      guide: {
        title: "बुवाई की सलाह",
        desc: "मैं आपके लिए अभी बोने के लिए सबसे अच्छी फसलें खोजने के लिए मौसम और मिट्टी की जाँच करूँगा।",
        button: "मुझे सुझाव दिखाएं"
      },
      soil: {
        title: "मिट्टी की जाँच",
        desc: "यदि आपके पास मिट्टी परीक्षण नंबर हैं तो उन्हें दर्ज करें:",
        button: "इसका क्या मतलब है?"
      },
      rotation: {
        title: "फसल चक्र योजना",
        desc: "मैं आपकी मिट्टी को स्वस्थ रखने के लिए 4-सीजन की योजना बनाऊंगा।",
        button: "मेरी योजना बनाएं"
      },
      market: {
        title: "बाजार डैशबोर्ड",
        subtitle: "लाइव प्राइस पल्स",
        local: "स्थानीय",
        global: "वैश्विक",
        profitability: "मुनाफा",
        potential: "संभावना",
        sourceDate: "डेटा स्रोत तिथि",
        history: "पिछले 7 दिनों का रुझान",
        aiStrategy: "AI मुनाफा रणनीति प्राप्त करें"
      },
      feedback: {
        title: "फीडबैक भेजें",
        msgLabel: "आपका संदेश",
        msgPlaceholder: "हमें बताएं कि आप क्या सोचते हैं या बग रिपोर्ट करें...",
        emailLabel: "आपका ईमेल (वैकल्पिक)",
        button: "फीडबैक सबमिट करें",
        thanks: "फीडबैक के लिए धन्यवाद! हमें आपका संदेश मिल गया है।"
      }
    },
    chat: {
      placeholder: "अपना प्रश्न यहाँ लिखें...",
      photoSelected: "फोटो चुनी गई",
      removePhoto: "फोटो हटाएं"
    }
  }
};
