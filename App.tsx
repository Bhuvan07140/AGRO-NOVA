
import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, FarmerLocation, AppState, SoilProfile, Session, UserProfile, WeatherAlert, WeatherData, MarketPrice, FieldZone } from './types';
import { getFarmingAdvice, checkWeatherRisks, getWeatherData, getMarketTrends, getCropRotationPlan, getYieldPrediction, getSpatialFieldAnalysis, getPlantingGuide, generateSessionTitle } from './services/geminiService';
import { startVoiceSession } from './services/voiceService';
import GroundingSources from './components/GroundingSources';
import { translations } from './translations';

const STORAGE_KEY = 'agri_smart_sessions_v5';
const PROFILE_KEY = 'agri_smart_profile_v5';

const LANGUAGES = [
  { code: 'English', label: 'English' },
  { code: 'Hindi', label: 'हिन्दी (Hindi)' },
  { code: 'Bengali', label: 'বাংলা (Bengali)' },
  { code: 'Telugu', label: 'తెలుగు (Telugu)' },
  { code: 'Marathi', label: 'ਮਰਾਠੀ (Marathi)' },
  { code: 'Tamil', label: 'தமிழ் (Tamil)' },
  { code: 'Gujarati', label: 'ગુજરાਤੀ (Gujarati)' },
  { code: 'Kannada', label: 'ਕನ್ನಡ (Kannada)' },
  { code: 'Malayalam', label: 'മലയാളം (Malayalam)' },
  { code: 'Punjabi', label: 'ਪੰਜਾਬी (Punjabi)' },
  { code: 'Spanish', label: 'Español' },
];

const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Expert', 'Commercial'];

type TabType = 'analysis' | 'market' | 'management';

// Lightweight Sparkline component using SVG
const Sparkline: React.FC<{ data: number[], trend: 'up' | 'down' | 'stable' }> = ({ data, trend }) => {
  if (!data || data.length < 2) return null;
  const width = 160;
  const height = 60;
  const padding = 6;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  
  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((val - min) / range) * (height - padding * 2) - padding;
    return { x, y };
  });

  const polylinePoints = points.map(p => `${p.x},${p.y}`).join(' ');
  const areaPoints = `${polylinePoints} ${width},${height} 0,${height}`;

  const color = trend === 'up' ? '#10b981' : trend === 'down' ? '#ef4444' : '#94a3b8';
  const lastPoint = points[points.length - 1];

  return (
    <div className="flex flex-col items-end">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
        <defs>
          <linearGradient id={`grad-${trend}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style={{ stopColor: color, stopOpacity: 0.3 }} />
            <stop offset="100%" style={{ stopColor: color, stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <polygon
          points={areaPoints}
          fill={`url(#grad-${trend})`}
          className="transition-all duration-1000"
        />
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePoints}
          className="transition-all duration-1000"
        />
        <circle
          cx={lastPoint.x}
          cy={lastPoint.y}
          r="4"
          fill={color}
          className="animate-pulse shadow-lg"
        />
      </svg>
    </div>
  );
};

