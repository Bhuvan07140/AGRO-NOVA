
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { Message, GroundingSource, FarmerLocation, SoilProfile, UserProfile, WeatherAlert, WeatherData, MarketPrice, FieldZone } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * Helper to extract JSON string from potentially markdown-wrapped text
 */
const extractJson = (text: string): string => {
  const match = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```\n([\s\S]*?)\n```/);
  return match ? match[1] : text;
};

export const generateSessionTitle = async (message: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a very short (2-4 words) title for a chat starting with: "${message}". Return only the title text.`,
    });
    return response.text?.trim() || "New Consultation";
  } catch (e) {
    return "New Consultation";
  }
};

export const getPlantingGuide = async (
  location: FarmerLocation,
  profile: UserProfile,
  soil?: SoilProfile
): Promise<{ text: string; sources: GroundingSource[] }> => {
  try {
    const lang = profile.preferredLanguage || 'English';
    const month = new Date().toLocaleString('default', { month: 'long' });
    
    const prompt = `Create a detailed Planting Guide for a farm at coordinates ${location.latitude}, ${location.longitude}.
    Current Month: ${month}.
    Current Soil State: pH ${soil?.ph || '6.5'}, N:${soil?.n || '50'}, P:${soil?.p || '50'}, K:${soil?.k || '50'}.
    
    Tasks:
    1. Identify 4 crops that are IDEAL to plant RIGHT NOW in this specific region.
    2. For each crop, provide:
       - Sowing window (dates)
       - Seed rate
       - Expected harvest time
       - Soil suitability score (1-10)
    3. Use local agricultural data to confirm regional viability.
    
    Format the response as a Markdown table for the crops.
    Respond in ${lang}. Use professional headers: SEASONAL OUTLOOK, RECOMMENDED CROPS, and PLANTING WINDOWS.`;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: `You are a regional Crop Scheduling Expert. Use current location and seasonal data to give precise planting dates. 
        FORMATTING RULES:
        - Use bullet points for lists.
        - Use **bold text** for key actions (e.g., **Sow now**, **Harvest**) and specific measurements (e.g., ** seed rate**, **dates**).
        - Respond in ${lang}.`,
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "Planting guide generation failed.";
    const sources: GroundingSource[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    chunks.forEach((chunk: any) => {
      if (chunk.web) sources.push({ title: chunk.web.title, uri: chunk.web.uri });
    });

    return { text, sources: sources.filter((v, i, a) => a.findIndex(t => t.uri === v.uri) === i) };
  } catch (error) {
    console.error("Planting Guide Error:", error);
    throw error;
  }
};

export const getMarketTrends = async (
  location: FarmerLocation,
  profile?: UserProfile,
  scope: 'localized' | 'global' = 'localized'
): Promise<MarketPrice[]> => {
  try {
    const lang = profile?.preferredLanguage || 'English';
    const scopeInstruction = scope === 'localized' 
      ? `Search for hyper-localized crop prices at the nearest regional markets (mandis), city centers, or local cooperatives near coordinates ${location.latitude}, ${location.longitude}.`
      : `Search for global commodity exchange prices (like CBOT, MCX, or international indices) for the following crops.`;

    const prompt = `${scopeInstruction}
    Current Date: ${new Date().toLocaleDateString()}.
    Farmer's primary crops: ${profile?.primaryCrops || 'staple crops'}.
    Preferred Language: ${lang}.
    
    Find the 4 most relevant crops for this ${scope} context.
    For each crop, return the values in a JSON array of objects. 
    Each object must have: 
    - cropName (string)
    - price (string, e.g., "₹2,400/quintal" or "$15/bushel")
    - trend ("up", "down", or "stable")
    - profitability ("high", "medium", or "low")
    - sourceDate (string, precise date like "Oct 24, 2023" or similar)
    - priceHistory (array of 7 numbers representing relative price fluctuations over the last 7 days, normalized between 0-100)

    Return ONLY the raw JSON array. No conversational text.`;

    // FIX: Changed model to gemini-3-flash-preview as per the task requirements for search grounding and text tasks.
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: `You are a professional agricultural market data analyst. Focus on ${scope} market data accuracy. You MUST respond with a valid JSON array. Always respond in ${lang}.`,
        tools: [{ googleSearch: {} }],
      },
    });

    const rawText = response.text?.trim() || "[]";
    const jsonStr = extractJson(rawText);

    try {
      return JSON.parse(jsonStr);
    } catch (e) {
      console.error("Failed to parse market JSON. Raw text:", rawText);
      return [];
    }
  } catch (error) {
    console.error("Market Trend Error:", error);
    return [];
  }
};

export const getSpatialFieldAnalysis = async (
  location: FarmerLocation,
  profile: UserProfile
): Promise<{ text: string; sources: GroundingSource[] }> => {
  try {
    const lang = profile.preferredLanguage || 'English';
    const zonesSummary = profile.fieldZones.map(z => 
      `Zone "${z.name}": pH ${z.soilData.ph}, N:${z.soilData.n}, P:${z.soilData.p}, K:${z.soilData.k}`
    ).join('\n');

    const prompt = `Perform a high-precision Variable Rate Prescription (VRP) analysis for a farm at ${location.latitude}, ${location.longitude}.
    Crop Goal: ${profile.primaryCrops}.
    Spatial Soil Data across Field Zones:
    ${zonesSummary}
    
    Tasks:
    1. Identify nutrient deficiencies specific to each zone.
    2. Provide targeted "Prescription Maps" (text-based instructions) for localized fertilizer application.
    3. Recommend zone-specific irrigation or treatment adjustments to level out field health.
    4. Ground these recommendations in local agricultural extension standards found via search.
    
    Respond in ${lang}. Use professional headers like: SPATIAL OVERVIEW, ZONE-SPECIFIC PRESCRIPTIONS, and FIELD LEVELING STRATEGY.`;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: `You are a Precision Agriculture Specialist. Analyze spatial soil variations to provide zone-specific yield maximization advice. 
        FORMATTING RULES:
        - Use bullet points for lists of steps or observations.
        - Use **bold text** for key actions and specific measurements (e.g., **pH 6.5**, **Apply 40kg**).
        - Respond in ${lang}.`,
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "Spatial analysis failed.";
    const sources: GroundingSource[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    chunks.forEach((chunk: any) => {
      if (chunk.web) sources.push({ title: chunk.web.title, uri: chunk.web.uri });
    });

    return { text, sources: sources.filter((v, i, a) => a.findIndex(t => t.uri === v.uri) === i) };
  } catch (error) {
    console.error("Spatial Analysis Error:", error);
    throw error;
  }
};

export const checkWeatherRisks = async (
  location: FarmerLocation,
  profile?: UserProfile
): Promise<WeatherAlert | null> => {
  try {
    const lang = profile?.preferredLanguage || 'English';
    const prompt = `Perform a critical weather risk assessment for a farm at coordinates ${location.latitude}, ${location.longitude}. 
    Current Date: ${new Date().toLocaleDateString()}.
    Crops: ${profile?.primaryCrops || 'general garden crops'}.
    Preferred Language: ${lang}.
    
    Check for frost, heavy rain, drought, or storms in the next 48 hours.
    If a CRITICAL risk exists, return a JSON object with:
    - condition (string)
    - severity ("high", "medium", or "low")
    - recommendation (one short sentence)
    
    If no critical risk, return "NONE".
    Return ONLY the raw JSON object or "NONE".`;

    // FIX: Updated model to gemini-3-flash-preview as recommended for search-grounded basic text tasks.
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: `You are a real-time agricultural meteorologist. Focus only on risks that damage crops. Respond in valid JSON format or exactly 'NONE'. Language: ${lang}.`,
        tools: [{ googleSearch: {} }],
      },
    });

    const rawText = response.text?.trim() || "NONE";
    if (rawText.toUpperCase().includes("NONE") && !rawText.includes("{")) return null;

    const jsonStr = extractJson(rawText);

    try {
      const data = JSON.parse(jsonStr);
      if (!data.condition) return null;
      return {
        ...data,
        detectedAt: Date.now()
      };
    } catch (e) {
      console.error("Failed to parse weather JSON. Raw text:", rawText);
      return null;
    }
  } catch (error) {
    console.error("Weather Check Error:", error);
    return null;
  }
};

export const getWeatherData = async (
  location: FarmerLocation,
  profile?: UserProfile
): Promise<WeatherData | null> => {
  try {
    const lang = profile?.preferredLanguage || 'English';
    const units = profile?.preferredUnits || 'Metric';
    
    const prompt = `Fetch current weather and a 3-day forecast for coordinates ${location.latitude}, ${location.longitude}.
    Preferred Language: ${lang}.
    Preferred Units: ${units}.
    
    Return a JSON object with:
    - temperature (string, e.g., "28°C" or "82°F")
    - condition (string, e.g., "Sunny", "Partly Cloudy")
    - humidity (string, e.g., "65%")
    - windSpeed (string, e.g., "12 km/h" or "8 mph")
    - forecast (array of 3 objects, each with: day, temp, condition)
    
    Return ONLY the raw JSON object.`;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: `You are a precise weather data provider. You MUST respond with a valid JSON object. Language: ${lang}.`,
        tools: [{ googleSearch: {} }],
      },
    });

    const rawText = response.text?.trim() || "{}";
    const jsonStr = extractJson(rawText);

    try {
      const data = JSON.parse(jsonStr);
      return {
        ...data,
        updatedAt: Date.now()
      };
    } catch (e) {
      console.error("Failed to parse weather data JSON:", rawText);
      return null;
    }
  } catch (error) {
    console.error("Get Weather Data Error:", error);
    return null;
  }
};

export const getYieldPrediction = async (
  location: FarmerLocation,
  profile: UserProfile,
  soil?: SoilProfile,
  targetCrop?: string
): Promise<{ text: string; sources: GroundingSource[] }> => {
  try {
    const lang = profile.preferredLanguage || 'English';
    const crop = targetCrop || profile.primaryCrops || "staple crops of this region";
    
    const prompt = `Perform a deep yield prediction analysis for growing "${crop}" at coordinates ${location.latitude}, ${location.longitude}.
    Current Soil State: pH ${soil?.ph || '6.5'}, N:${soil?.n || '50'}, P:${soil?.p || '50'}, K:${soil?.k || '50'}.
    Farming Context: ${profile.experienceLevel} level, history of [${profile.rotationHistory.join(', ')}].
    Preferred Units: ${profile.preferredUnits}.
    
    Tasks:
    1. Research seasonal weather forecasts and climate trends for this coordinate for the next 3-6 months.
    2. Provide an estimated yield range (e.g., tons/hectare or bushels/acre).
    3. Identify top 3 risk factors (e.g., specific pests, drought windows).
    4. List 3 specific optimization steps to maximize this yield (e.g., fertilizer schedule, precision irrigation).
    
    Respond in ${lang}. Use professional headers: YIELD ESTIMATE, CLIMATE OUTLOOK, RISK FACTORS, and MAXIMIZATION STRATEGY.`;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', 
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: `You are a Senior Agronomist and Yield Forecaster. Combine real-time climate data with soil science to provide accurate, actionable predictions. 
        FORMATTING RULES:
        - Use bullet points for lists.
        - Use **bold text** for key actions and specific measurements (e.g., **10 tons/ha**, **Forecasted drought**).
        - Respond in ${lang}.`,
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "Yield prediction analysis failed.";
    const sources: GroundingSource[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    chunks.forEach((chunk: any) => {
      if (chunk.web) sources.push({ title: chunk.web.title, uri: chunk.web.uri });
    });

    return { text, sources: sources.filter((v, i, a) => a.findIndex(t => t.uri === v.uri) === i) };
  } catch (error) {
    console.error("Yield Prediction Error:", error);
    throw error;
  }
};

export const getCropRotationPlan = async (
  location: FarmerLocation,
  profile: UserProfile,
  soil?: SoilProfile
): Promise<{ text: string; sources: GroundingSource[] }> => {
  try {
    const lang = profile.preferredLanguage || 'English';
    const historyText = profile.rotationHistory.length > 0 ? profile.rotationHistory.join(', ') : 'None recorded';
    
    const prompt = `Create an optimal 4-season crop rotation plan for a farm at coordinates ${location.latitude}, ${location.longitude}. 
    Current Crops: ${profile.primaryCrops}.
    Previous Rotation History: ${historyText}.
    Soil Profile: pH ${soil?.ph || '6.5'}, N:${soil?.n || '50'}, P:${soil?.p || '50'}, K:${soil?.k || '50'}.
    
    Requirements:
    1. Optimize for soil health (e.g., nitrogen fixing legumes).
    2. Manage pests and diseases naturally.
    3. Ensure regional profitability.
    4. Provide the sequence clearly with reasoning for each step.
    
    Response Language: ${lang}.`;

    // FIX: Updated model to gemini-3-flash-preview for search-grounded tasks.
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: `You are an expert Agronomist specializing in Sustainable Crop Rotation. Provide a scientific and practical sequence.
        FORMATTING RULES:
        - Use bullet points for lists of crops or steps.
        - Use **bold text** for key actions and specific values.
        - Format with clear headers and respond in ${lang}.`,
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "No rotation plan generated.";
    const sources: GroundingSource[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    chunks.forEach((chunk: any) => {
      if (chunk.web) sources.push({ title: chunk.web.title, uri: chunk.web.uri });
    });

    return { text, sources: sources.filter((v, i, a) => a.findIndex(t => t.uri === v.uri) === i) };
  } catch (error) {
    console.error("Crop Rotation Plan Error:", error);
    throw error;
  }
};

export const getFarmingAdvice = async (
  prompt: string,
  location?: FarmerLocation,
  history: Message[] = [],
  currentImage?: { data: string; mimeType: string },
  currentSoil?: SoilProfile,
  profile?: UserProfile
): Promise<{ text: string; sources: GroundingSource[] }> => {
  try {
    const lang = profile?.preferredLanguage || 'English';
    const contents: any[] = history.map(m => {
      const parts: any[] = [{ text: m.text }];
      if (m.imageData) {
        parts.push({
          inlineData: {
            data: m.imageData.data,
            mimeType: m.imageData.mimeType
          }
        });
      }
      return { role: m.role, parts };
    });
    
    let fullPrompt = prompt;
    if (currentSoil) {
      fullPrompt = `[SOIL DATA ANALYSIS REQUEST] 
      Current Soil Profile: pH: ${currentSoil.ph}, Nitrogen (N): ${currentSoil.n}, Phosphorus (P): ${currentSoil.p}, Potassium (K): ${currentSoil.k}.
      User Message: ${prompt}`;
    }

    const currentParts: any[] = [{ text: fullPrompt }];
    if (currentImage) {
      currentParts.push({
        inlineData: {
          data: currentImage.data,
          mimeType: currentImage.mimeType
        }
      });
    }

    contents.push({
      role: 'user',
      parts: currentParts
    });

    const profileContext = profile ? `
      USER CONTEXT:
      - Farm Name: ${profile.farmName || 'N/A'}
      - Preferred Units: ${profile.preferredUnits}
      - Primary Crops: ${profile.primaryCrops || 'General crops'}
      - Experience Level: ${profile.experienceLevel}
      - Language: ${lang}
      Please personalize your advice. Use ${profile.preferredUnits} units.
    ` : '';

    // NOTE: Maintaining gemini-2.5-flash as it is the required model for Google Maps grounding tasks.
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents,
      config: {
        systemInstruction: `You are an expert Agricultural Advisor and Soil Scientist.
        STRICT REQUIREMENT: You MUST respond exclusively in ${lang}. 
        Use local agricultural terminology and common names for pests or crops familiar to a farmer in that specific region.
        
        Focus heavily on seasonal timing: tell the user if it's the right time to sow, transplant, or harvest based on their coordinates.
        
        FORMATTING RULES:
        - Use bullet points for lists (e.g., pests, control steps, recommendations).
        - Use **bold text** for key actions (e.g., **Sow now**, **Apply fertilizer**) and specific measurements or values (e.g., **50kg/hectare**, **pH 6.5**).
        
        ${profileContext}
        
        Format your response with professional headers: SOIL ANALYSIS, PRESCRIPTION, CROP RECOMMENDATIONS, and PREVENTION.`,
        tools: [{ googleSearch: {} }, { googleMaps: {} }],
        toolConfig: location ? {
          retrievalConfig: {
            latLng: {
              latitude: location.latitude,
              longitude: location.longitude
            }
          }
        } : undefined
      },
    });

    if (response.candidates?.[0]?.finishReason === 'SAFETY') {
      return { text: "Safety filter blocked response. Please rephrase.", sources: [] };
    }

    const text = response.text || "No response generated.";
    
    const sources: GroundingSource[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    chunks.forEach((chunk: any) => {
      if (chunk.web) {
        sources.push({ title: chunk.web.title, uri: chunk.web.uri });
      } else if (chunk.maps) {
        sources.push({ title: chunk.maps.title, uri: chunk.maps.uri });
      }
    });

    return { text, sources: sources.filter((v, i, a) => a.findIndex(t => t.uri === v.uri) === i) };
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
