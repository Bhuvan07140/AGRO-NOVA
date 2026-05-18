
export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date | string;
  imageData?: {
    data: string;
    mimeType: string;
  };
  soilData?: SoilProfile;
  groundingSources?: GroundingSource[];
}

export interface SoilProfile {
  ph: number;
  n: number; // Nitrogen (ppm or scale 1-100)
  p: number; // Phosphorus
  k: number; // Potassium
  type?: string; // e.g., 'Sandy', 'Clay', 'Loam'
}

export interface FieldZone {
  id: string;
  name: string;
  x: number; // 0-100 percentage
  y: number; // 0-100 percentage
  soilData: SoilProfile;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface Session {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
}

export interface UserProfile {
  farmName: string;
  farmPhoto?: string; // Base64 or Object URL
  preferredUnits: 'Metric' | 'Imperial';
  primaryCrops: string;
  experienceLevel: string;
  preferredLanguage: string;
  rotationHistory: string[];
  fieldZones: FieldZone[];
}

export interface FarmerLocation {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface WeatherAlert {
  condition: string;
  severity: 'low' | 'medium' | 'high';
  recommendation: string;
  detectedAt: number;
}

export interface WeatherData {
  temperature: string;
  condition: string;
  humidity: string;
  windSpeed: string;
  forecast: {
    day: string;
    temp: string;
    condition: string;
  }[];
  updatedAt: number;
}

export interface MarketPrice {
  cropName: string;
  price: string;
  trend: 'up' | 'down' | 'stable';
  profitability: 'high' | 'medium' | 'low';
  sourceDate: string;
  priceHistory?: number[]; // Added for chart visualization (normalized 0-100 scale or raw values)
}

export enum AppState {
  INITIAL = 'INITIAL',
  ONBOARDING = 'ONBOARDING',
  LOADING = 'LOADING',
  CHATTING = 'CHATTING',
  VOICE_ACTIVE = 'VOICE_ACTIVE'
}