const SoilReport: React.FC<{ data: SoilProfile }> = ({ data }) => {
  const getPhColor = (ph: number) => {
    if (ph < 6) return 'text-red-500';
    if (ph > 7.5) return 'text-purple-500';
    return 'text-emerald-500';
  };
  
  const getPhLabel = (ph: number) => {
    if (ph < 6) return 'Acidic';
    if (ph > 7.5) return 'Alkaline';
    return 'Neutral (Good)';
  };

  const getNutrientColor = (val: number) => {
    if (val < 30) return 'text-red-500';
    if (val < 70) return 'text-amber-500';
    return 'text-emerald-500';
  };

  const getNutrientLabel = (val: number) => {
    if (val < 30) return 'Low';
    if (val < 70) return 'Medium';
    return 'Optimal';
  };

  return (
    <div className="bg-white rounded-3xl p-6 border-2 border-slate-100 shadow-sm space-y-6 my-4">
      <div className="flex items-center justify-between border-b pb-4">
        <h4 className="font-black text-slate-900 flex items-center gap-2">
          <i className="fa-solid fa-flask-vial text-emerald-600"></i>
          Soil Health Report
        </h4>
        <span className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">Verified</span>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-2">
          <div className="flex justify-between items-end">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">pH Level</span>
            <span className={`text-xl font-black ${getPhColor(data.ph)}`}>{data.ph}</span>
          </div>
          <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
            <div className="h-full bg-red-400" style={{ width: '40%' }}></div>
            <div className="h-full bg-emerald-400" style={{ width: '20%' }}></div>
            <div className="h-full bg-purple-400" style={{ width: '40%' }}></div>
          </div>
          <p className={`text-[10px] font-black uppercase tracking-widest ${getPhColor(data.ph)}`}>{getPhLabel(data.ph)}</p>
        </div>

        {[
          { label: 'Nitrogen (N)', val: data.n, key: 'n' },
          { label: 'Phosphorus (P)', val: data.p, key: 'p' },
          { label: 'Potassium (K)', val: data.k, key: 'k' }
        ].map((nut) => (
          <div key={nut.key} className="space-y-2">
            <div className="flex justify-between items-end">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{nut.label}</span>
              <span className={`text-xl font-black ${getNutrientColor(nut.val)}`}>{nut.val}</span>
            </div>
            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-1000 ${
                  nut.val < 30 ? 'bg-red-500' : nut.val < 70 ? 'bg-amber-500' : 'bg-emerald-500'
                }`} 
                style={{ width: `${nut.val}%` }}
              ></div>
            </div>
            <p className={`text-[10px] font-black uppercase tracking-widest ${getNutrientColor(nut.val)}`}>{getNutrientLabel(nut.val)}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>({
    farmName: '',
    farmPhoto: '',
    preferredUnits: 'Metric',
    primaryCrops: '',
    experienceLevel: 'Intermediate',
    preferredLanguage: 'English',
    rotationHistory: [],
    fieldZones: []
  });
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<FarmerLocation | undefined>();
  const [appState, setAppState] = useState<AppState>(AppState.INITIAL);
  const [selectedImage, setSelectedImage] = useState<{ data: string; mimeType: string } | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('analysis');
  const [sortBy, setSortBy] = useState<'date' | 'alpha'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // Localization helper
  const t = (path: string): string => {
    const keys = path.split('.');
    let result = translations[profile.preferredLanguage] || translations['English'];
    for (const key of keys) {
      if (result && result[key]) {
        result = result[key];
      } else {
        // Fallback to English if key missing in chosen language
        let fallback = translations['English'];
        for (const fkey of keys) {
          fallback = fallback?.[fkey];
        }
        return typeof fallback === 'string' ? fallback : path;
      }
    }
    return typeof result === 'string' ? result : path;
  };

  // Voice State
  const [voiceSession, setVoiceSession] = useState<any>(null);
  const [userTranscription, setUserTranscription] = useState('');
  const [modelTranscription, setModelTranscription] = useState('');

  // Modals
  const [isSoilLabOpen, setIsSoilLabOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMarketOpen, setIsMarketOpen] = useState(false);
  const [isRotationOpen, setIsRotationOpen] = useState(false);
  const [isYieldOpen, setIsYieldOpen] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  
  const [weatherAlert, setWeatherAlert] = useState<WeatherAlert | null>(null);
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [marketTrends, setMarketTrends] = useState<MarketPrice[]>([]);
  const [marketLoading, setMarketLoading] = useState(false);
  const [marketScope, setMarketScope] = useState<'localized' | 'global'>('localized');
  const [rotationLoading, setRotationLoading] = useState(false);
  const [yieldLoading, setYieldLoading] = useState(false);
  const [guideLoading, setGuideLoading] = useState(false);
  const [spatialLoading, setSpatialLoading] = useState(false);
  const [targetYieldCrop, setTargetYieldCrop] = useState('');
  const [mapViewMode, setMapViewMode] = useState<'ph' | 'n' | 'p' | 'k'>('ph');
  const [hoveredZone, setHoveredZone] = useState<FieldZone | null>(null);
  const [soilInput, setSoilInput] = useState<SoilProfile>({
    ph: 6.5,
    n: 50,
    p: 50,
    k: 50
  });

  // Feedback State
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackEmail, setFeedbackEmail] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load history and profile from localStorage
  useEffect(() => {
    const storedSessions = localStorage.getItem(STORAGE_KEY);
    if (storedSessions) {
      try {
        const parsed = JSON.parse(storedSessions);
        setSessions(parsed);
      } catch (e) { console.error("History parse failed", e); }
    }

    const storedProfile = localStorage.getItem(PROFILE_KEY);
    if (storedProfile) {
      try { 
        const parsedProfile = JSON.parse(storedProfile);
        setProfile({ ...parsedProfile, fieldZones: parsedProfile.fieldZones || [] });
        if (parsedProfile.farmName) {
           setAppState(AppState.CHATTING);
           if (sessions.length > 0) setActiveSessionId(sessions[0].id);
        }
      } catch (e) { console.error("Profile parse failed", e); }
    }
  }, []);

  // Sync to localStorage
  useEffect(() => {
    if (sessions.length > 0) localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    else localStorage.removeItem(STORAGE_KEY);
  }, [sessions]);

  useEffect(() => {
    if (profile.farmName) {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    }
  }, [profile]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [activeSessionId, sessions, loading]);

  // Periodic weather check (every 30 mins)
  useEffect(() => {
    if (!location) return;
    const interval = setInterval(() => {
      handleWeatherCheck(location);
    }, 1000 * 60 * 30);
    return () => clearInterval(interval);
  }, [location]);

  const activeSession = sessions.find(s => s.id === activeSessionId);
  const messages = activeSession?.messages || [];

  const handleCreateNewSession = (initialMsg?: Message) => {
    const defaultTitle = initialMsg?.soilData ? "Soil Check" : 
                         initialMsg?.imageData ? "Sick Plant Check" : 
                         "New Conversation";
    
    const newSession: Session = {
      id: Date.now().toString(),
      title: defaultTitle,
      messages: initialMsg ? [initialMsg] : [],
      updatedAt: Date.now()
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setAppState(AppState.CHATTING);
    setIsSidebarOpen(false);
    return newSession.id;
  };

  const startVoiceMode = async () => {
    setAppState(AppState.VOICE_ACTIVE);
    setUserTranscription('');
    setModelTranscription('');
    try {
      const session = await startVoiceSession({
        profile,
        location,
        soil: soilInput,
        onTranscription: (text, role) => {
          if (role === 'user') setUserTranscription(prev => prev + ' ' + text);
          else setModelTranscription(prev => prev + ' ' + text);
        },
        onClose: () => setAppState(AppState.CHATTING),
        onError: (err) => {
          console.error(err);
          setAppState(AppState.CHATTING);
        }
      });
      setVoiceSession(session);
    } catch (err) {
      alert("Voice session failed: " + err);
      setAppState(AppState.CHATTING);
    }
  };

  const stopVoiceMode = () => {
    if (voiceSession) {
      voiceSession.close();
      setVoiceSession(null);
    }
    setAppState(AppState.CHATTING);
  };

  const handleWeatherCheck = useCallback(async (loc: FarmerLocation) => {
    const alert = await checkWeatherRisks(loc, profile);
    if (alert) setWeatherAlert(alert);
    
    const data = await getWeatherData(loc, profile);
    if (data) setWeatherData(data);
  }, [profile]);

  const handleMarketCheck = useCallback(async (loc: FarmerLocation, scope: 'localized' | 'global' = marketScope) => {
    setMarketLoading(true);
    const trends = await getMarketTrends(loc, profile, scope);
    setMarketTrends(trends);
    setMarketLoading(false);
  }, [profile, marketScope]);

  const toggleMarketScope = (scope: 'localized' | 'global') => {
    setMarketScope(scope);
    if (location) {
      handleMarketCheck(location, scope);
    }
  };

  const handleSpatialAnalysisRequest = async () => {
    if (!location) return alert("Please enable location first.");
    if (profile.fieldZones.length < 2) return alert("Please mark at least 2 spots on your map first.");
    
    setSpatialLoading(true);
    try {
      const { text, sources } = await getSpatialFieldAnalysis(location, profile);
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'model',
        text,
        timestamp: new Date().toISOString(),
        groundingSources: sources
      };
      
      const userMessage: Message = {
        id: (Date.now() - 100).toString(),
        role: 'user',
        text: `Check fertilizer needs for ${profile.fieldZones.length} field spots.`,
        timestamp: new Date().toISOString(),
      };

      const targetId = handleCreateNewSession(userMessage);
      setSessions(prev => prev.map(s => s.id === targetId ? {...s, messages: [...s.messages, assistantMessage], updatedAt: Date.now()} : s));
      setIsMapOpen(false);
    } catch (e) {
      alert("Spatial check failed.");
    } finally {
      setSpatialLoading(false);
    }
  };

  const handleGuideRequest = async () => {
    if (!location) {
      alert("Enable location to see what grows best in your area.");
      return;
    }
    setGuideLoading(true);
    try {
      const { text, sources } = await getPlantingGuide(location, profile, soilInput);
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'model',
        text,
        timestamp: new Date().toISOString(),
        groundingSources: sources
      };
      
      const userMessage: Message = {
        id: (Date.now() - 100).toString(),
        role: 'user',
        text: "Tell me what I should plant today.",
        timestamp: new Date().toISOString(),
      };

      const targetId = handleCreateNewSession(userMessage);
      setSessions(prev => prev.map(s => s.id === targetId ? {...s, messages: [...s.messages, assistantMessage], updatedAt: Date.now()} : s));
      setIsGuideOpen(false);
    } catch (error) {
      alert("Failed to get planting advice.");
    } finally {
      setGuideLoading(false);
    }
  };

  const handleYieldRequest = async () => {
    if (!location) {
      alert("Enable location for yield forecasts.");
      return;
    }
    setYieldLoading(true);
    try {
      const { text, sources } = await getYieldPrediction(location, profile, soilInput, targetYieldCrop);
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'model',
        text,
        timestamp: new Date().toISOString(),
        groundingSources: sources
      };
      
      const userMessage: Message = {
        id: (Date.now() - 100).toString(),
        role: 'user',
        text: `How much ${targetYieldCrop || "crop"} will I harvest?`,
        timestamp: new Date().toISOString(),
      };

      const targetId = handleCreateNewSession(userMessage);
      setSessions(prev => prev.map(s => s.id === targetId ? {...s, messages: [...s.messages, assistantMessage], updatedAt: Date.now()} : s));
      setIsYieldOpen(false);
    } catch (error) {
      alert("Forecast failed.");
    } finally {
      setYieldLoading(false);
    }
  };

  const handleRotationRequest = async () => {
    if (!location) {
      alert("Enable location for localized crop rotation plans.");
      return;
    }
    setRotationLoading(true);
    try {
      const { text, sources } = await getCropRotationPlan(location, profile, soilInput);
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'model',
        text,
        timestamp: new Date().toISOString(),
        groundingSources: sources
      };
      
      const userMessage: Message = {
        id: (Date.now() - 100).toString(),
        role: 'user',
        text: "Make a crop rotation plan for me.",
        timestamp: new Date().toISOString(),
      };

      const targetId = handleCreateNewSession(userMessage);
      setSessions(prev => prev.map(s => s.id === targetId ? {...s, messages: [...s.messages, assistantMessage], updatedAt: Date.now()} : s));
      setIsRotationOpen(false);
    } catch (error) {
      alert("Rotation plan failed.");
    } finally {
      setRotationLoading(false);
    }
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackMessage.trim()) return;
    
    setFeedbackLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setFeedbackLoading(false);
    setFeedbackMessage('');
    setFeedbackEmail('');
    setIsFeedbackOpen(false);
    alert(t('modals.feedback.thanks'));
  };

  const handleLocationRequest = useCallback(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = { latitude: position.coords.latitude, longitude: position.coords.longitude };
          setLocation(loc);
          handleWeatherCheck(loc);
          handleMarketCheck(loc);
          if (appState === AppState.ONBOARDING) {
             setAppState(AppState.CHATTING);
             sendInitialQuery(loc);
          }
        },
        () => {
          setAppState(AppState.CHATTING);
          if (sessions.length === 0) handleCreateNewSession();
        }
      );
    } else {
      setAppState(AppState.CHATTING);
      if (sessions.length === 0) handleCreateNewSession();
    }
  }, [sessions.length, handleWeatherCheck, handleMarketCheck, profile, appState]);

  const sendInitialQuery = async (loc: FarmerLocation) => {
    setLoading(true);
    try {
      const prompt = `Hi! I'm farming at ${loc.latitude}, ${loc.longitude}. My crops are ${profile.primaryCrops}. What's the best advice for me this week? Respond in ${profile.preferredLanguage}.`;
      const { text, sources } = await getFarmingAdvice(prompt, loc, [], undefined, undefined, profile);
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'model',
        text,
        timestamp: new Date().toISOString(),
        groundingSources: sources
      };
      const sid = handleCreateNewSession(assistantMessage);
      const title = await generateSessionTitle(text.slice(0, 100));
      setSessions(prev => prev.map(s => s.id === sid ? {...s, title} : s));
    } catch (err) {
      if (sessions.length === 0) handleCreateNewSession();
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent, isSoilAnalysis: boolean = false) => {
    if (e) e.preventDefault();
    if ((!input.trim() && !selectedImage && !isSoilAnalysis) || loading) return;

    let currentInput = input;
    if (isSoilAnalysis) {
      currentInput = `Analyze my soil test: pH ${soilInput.ph}, N ${soilInput.n}, P ${soilInput.p}, K ${soilInput.k}. Tell me what to do in ${profile.preferredLanguage}.`;
    }

    const currentImage = selectedImage;
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: isSoilAnalysis ? "Soil Test Check" : (currentInput || "Plant Health Check"),
      timestamp: new Date().toISOString(),
      imageData: currentImage || undefined,
      soilData: isSoilAnalysis ? soilInput : undefined
    };

    let targetId = activeSessionId;
    let isFirstMessage = false;
    if (!targetId) {
      targetId = handleCreateNewSession(userMessage);
      isFirstMessage = true;
    } else {
      setSessions(prev => prev.map(s => {
        if (s.id === targetId) {
          isFirstMessage = s.messages.length === 0;
          return {...s, messages: [...s.messages, userMessage], updatedAt: Date.now()};
        }
        return s;
      }));
    }

    setInput('');
    setSelectedImage(null);
    setIsSoilLabOpen(false);
    setLoading(true);

    try {
      const { text, sources } = await getFarmingAdvice(currentInput, location, messages, currentImage || undefined, isSoilAnalysis ? soilInput : undefined, profile);
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'model',
        text,
        timestamp: new Date().toISOString(),
        groundingSources: sources
      };
      setSessions(prev => prev.map(s => s.id === targetId ? {...s, messages: [...s.messages, assistantMessage], updatedAt: Date.now()} : s));
      
      if (isFirstMessage && !isSoilAnalysis && !currentImage) {
        const generatedTitle = await generateSessionTitle(currentInput || text.slice(0, 50));
        setSessions(prev => prev.map(s => s.id === targetId ? {...s, title: generatedTitle} : s));
      }
    } catch (error: any) {
      const errMsg: Message = {
        id: Date.now().toString(),
        role: 'model',
        text: `Oops! I had a little trouble. Please try again.`,
        timestamp: new Date().toISOString()
      };
      setSessions(prev => prev.map(s => s.id === targetId ? {...s, messages: [...s.messages, errMsg], updatedAt: Date.now()} : s));
    } finally {
      setLoading(false);
    }
  };

  const deleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = sessions.filter(s => s.id !== id);
    setSessions(filtered);
    if (activeSessionId === id) setActiveSessionId(filtered[0]?.id || null);
  };

  const renderMessage = (msg: Message) => {
    const isUser = msg.role === 'user';
    return (
      <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4 animate-in fade-in slide-in-from-bottom-1`}>
        <div className={`max-w-[90%] sm:max-w-[80%] p-4 rounded-3xl shadow-md ${isUser ? 'bg-emerald-600 text-white rounded-br-none' : 'bg-white border border-slate-200 rounded-bl-none'}`}>
          {msg.imageData && (
            <div className="mb-3 rounded-2xl overflow-hidden shadow-inner">
              <img src={`data:${msg.imageData.mimeType};base64,${msg.imageData.data}`} alt="Upload" className="max-h-64 w-full object-cover" />
            </div>
          )}
          <div className="prose prose-sm prose-emerald max-w-none">
            <ReactMarkdown>{msg.text}</ReactMarkdown>
          </div>
          {msg.soilData && <SoilReport data={msg.soilData} />}
          {msg.groundingSources && <GroundingSources sources={msg.groundingSources} />}
          <div className="text-[10px] mt-2 opacity-50 text-right">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        </div>
      </div>
    );
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfile(prev => ({ ...prev, farmPhoto: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeFarmPhoto = () => {
    setProfile(prev => ({ ...prev, farmPhoto: '' }));
  };

  // ---------------- UI FLOWS ----------------
  
  if (appState === AppState.INITIAL) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-8">
        <div className="text-center space-y-12 animate-in fade-in zoom-in duration-700">
          <div className="w-40 h-40 bg-emerald-600 rounded-[3rem] flex items-center justify-center mx-auto shadow-[0_20px_50px_rgba(5,150,105,0.3)] rotate-6 border-8 border-white">
             <i className="fa-solid fa-seedling text-white text-7xl"></i>
          </div>
          <div className="space-y-4">
            <h1 className="text-6xl font-black text-slate-900 tracking-tight">{t('appName')}</h1>
            <p className="text-2xl text-slate-500 font-bold max-w-sm mx-auto leading-relaxed">{t('tagline')}</p>
          </div>
          <div className="space-y-6 pt-4">
            <button 
              onClick={() => setAppState(AppState.ONBOARDING)} 
              className="w-full max-w-sm bg-emerald-600 border-4 border-emerald-600 hover:bg-emerald-700 text-white text-2xl font-black py-8 rounded-[2.5rem] shadow-[0_20px_40px_rgba(5,150,105,0.2)] transition-all active:scale-95"
            >
              {t('startNow')}
            </button>
            <button 
              onClick={() => { setAppState(AppState.CHATTING); handleCreateNewSession(); }} 
              className="block w-full max-w-sm text-emerald-700 font-black hover:text-emerald-800 transition-all mx-auto text-xl underline underline-offset-8 decoration-emerald-100"
            >
              {t('skipSetup')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (appState === AppState.ONBOARDING) {
    const progress = (onboardingStep / 4) * 100;
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="bg-white rounded-[3.5rem] w-full max-w-lg shadow-2xl overflow-hidden border-8 border-white animate-in slide-in-from-bottom-10">
          <div className="bg-emerald-600 p-10 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12">
              <i className="fa-solid fa-seedling text-9xl"></i>
            </div>
            <div className="flex justify-between items-center mb-8 relative z-10">
              <span className="text-[10px] font-black uppercase tracking-widest bg-white/20 px-4 py-2 rounded-full border border-white/20">{t('step')} {onboardingStep} {t('of')} 4</span>
              <div className="text-[10px] font-black uppercase tracking-widest opacity-80">{Math.round(progress)}% {t('finish')}</div>
            </div>
            <div className="w-full h-2 bg-white/20 rounded-full mb-8 relative overflow-hidden">
              <div 
                className="h-full bg-white transition-all duration-700 ease-out shadow-[0_0_15px_rgba(255,255,255,0.5)]" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <h2 className="text-4xl font-black leading-tight relative z-10">
              {onboardingStep === 1 && t('onboarding.q1')}
              {onboardingStep === 2 && t('onboarding.q2')}
              {onboardingStep === 3 && t('onboarding.q3')}
              {onboardingStep === 4 && t('onboarding.q4')}
            </h2>
            <p className="mt-4 text-white/80 font-bold relative z-10 animate-in fade-in duration-500 delay-200">
              {onboardingStep === 1 && t('onboarding.q1Expl')}
              {onboardingStep === 2 && t('onboarding.q2Expl')}
              {onboardingStep === 3 && t('onboarding.q3Expl')}
              {onboardingStep === 4 && t('onboarding.q4Expl')}
            </p>
          </div>
          
          <div className="p-10">
            {onboardingStep === 1 && (
              <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="space-y-6">
                  {/* Farm Photo Upload */}
                  <div className="flex flex-col items-center gap-4 p-6 bg-slate-50 rounded-[2.5rem] border-4 border-dashed border-slate-200 hover:border-emerald-500 transition-all group relative">
                    {profile.farmPhoto ? (
                      <div className="relative w-32 h-32">
                        <img src={profile.farmPhoto} alt="Farm" className="w-32 h-32 rounded-3xl object-cover shadow-xl" />
                        <button 
                          onClick={removeFarmPhoto}
                          className="absolute -top-2 -right-2 bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center shadow-lg hover:bg-red-600 transition-all"
                        >
                          <i className="fa-solid fa-xmark"></i>
                        </button>
                      </div>
                    ) : (
                      <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="cursor-pointer flex flex-col items-center gap-2"
                      >
                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                          <i className="fa-solid fa-camera text-slate-400 group-hover:text-emerald-500 text-2xl"></i>
                        </div>
                        <span className="text-xs font-black uppercase tracking-widest text-slate-400 group-hover:text-emerald-600 transition-colors">{t('onboarding.photoLabel')}</span>
                      </div>
                    )}
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handlePhotoUpload} 
                      accept="image/*" 
                      className="hidden" 
                    />
                    <p className="text-[10px] text-slate-400 text-center px-4 font-medium">{t('onboarding.photoExpl')}</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Farm Name</label>
                    <input 
                      autoFocus
                      type="text" 
                      value={profile.farmName} 
                      onChange={e => setProfile({...profile, farmName: e.target.value})} 
                      placeholder={t('onboarding.q1Placeholder')} 
                      className="w-full bg-slate-50 border-4 border-slate-100 p-8 rounded-[2.5rem] outline-none focus:border-emerald-500 focus:bg-white transition-all font-black text-2xl shadow-inner mb-2"
                    />
                  </div>
                </div>
                <button 
                  disabled={!profile.farmName.trim()} 
                  onClick={() => setOnboardingStep(2)} 
                  className="w-full bg-slate-900 border-4 border-slate-900 hover:bg-slate-800 text-white text-xl font-black py-8 rounded-[2.5rem] shadow-2xl transition-all active:scale-95 flex items-center justify-center gap-4 disabled:opacity-20 disabled:grayscale"
                >
                  {t('next')} <i className="fa-solid fa-arrow-right"></i>
                </button>
              </div>
            )}

            {onboardingStep === 2 && (
              <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Experience Level</label>
                  <div className="grid grid-cols-2 gap-4">
                    {EXPERIENCE_LEVELS.map(level => (
                      <button 
                        key={level} 
                        onClick={() => setProfile({...profile, experienceLevel: level})}
                        className={`py-8 rounded-[2rem] font-black text-lg border-4 transition-all active:scale-95 ${profile.experienceLevel === level ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-lg' : 'bg-white border-slate-100 text-slate-400 hover:border-slate-200'}`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{t('onboarding.q2Label')}</label>
                  <select 
                    value={profile.preferredLanguage} 
                    onChange={e => setProfile({...profile, preferredLanguage: e.target.value})}
                    className="w-full bg-slate-50 p-8 rounded-[2.5rem] font-black text-xl outline-none border-4 border-slate-100 focus:border-emerald-500 focus:bg-white shadow-inner appearance-none transition-all"
                  >
                    {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
                  </select>
                </div>
                <div className="flex gap-4">
                   <button onClick={() => setOnboardingStep(1)} className="w-1/3 text-slate-400 font-black py-8 rounded-[2.5rem] border-4 border-slate-100 hover:bg-slate-50 transition-all">{t('back')}</button>
                   <button onClick={() => setOnboardingStep(3)} className="flex-1 bg-slate-900 border-4 border-slate-900 hover:bg-slate-800 text-white text-xl font-black py-8 rounded-[2.5rem] shadow-2xl transition-all active:scale-95">{t('continue')}</button>
                </div>
              </div>
            )}

            {onboardingStep === 3 && (
              <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="space-y-4">
                  <p className="text-slate-500 font-bold leading-relaxed">{t('onboarding.q3Hint')}</p>
                  <input 
                    autoFocus
                    type="text" 
                    value={profile.primaryCrops} 
                    onChange={e => setProfile({...profile, primaryCrops: e.target.value})} 
                    placeholder={t('onboarding.q3Placeholder')} 
                    className="w-full bg-slate-50 border-4 border-slate-100 p-8 rounded-[2.5rem] outline-none focus:border-emerald-500 focus:bg-white transition-all font-black text-2xl shadow-inner"
                  />
                </div>
                <div className="flex gap-4">
                   <button onClick={() => setOnboardingStep(2)} className="w-1/3 text-slate-400 font-black py-8 rounded-[2.5rem] border-4 border-slate-100 hover:bg-slate-50 transition-all">{t('back')}</button>
                   <button 
                     disabled={!profile.primaryCrops.trim()} 
                     onClick={() => setOnboardingStep(4)} 
                     className="flex-1 bg-slate-900 border-4 border-slate-900 hover:bg-slate-800 text-white text-xl font-black py-8 rounded-[2.5rem] shadow-2xl transition-all active:scale-95 disabled:opacity-20 disabled:grayscale"
                   >
                     {t('next')} <i className="fa-solid fa-arrow-right"></i>
                   </button>
                </div>
              </div>
            )}

            {onboardingStep === 4 && (
              <div className="space-y-8 text-center animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="w-32 h-32 bg-emerald-100 text-emerald-600 rounded-[2.5rem] flex items-center justify-center mx-auto animate-bounce shadow-inner border-4 border-emerald-50">
                  <i className="fa-solid fa-map-pin text-5xl"></i>
                </div>
                <div className="space-y-4">
                  <p className="text-slate-600 text-xl font-bold leading-relaxed">{t('onboarding.q4Hint')}</p>
                </div>
                <div className="space-y-4 pt-4">
                  <button onClick={handleLocationRequest} className="w-full bg-emerald-600 border-4 border-emerald-600 hover:bg-emerald-700 text-white text-xl font-black py-8 rounded-[2.5rem] shadow-2xl transition-all flex items-center justify-center gap-4 active:scale-95">
                    <i className="fa-solid fa-location-crosshairs"></i> {t('onboarding.locationButton')}
                  </button>
                  <button onClick={() => { setAppState(AppState.CHATTING); handleCreateNewSession(); }} className="block w-full text-slate-400 font-black py-4 hover:text-slate-600 transition-all text-lg underline underline-offset-8 decoration-slate-200">{t('onboarding.locationLater')}</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden font-sans">
      
      {/* Voice Assistant Overlay - Large and Friendly */}
      {appState === AppState.VOICE_ACTIVE && (
        <div className="fixed inset-0 z-[100] bg-emerald-950 flex flex-col items-center justify-between p-12 animate-in fade-in zoom-in-95 duration-500">
          <div className="w-full flex justify-end">
            <button onClick={stopVoiceMode} className="w-16 h-16 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all flex items-center justify-center border-4 border-white/10">
              <i className="fa-solid fa-xmark text-2xl"></i>
            </button>
          </div>
          
          <div className="flex flex-col items-center justify-center text-center space-y-12 mb-20">
            <div className="relative">
              <div className="w-64 h-64 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_120px_rgba(16,185,129,0.6)] flex items-center justify-center border-8 border-emerald-400/30">
                <div className="w-56 h-56 bg-emerald-400 rounded-full animate-ping opacity-30 absolute"></div>
                <i className="fa-solid fa-microphone text-white text-7xl"></i>
              </div>
            </div>

            <div className="space-y-6 max-w-lg">
              {userTranscription ? (
                 <div className="animate-in slide-in-from-bottom-2 bg-white/5 p-6 rounded-[2rem] backdrop-blur-sm border border-white/10">
                    <p className="text-white text-2xl font-bold italic opacity-80">"{userTranscription}"</p>
                 </div>
              ) : (
                <p className="text-emerald-300 text-2xl font-black uppercase tracking-[0.2em] animate-pulse">{t('header.listening')}</p>
              )}
              {modelTranscription && (
                <div className="animate-in fade-in scale-95">
                   <p className="text-white text-3xl font-black leading-tight bg-emerald-600/30 p-8 rounded-[3rem] border border-white/10">{modelTranscription}</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-4 items-center">
            <div className="h-4 w-4 bg-emerald-400 rounded-full animate-bounce"></div>
            <div className="h-4 w-4 bg-emerald-400 rounded-full animate-bounce [animation-delay:200ms]"></div>
            <div className="h-4 w-4 bg-emerald-400 rounded-full animate-bounce [animation-delay:400ms]"></div>
          </div>
        </div>
      )}

      {/* Sidebar - Hidden on mobile by default */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-80 bg-slate-900 transform transition-transform lg:relative lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="p-8 border-b border-slate-800 space-y-6">
            <div className="flex items-center gap-4">
              {profile.farmPhoto ? (
                <img src={profile.farmPhoto} alt="Farm" className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500/30" />
              ) : (
                <div className="w-16 h-16 bg-emerald-900/50 text-emerald-500 rounded-2xl flex items-center justify-center border-2 border-emerald-500/20">
                  <i className="fa-solid fa-seedling text-2xl"></i>
                </div>
              )}
              <div className="overflow-hidden">
                <h3 className="font-black text-white truncate text-lg">{profile.farmName || 'My Farm'}</h3>
                <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest truncate">{profile.primaryCrops}</p>
              </div>
            </div>
            
            <button onClick={() => handleCreateNewSession()} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-5 rounded-3xl flex items-center justify-center gap-3 shadow-xl shadow-emerald-950/20 transition-all active:scale-95"><i className="fa-solid fa-plus text-lg"></i> {t('sidebar.newRequest')}</button>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setIsProfileOpen(true)} className="bg-slate-800 p-4 rounded-2xl flex flex-col items-center gap-2 border border-slate-700 hover:bg-slate-700 transition-all">
                <i className="fa-solid fa-user-gear text-emerald-400"></i>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t('sidebar.settings')}</span>
              </button>
              <button onClick={() => setIsFeedbackOpen(true)} className="bg-slate-800 p-4 rounded-2xl flex flex-col items-center gap-2 border border-slate-700 hover:bg-slate-700 transition-all">
                <i className="fa-solid fa-message text-blue-400"></i>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t('sidebar.feedback')}</span>
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            <div className="flex items-center justify-between px-4 py-2">
              <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em]">{t('sidebar.recentChats')}</h3>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => setSortBy(prev => prev === 'date' ? 'alpha' : 'date')}
                  title={sortBy === 'date' ? t('sidebar.sortAlpha') : t('sidebar.sortDate')}
                  className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 transition-colors"
                >
                  <i className={`fa-solid ${sortBy === 'date' ? 'fa-calendar-days' : 'fa-font'} text-[10px]`}></i>
                </button>
                <button 
                  onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                  title={sortOrder === 'asc' ? t('sidebar.descending') : t('sidebar.ascending')}
                  className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 transition-colors"
                >
                  <i className={`fa-solid ${sortOrder === 'asc' ? 'fa-arrow-up-short-wide' : 'fa-arrow-down-wide-short'} text-[10px]`}></i>
                </button>
              </div>
            </div>
            {[...sessions].sort((a, b) => {
              if (sortBy === 'date') {
                return sortOrder === 'asc' ? a.updatedAt - b.updatedAt : b.updatedAt - a.updatedAt;
              } else {
                const titleA = a.title.toLowerCase();
                const titleB = b.title.toLowerCase();
                return sortOrder === 'asc' ? titleA.localeCompare(titleB) : titleB.localeCompare(titleA);
              }
            }).map(s => (
              <div key={s.id} onClick={() => { setActiveSessionId(s.id); setIsSidebarOpen(false); }} className={`group flex items-center justify-between p-4 rounded-2xl cursor-pointer transition-all ${activeSessionId === s.id ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-800/50' : 'hover:bg-slate-800 text-slate-400'}`}>
                <div className="flex items-center gap-4 overflow-hidden">
                   <i className={`fa-solid ${s.title.includes('Soil') ? 'fa-vial' : s.title.includes('Plant') ? 'fa-leaf' : 'fa-comment-dots'} text-sm opacity-50`}></i>
                   <span className="text-sm truncate font-bold">{s.title}</span>
                </div>
                <button onClick={(e) => deleteSession(s.id, e)} className="opacity-0 group-hover:opacity-100 p-2 hover:text-red-400 transition-opacity"><i className="fa-solid fa-trash-can text-xs"></i></button>
              </div>
            ))}
          </div>
          <div className="p-8 lg:hidden">
            <button onClick={() => setIsSidebarOpen(false)} className="w-full bg-slate-800 p-4 rounded-2xl text-slate-400 font-black uppercase tracking-widest border border-slate-700">{t('sidebar.close')}</button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* Simple Header */}
        <header className="bg-white border-b border-slate-200 py-4 px-6 sm:px-12 flex items-center justify-between shadow-sm z-30">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden w-12 h-12 flex items-center justify-center bg-slate-100 rounded-xl text-slate-600"><i className="fa-solid fa-bars text-xl"></i></button>
            <div className="flex items-center gap-4">
              {profile.farmPhoto && (
                <img src={profile.farmPhoto} alt="Farm" className="w-10 h-10 sm:w-12 sm:h-12 rounded-[1rem] object-cover border-2 border-slate-100 shadow-sm" />
              )}
              <div>
                <h1 className="text-xl font-black text-slate-900 leading-none">{profile.farmName || 'My Farm'}</h1>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                  <p className="text-[9px] text-emerald-700 font-black uppercase tracking-[0.2em]">{t('header.active')}</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <select 
              value={profile.preferredLanguage} 
              onChange={e => setProfile({...profile, preferredLanguage: e.target.value})}
              className="hidden sm:block bg-slate-100 px-4 py-2 rounded-xl text-xs font-bold outline-none border-2 border-transparent focus:border-emerald-500"
            >
              {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
            <button onClick={startVoiceMode} className="bg-emerald-600 text-white px-6 py-3 rounded-full text-xs font-black hover:bg-emerald-700 transition-all flex items-center gap-2 shadow-lg shadow-emerald-200">
              <i className="fa-solid fa-microphone"></i> {t('header.talk')}
            </button>
          </div>
        </header>

        {/* --- STICKY WEATHER ALERT --- */}
        {weatherAlert && !dismissedAlerts.includes(weatherAlert.condition) && (
          <div className={`z-40 px-6 sm:px-12 py-4 animate-in slide-in-from-top-10 duration-500 ${weatherAlert.severity === 'high' ? 'bg-red-600' : 'bg-amber-500'} text-white shadow-xl`}>
             <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center gap-6">
                <div className="relative">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-white/20 border-2 border-white/30 ${weatherAlert.severity === 'high' ? 'animate-pulse' : ''}`}>
                    <i className={`fa-solid ${weatherAlert.severity === 'high' ? 'fa-triangle-exclamation' : 'fa-cloud-sun-bolt'} text-xl`}></i>
                  </div>
                  {weatherAlert.severity === 'high' && <div className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full animate-ping opacity-75"></div>}
                </div>
                <div className="flex-1 text-center sm:text-left">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-70 mb-0.5">
                    {weatherAlert.severity === 'high' ? t('weather.highSeverity') : t('weather.mediumSeverity')}
                  </p>
                  <p className="font-black text-lg leading-tight">{weatherAlert.condition}: <span className="font-medium opacity-90">{weatherAlert.recommendation}</span></p>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => { setInput(`How can I protect my ${profile.primaryCrops} from ${weatherAlert.condition}?`); handleSendMessage(); }} 
                    className="bg-white text-slate-900 px-4 py-2 rounded-xl text-xs font-black hover:bg-slate-100 transition-all font-sans"
                  >
                    {t('weather.getAdvice')}
                  </button>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => setDismissedAlerts([...dismissedAlerts, weatherAlert.condition])}
                      className="px-3 py-2 bg-black/20 hover:bg-black/30 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                      {t('weather.dontShowAgain')}
                    </button>
                    <button onClick={() => setWeatherAlert(null)} className="p-2 hover:bg-white/20 rounded-lg transition-all">
                      <i className="fa-solid fa-xmark"></i>
                    </button>
                  </div>
                </div>
             </div>
          </div>
        )}

        {/* Dashboard / Chat View */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-12 scroll-smooth" ref={scrollRef}>
          <div className="max-w-4xl mx-auto">
            
            {/* Dashboard "Home" View for new sessions */}
            {messages.length === 0 && !loading && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
                <div className="bg-white p-8 rounded-[3rem] border-4 border-white shadow-xl space-y-8">
                  <div className="flex justify-between items-center gap-6">
                    <div>
                      <h2 className="text-3xl font-black text-slate-900 mb-1">{t('dashboard.welcome')}</h2>
                      <p className="text-slate-500 font-bold">{t('dashboard.helpPrompt')}</p>
                    </div>
                    <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
                      <i className="fa-solid fa-sun text-3xl"></i>
                    </div>
                  </div>

                  {/* WEATHER WIDGET */}
                  {weatherData && (
                    <div className="animate-in fade-in slide-in-from-top-4 duration-500">
                      <div className="bg-slate-50 rounded-[2rem] p-6 border-2 border-slate-100 flex flex-col md:flex-row gap-6 items-center">
                        <div className="flex items-center gap-4 border-r-0 md:border-r-2 border-slate-200 pr-0 md:pr-6">
                          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-amber-500 shadow-sm">
                            <i className={`fa-solid ${
                              weatherData.condition.toLowerCase().includes('sun') ? 'fa-sun' :
                              weatherData.condition.toLowerCase().includes('cloud') ? 'fa-cloud' :
                              weatherData.condition.toLowerCase().includes('rain') ? 'fa-cloud-showers-heavy' :
                              weatherData.condition.toLowerCase().includes('storm') ? 'fa-cloud-bolt' :
                              'fa-cloud-sun'
                            } text-3xl`}></i>
                          </div>
                          <div>
                            <div className="text-3xl font-black text-slate-900">{weatherData.temperature}</div>
                            <div className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">{weatherData.condition}</div>
                          </div>
                        </div>
                        
                        <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-4 w-full">
                          <div className="space-y-0.5">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Humidity</p>
                            <p className="font-bold text-slate-700 text-sm">{weatherData.humidity}</p>
                          </div>
                          <div className="space-y-0.5">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Wind</p>
                            <p className="font-bold text-slate-700 text-sm">{weatherData.windSpeed}</p>
                          </div>
                          {weatherData.forecast.slice(0, 2).map((day, i) => (
                            <div key={i} className="space-y-0.5">
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{day.day}</p>
                              <div className="flex items-center gap-2">
                                <i className={`fa-solid ${
                                  day.condition.toLowerCase().includes('sun') ? 'fa-sun' :
                                  day.condition.toLowerCase().includes('cloud') ? 'fa-cloud' :
                                  day.condition.toLowerCase().includes('rain') ? 'fa-cloud-showers-heavy' :
                                  'fa-cloud-sun'
                                } text-[10px] text-slate-400`}></i>
                                <p className="font-bold text-slate-700 text-sm">{day.temp}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SIMPLIFIED Action Grid - No Tabs */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    <button onClick={() => setIsGuideOpen(true)} className="group bg-emerald-50 hover:bg-emerald-600 p-6 rounded-3xl text-center transition-all hover:shadow-lg border-2 border-transparent hover:border-emerald-400">
                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 text-emerald-600 group-hover:scale-110 transition-transform"><i className="fa-solid fa-calendar-check text-xl"></i></div>
                      <h3 className="text-sm font-black text-emerald-900 group-hover:text-white leading-tight">{t('dashboard.cards.planting.title')}</h3>
                    </button>
                    <button onClick={() => fileInputRef.current?.click()} className="group bg-blue-50 hover:bg-blue-600 p-6 rounded-3xl text-center transition-all hover:shadow-lg border-2 border-transparent hover:border-blue-400">
                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 text-blue-600 group-hover:scale-110 transition-transform"><i className="fa-solid fa-camera text-xl"></i></div>
                      <h3 className="text-sm font-black text-blue-900 group-hover:text-white leading-tight">{t('dashboard.cards.check.title')}</h3>
                    </button>
                    <button onClick={() => setIsSoilLabOpen(true)} className="group bg-amber-50 hover:bg-amber-600 p-6 rounded-3xl text-center transition-all hover:shadow-lg border-2 border-transparent hover:border-amber-400">
                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 text-amber-600 group-hover:scale-110 transition-transform"><i className="fa-solid fa-flask-vial text-xl"></i></div>
                      <h3 className="text-sm font-black text-amber-900 group-hover:text-white leading-tight">{t('dashboard.cards.soil.title')}</h3>
                    </button>
                    <button onClick={() => setIsYieldOpen(true)} className="group bg-rose-50 hover:bg-rose-600 p-6 rounded-3xl text-center transition-all hover:shadow-lg border-2 border-transparent hover:border-rose-400">
                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 text-rose-600 group-hover:scale-110 transition-transform"><i className="fa-solid fa-chart-area text-xl"></i></div>
                      <h3 className="text-sm font-black text-rose-900 group-hover:text-white leading-tight">{t('dashboard.cards.yield.title')}</h3>
                    </button>
                    <button onClick={() => setIsMarketOpen(true)} className="group bg-purple-50 hover:bg-purple-600 p-6 rounded-3xl text-center transition-all hover:shadow-lg border-2 border-transparent hover:border-purple-400">
                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 text-purple-600 group-hover:scale-110 transition-transform"><i className="fa-solid fa-chart-line text-xl"></i></div>
                      <h3 className="text-sm font-black text-purple-900 group-hover:text-white leading-tight">{t('dashboard.cards.prices.title')}</h3>
                    </button>
                    <button onClick={() => setIsRotationOpen(true)} className="group bg-indigo-50 hover:bg-indigo-600 p-6 rounded-3xl text-center transition-all hover:shadow-lg border-2 border-transparent hover:border-indigo-400">
                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 text-indigo-600 group-hover:scale-110 transition-transform"><i className="fa-solid fa-arrows-rotate text-xl"></i></div>
                      <h3 className="text-sm font-black text-indigo-900 group-hover:text-white leading-tight">{t('dashboard.cards.rotation.title')}</h3>
                    </button>
                    <button onClick={() => setIsMapOpen(true)} className="group bg-slate-50 hover:bg-slate-600 p-6 rounded-3xl text-center transition-all hover:shadow-lg border-2 border-transparent hover:border-slate-400">
                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 text-slate-600 group-hover:scale-110 transition-transform"><i className="fa-solid fa-map-location-dot text-xl"></i></div>
                      <h3 className="text-sm font-black text-slate-900 group-hover:text-white leading-tight">{t('dashboard.cards.map.title')}</h3>
                    </button>
                  </div>
                </div>
              </div>
            )}
            
            {/* Chat Messages */}
            <div className="space-y-4 pb-20">
              {messages.map(renderMessage)}
            </div>

            {loading && (
              <div className="flex items-center gap-4 bg-white/50 p-6 rounded-[2rem] border-4 border-white animate-pulse">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600"><i className="fa-solid fa-spinner fa-spin"></i></div>
                <p className="text-lg font-black text-emerald-800">{t('header.thinking')}</p>
              </div>
            )}
          </div>
        </main>

        {/* Input Bar - WhatsApp Style */}
        <footer className="p-4 sm:p-8 bg-white border-t border-slate-200 z-30">
          <div className="max-w-4xl mx-auto flex items-center gap-4">
            <button onClick={() => fileInputRef.current?.click()} className="w-16 h-16 bg-slate-100 hover:bg-emerald-100 text-slate-500 hover:text-emerald-600 rounded-full transition-all flex items-center justify-center text-2xl shadow-inner border-4 border-white"><i className="fa-solid fa-camera"></i></button>
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onload = () => setSelectedImage({ data: (reader.result as string).split(',')[1], mimeType: file.type });
                reader.readAsDataURL(file);
              }
            }} />
            
            <form onSubmit={handleSendMessage} className="flex-1 flex gap-3">
              <input 
                type="text" 
                value={input} 
                onChange={e => setInput(e.target.value)} 
                placeholder={t('chat.placeholder')} 
                className="flex-1 h-16 bg-slate-100 rounded-[2rem] px-8 outline-none focus:ring-8 focus:ring-emerald-500/10 focus:bg-white transition-all text-lg font-bold border-4 border-transparent focus:border-emerald-500" 
              />
              <button type="submit" disabled={(!input.trim() && !selectedImage) || loading} className={`w-16 h-16 rounded-full transition-all flex items-center justify-center text-2xl ${input.trim()||selectedImage?'bg-emerald-600 text-white shadow-xl active:scale-90':'bg-slate-200 text-slate-400'}`}>
                <i className="fa-solid fa-paper-plane"></i>
              </button>
            </form>
          </div>
          {selectedImage && (
            <div className="max-w-4xl mx-auto mt-4 flex items-center gap-4 bg-emerald-50 p-4 rounded-[2rem] border-4 border-white w-fit shadow-lg animate-in slide-in-from-bottom-5">
              <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-md"><img src={`data:${selectedImage.mimeType};base64,${selectedImage.data}`} className="w-full h-full object-cover" /></div>
              <div className="pr-6">
                <p className="text-xs font-black text-emerald-800 uppercase tracking-widest">{t('chat.photoSelected')}</p>
                <button onClick={()=>setSelectedImage(null)} className="text-sm text-red-600 font-black hover:underline mt-1">{t('chat.removePhoto')}</button>
              </div>
            </div>
          )}
        </footer>

        {/* --- SIMPLE MODALS --- */}
        
        {/* Market Dashboard Modal with Enhanced Charts */}
        {isMarketOpen && (
          <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4 sm:p-6">
            <div className="bg-white w-full max-w-3xl rounded-[3.5rem] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-10 border-8 border-white">
              <div className="bg-emerald-900 p-8 sm:p-10 text-white flex justify-between items-center">
                <div className="flex items-center gap-6">
                  <div className="bg-emerald-500 w-16 h-16 rounded-3xl flex items-center justify-center transform rotate-6 shadow-lg border-4 border-white/20"><i className="fa-solid fa-chart-line text-3xl"></i></div>
                  <div>
                    <h3 className="font-black text-3xl tracking-tight">{t('modals.market.title')}</h3>
                    <p className="text-emerald-400 font-bold uppercase tracking-[0.2em] text-[10px] mt-1">{t('modals.market.subtitle')}</p>
                  </div>
                </div>
                <button onClick={() => setIsMarketOpen(false)} className="w-12 h-12 flex items-center justify-center hover:bg-white/10 rounded-full"><i className="fa-solid fa-xmark text-2xl"></i></button>
              </div>
              <div className="p-8 sm:p-10 max-h-[70vh] overflow-y-auto no-scrollbar">
                <div className="flex bg-slate-100 p-2 rounded-[2rem] mb-10 w-full max-w-md mx-auto shadow-inner border-2 border-slate-50">
                  <button onClick={() => toggleMarketScope('localized')} className={`flex-1 py-4 px-6 rounded-[1.5rem] text-xs font-black uppercase tracking-[0.1em] transition-all flex items-center justify-center gap-3 ${marketScope === 'localized' ? 'bg-white text-emerald-800 shadow-lg' : 'text-slate-500 hover:text-slate-800'}`}><i className="fa-solid fa-location-dot"></i> {t('modals.market.local')}</button>
                  <button onClick={() => toggleMarketScope('global')} className={`flex-1 py-4 px-6 rounded-[1.5rem] text-xs font-black uppercase tracking-[0.1em] transition-all flex items-center justify-center gap-3 ${marketScope === 'global' ? 'bg-white text-emerald-800 shadow-lg' : 'text-slate-500 hover:text-slate-800'}`}><i className="fa-solid fa-globe"></i> {t('modals.market.global')}</button>
                </div>
                
                {marketLoading ? (
                  <div className="py-20 text-center text-emerald-500 animate-pulse">
                    <i className="fa-solid fa-spinner fa-spin text-6xl mb-8"></i>
                    <p className="font-black text-xl uppercase tracking-widest">Scanning Markets...</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 mb-10">
                    {marketTrends.map((m, idx) => (
                      <div key={idx} className="bg-white p-8 rounded-[2.5rem] border-4 border-slate-50 shadow-sm hover:shadow-xl transition-all group hover:-translate-y-1">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                          <div className="space-y-2">
                            <h4 className="font-black text-slate-900 text-2xl">{m.cropName}</h4>
                            <div className="flex flex-wrap items-center gap-4">
                              <span className="text-3xl font-black text-emerald-600">{m.price}</span>
                              <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${m.trend === 'up' ? 'bg-emerald-100 text-emerald-700' : m.trend === 'down' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'}`}>
                                <i className={`fa-solid ${m.trend === 'up' ? 'fa-arrow-up' : m.trend === 'down' ? 'fa-arrow-down' : 'fa-minus'}`}></i>
                                {m.trend}
                              </div>
                              {m.sourceDate && (
                                <div className="flex items-center gap-1.5 text-slate-400 bg-slate-50 px-3 py-1 rounded-full border border-slate-100 whitespace-nowrap">
                                  <i className="fa-regular fa-calendar text-[10px]"></i>
                                  <span className="text-[9px] font-black uppercase tracking-wider">{t('modals.market.sourceDate')}: {m.sourceDate}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex-1 flex flex-col items-center sm:items-end gap-2 pr-4 sm:pr-8">
                            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{t('modals.market.history')}</div>
                            {m.priceHistory && <Sparkline data={m.priceHistory} trend={m.trend} />}
                          </div>

                          <div className="text-right flex flex-col items-end gap-2">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('modals.market.profitability')}</span>
                            <div className="flex gap-1">
                                {[1,2,3].map(i => (
                                    <div key={i} className={`h-2 w-8 rounded-full ${i <= (m.profitability === 'high' ? 3 : m.profitability === 'medium' ? 2 : 1) ? 'bg-emerald-500' : 'bg-slate-200'}`}></div>
                                ))}
                            </div>
                            <span className="text-[10px] font-black text-emerald-700 uppercase">{m.profitability} {t('modals.market.potential')}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <button onClick={()=>{ setInput(`Analyze current prices and suggest the best crops for high profit.`); setIsMarketOpen(false); }} className="w-full bg-slate-900 text-white text-xl font-black py-6 rounded-[2rem] shadow-2xl transition-all active:scale-95 flex items-center justify-center gap-4">
                  <i className="fa-solid fa-wand-magic-sparkles"></i> {t('modals.market.aiStrategy')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Feedback Modal */}
        {isFeedbackOpen && (
          <div className="absolute inset-0 z-[60] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-white w-full max-w-lg rounded-[3.5rem] overflow-hidden shadow-2xl animate-in zoom-in-95 border-8 border-white">
              <div className="bg-blue-600 p-10 text-white flex justify-between items-center">
                <div className="flex items-center gap-6">
                  <div className="bg-white/20 w-16 h-16 rounded-3xl flex items-center justify-center backdrop-blur-md border-4 border-white/20"><i className="fa-solid fa-message text-3xl"></i></div>
                  <h3 className="font-black text-3xl">{t('modals.feedback.title')}</h3>
                </div>
                <button onClick={() => setIsFeedbackOpen(false)} className="w-12 h-12 flex items-center justify-center hover:bg-white/10 rounded-full"><i className="fa-solid fa-xmark text-2xl"></i></button>
              </div>
              <form onSubmit={handleSendFeedback} className="p-10 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">{t('modals.feedback.msgLabel')}</label>
                  <textarea 
                    required
                    rows={4}
                    value={feedbackMessage}
                    onChange={e => setFeedbackMessage(e.target.value)}
                    placeholder={t('modals.feedback.msgPlaceholder')}
                    className="w-full bg-slate-50 border-4 border-slate-100 p-6 rounded-[2rem] outline-none focus:border-blue-500 focus:bg-white transition-all font-bold text-lg resize-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">{t('modals.feedback.emailLabel')}</label>
                  <input 
                    type="email"
                    value={feedbackEmail}
                    onChange={e => setFeedbackEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full bg-slate-50 border-4 border-slate-100 p-6 rounded-[2rem] outline-none focus:border-blue-500 focus:bg-white transition-all font-bold text-lg"
                  />
                </div>
                <button 
                  type="submit"
                  disabled={feedbackLoading || !feedbackMessage.trim()}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xl font-black py-6 rounded-[2rem] shadow-2xl transition-all flex items-center justify-center gap-4 disabled:opacity-30"
                >
                  {feedbackLoading ? <i className="fa-solid fa-spinner fa-spin"></i> : <i className="fa-solid fa-paper-plane"></i>} 
                  {t('modals.feedback.button')}
                </button>
              </form>
            </div>
          </div>
        )}
        
        {/* Yield Predictor Modal */}
        {isYieldOpen && (
          <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-white w-full max-w-lg rounded-[3.5rem] overflow-hidden shadow-2xl animate-in zoom-in-95 border-8 border-white">
              <div className="bg-rose-600 p-10 text-white flex justify-between items-center">
                <div className="flex items-center gap-6">
                  <div className="bg-white/20 w-16 h-16 rounded-3xl flex items-center justify-center backdrop-blur-md border-4 border-white/20"><i className="fa-solid fa-chart-area text-3xl"></i></div>
                  <h3 className="font-black text-3xl">{t('modals.yield.title')}</h3>
                </div>
                <button onClick={() => setIsYieldOpen(false)} className="w-12 h-12 flex items-center justify-center hover:bg-white/10 rounded-full"><i className="fa-solid fa-xmark text-2xl"></i></button>
              </div>
              <div className="p-10 space-y-8">
                <p className="text-xl text-slate-600 font-bold leading-relaxed">{t('modals.yield.desc')}</p>
                <input 
                  type="text" 
                  value={targetYieldCrop} 
                  onChange={e => setTargetYieldCrop(e.target.value)} 
                  placeholder={t('modals.yield.placeholder')} 
                  className="w-full bg-slate-50 border-4 border-slate-100 p-6 rounded-[2rem] outline-none focus:border-rose-500 font-black text-xl" 
                />
                <button onClick={handleYieldRequest} disabled={yieldLoading} className="w-full bg-rose-600 hover:bg-rose-700 text-white text-xl font-black py-6 rounded-[2rem] shadow-2xl transition-all flex items-center justify-center gap-4">
                  {yieldLoading ? <i className="fa-solid fa-spinner fa-spin"></i> : <i className="fa-solid fa-microchip"></i>} 
                  {t('modals.yield.button')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Planting Guide Modal */}
        {isGuideOpen && (
          <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-white w-full max-w-lg rounded-[3.5rem] overflow-hidden shadow-2xl animate-in zoom-in-95 border-8 border-white">
              <div className="bg-emerald-600 p-10 text-white flex justify-between items-center">
                <div className="flex items-center gap-6">
                  <div className="bg-white/20 w-16 h-16 rounded-3xl flex items-center justify-center backdrop-blur-md border-4 border-white/20"><i className="fa-solid fa-calendar-day text-3xl"></i></div>
                  <h3 className="font-black text-3xl">{t('modals.guide.title')}</h3>
                </div>
                <button onClick={() => setIsGuideOpen(false)} className="w-12 h-12 flex items-center justify-center hover:bg-white/10 rounded-full"><i className="fa-solid fa-xmark text-2xl"></i></button>
              </div>
              <div className="p-10 space-y-8">
                <p className="text-xl text-slate-600 font-bold leading-relaxed">{t('modals.guide.desc')}</p>
                <button onClick={handleGuideRequest} disabled={guideLoading} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xl font-black py-6 rounded-[2rem] shadow-2xl transition-all flex items-center justify-center gap-4">
                  {guideLoading ? <i className="fa-solid fa-spinner fa-spin"></i> : <i className="fa-solid fa-wand-magic-sparkles"></i>} 
                  {t('modals.guide.button')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Soil Lab Modal - Visual Scales */}
        {isSoilLabOpen && (
          <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-white w-full max-w-lg rounded-[3.5rem] overflow-hidden shadow-2xl animate-in zoom-in-95 border-8 border-white">
              <div className="bg-amber-500 p-10 text-white flex justify-between items-center">
                <div className="flex items-center gap-6">
                  <div className="bg-white/20 w-16 h-16 rounded-3xl flex items-center justify-center backdrop-blur-md border-4 border-white/20"><i className="fa-solid fa-flask-vial text-3xl"></i></div>
                  <h3 className="font-black text-3xl">{t('modals.soil.title')}</h3>
                </div>
                <button onClick={()=>setIsSoilLabOpen(false)}><i className="fa-solid fa-xmark text-2xl"></i></button>
              </div>
              <div className="p-10 space-y-8">
                <p className="text-slate-500 font-bold mb-4">{t('modals.soil.desc')}</p>
                {[{k:'ph',l:'Soil pH Level', s:0.1, max:14, c:'emerald'},{k:'n',l:'Nitrogen (N)', s:1, max:100, c:'blue'},{k:'p',l:'Phosphorus (P)', s:1, max:100, c:'amber'},{k:'k',l:'Potassium (K)', s:1, max:100, c:'rose'}].map(f=>{
                  const val = (soilInput as any)[f.k];
                  const getPhColor = (ph: number) => {
                    if (ph < 6) return '#ef4444';
                    if (ph > 7.5) return '#a855f7';
                    return '#10b981';
                  };
                  const getNutrientColor = (v: number) => {
                    if (v < 30) return '#ef4444';
                    if (v < 70) return '#f59e0b';
                    return '#10b981';
                  };
                  const activeColor = f.k === 'ph' ? getPhColor(val) : getNutrientColor(val);
                  
                  return (
                    <div key={f.k} className="space-y-3">
                      <div className="flex justify-between items-center px-2">
                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">{f.l}</label>
                        <span className="text-2xl font-black transition-colors duration-300" style={{ color: activeColor }}>{val}</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max={f.max} 
                        step={f.s}
                        value={val} 
                        onChange={e=>setSoilInput({...soilInput,[f.k]:parseFloat(e.target.value)})} 
                        className="w-full h-3 bg-slate-100 rounded-full appearance-none cursor-pointer"
                        style={{ accentColor: activeColor }}
                      />
                      <div className="flex justify-between text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">
                        <span>{f.k === 'ph' ? 'Acidic' : 'Low'}</span>
                        <span>{f.k === 'ph' ? 'Neutral' : 'Medium'}</span>
                        <span>{f.k === 'ph' ? 'Alkaline' : 'Optimal'}</span>
                      </div>
                    </div>
                  );
                })}
                <button onClick={()=>handleSendMessage(undefined,true)} className="w-full bg-emerald-600 text-white text-xl font-black py-6 rounded-[2rem] shadow-2xl mt-8 transition-all active:scale-95 hover:bg-emerald-700">{t('modals.soil.button')}</button>
              </div>
            </div>
          </div>
        )}

        {/* Rotation Planner Modal */}
        {isRotationOpen && (
          <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-indigo-600 p-10 text-white w-full max-w-lg rounded-[3.5rem] overflow-hidden shadow-2xl animate-in zoom-in-95 border-8 border-white">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-6">
                  <div className="bg-white/20 w-16 h-16 rounded-3xl flex items-center justify-center backdrop-blur-md border-4 border-white/20"><i className="fa-solid fa-arrows-rotate text-3xl"></i></div>
                  <h3 className="font-black text-3xl">{t('modals.rotation.title')}</h3>
                </div>
                <button onClick={() => setIsRotationOpen(false)}><i className="fa-solid fa-xmark text-2xl"></i></button>
              </div>
              <div className="p-2 space-y-8">
                <p className="text-xl text-white font-bold leading-relaxed opacity-90">{t('modals.rotation.desc')}</p>
                <button onClick={handleRotationRequest} disabled={rotationLoading} className="w-full bg-white text-indigo-700 text-xl font-black py-6 rounded-[2rem] shadow-2xl transition-all flex items-center justify-center gap-4">
                  {rotationLoading ? <i className="fa-solid fa-spinner fa-spin"></i> : <i className="fa-solid fa-wand-magic-sparkles"></i>} 
                  {t('modals.rotation.button')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Farm Map Modal */}
        {isMapOpen && (
          <div className="absolute inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-5xl h-[85vh] rounded-[3.5rem] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 border-8 border-white">
              <div className="bg-slate-900 p-8 text-white flex justify-between items-center">
                <div className="flex items-center gap-6">
                  <div className="bg-rose-500 w-16 h-16 rounded-3xl flex items-center justify-center transform rotate-3 shadow-lg border-4 border-white/20"><i className="fa-solid fa-map-location-dot text-3xl"></i></div>
                  <div>
                    <h3 className="font-black text-3xl leading-tight">Your Farm Map</h3>
                    <p className="text-rose-300 font-bold uppercase tracking-[0.2em] text-[10px] mt-1">Tap your fields to mark spots</p>
                  </div>
                </div>
                <button onClick={() => setIsMapOpen(false)} className="w-12 h-12 flex items-center justify-center hover:bg-white/10 rounded-full"><i className="fa-solid fa-xmark text-2xl"></i></button>
              </div>

              <div className="flex-1 bg-slate-100 relative p-8 flex flex-col items-center justify-center">
                  <p className="absolute top-8 text-slate-400 font-bold bg-white/50 px-6 py-2 rounded-full backdrop-blur-md border border-white/50 z-10">Click anywhere to add a mark</p>
                  <div className="relative w-full h-full max-w-xl flex items-center justify-center shadow-inner rounded-[3rem] overflow-hidden bg-white">
                    <svg className="w-full h-full" viewBox="0 0 100 100">
                      <rect x="0" y="0" width="100" height="100" fill="transparent" className="cursor-crosshair" onClick={(e) => {
                          const svg = (e.currentTarget as SVGRectElement).ownerSVGElement;
                          if (!svg) return;
                          const pt = svg.createSVGPoint();
                          pt.x = e.clientX;
                          pt.y = e.clientY;
                          const cursorpt = pt.matrixTransform(svg.getScreenCTM()?.inverse());
                          const name = prompt("Name this spot (e.g. Back Field, North Garden):");
                          if (name) {
                            const newZone: FieldZone = {
                              id: Date.now().toString(),
                              name,
                              x: cursorpt.x,
                              y: cursorpt.y,
                              soilData: { ph: 6.5, n: 50, p: 50, k: 50 }
                            };
                            setProfile({ ...profile, fieldZones: [...profile.fieldZones, newZone] });
                          }
                        }}
                      />
                      {profile.fieldZones.map((zone) => (
                        <g key={zone.id} className="cursor-pointer" onClick={() => { setSoilInput(zone.soilData); setIsSoilLabOpen(true); }}>
                          <circle cx={zone.x} cy={zone.y} r="4" className="fill-emerald-500 stroke-white stroke-[0.5] shadow-lg animate-pulse" />
                          <text x={zone.x} y={zone.y + 7} textAnchor="middle" className="text-[3px] font-black fill-slate-800 uppercase tracking-tighter">{zone.name}</text>
                        </g>
                      ))}
                    </svg>
                  </div>
              </div>
            </div>
          </div>
        )}

        {/* Settings / Profile Modal */}
        {isProfileOpen && (
          <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-white w-full max-w-lg rounded-[3.5rem] overflow-hidden shadow-2xl animate-in zoom-in-95 border-8 border-white">
              <div className="bg-slate-900 p-10 text-white flex justify-between items-center">
                <div className="flex items-center gap-6">
                  <div className="bg-emerald-600 w-16 h-16 rounded-3xl flex items-center justify-center transform -rotate-3 border-4 border-white/20 shadow-lg"><i className="fa-solid fa-user-gear text-3xl"></i></div>
                  <h3 className="font-black text-3xl">{t('sidebar.settings')}</h3>
                </div>
                <button onClick={() => setIsProfileOpen(false)} className="w-12 h-12 flex items-center justify-center hover:bg-white/10 rounded-full"><i className="fa-solid fa-xmark text-2xl"></i></button>
              </div>
              <div className="p-10 space-y-8">
                <div className="flex flex-col items-center gap-4">
                  <div className="relative group">
                    {profile.farmPhoto ? (
                      <img src={profile.farmPhoto} alt="Farm" className="w-40 h-40 rounded-[2.5rem] object-cover border-8 border-slate-50 shadow-xl" />
                    ) : (
                      <div className="w-40 h-40 bg-emerald-100 text-emerald-600 rounded-[2.5rem] flex items-center justify-center border-8 border-slate-50 shadow-xl">
                        <i className="fa-solid fa-seedling text-5xl"></i>
                      </div>
                    )}
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-2 right-2 bg-emerald-600 text-white w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg hover:bg-emerald-700 transition-all border-4 border-white"
                    >
                      <i className="fa-solid fa-pen text-sm"></i>
                    </button>
                  </div>
                  <input type="file" ref={fileInputRef} onChange={handlePhotoUpload} accept="image/*" className="hidden" />
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{t('onboarding.q1')}</label>
                    <input 
                      type="text" 
                      value={profile.farmName} 
                      onChange={e => setProfile({...profile, farmName: e.target.value})} 
                      className="w-full bg-slate-50 border-4 border-slate-100 p-6 rounded-[2rem] outline-none focus:border-emerald-500 font-black text-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{t('onboarding.q3')}</label>
                    <input 
                      type="text" 
                      value={profile.primaryCrops} 
                      onChange={e => setProfile({...profile, primaryCrops: e.target.value})} 
                      className="w-full bg-slate-50 border-4 border-slate-100 p-6 rounded-[2rem] outline-none focus:border-emerald-500 font-black text-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{t('onboarding.q2Label')}</label>
                    <select 
                      value={profile.preferredLanguage} 
                      onChange={e => setProfile({...profile, preferredLanguage: e.target.value})}
                      className="w-full bg-slate-50 border-4 border-slate-100 p-6 rounded-[2rem] outline-none focus:border-emerald-500 font-black text-xl appearance-none"
                    >
                      {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
                    </select>
                  </div>
                </div>

                <button onClick={() => setIsProfileOpen(false)} className="w-full bg-slate-900 text-white text-xl font-black py-6 rounded-[2rem] shadow-2xl transition-all active:scale-95">
                  {t('finish')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
