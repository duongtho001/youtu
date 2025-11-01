import { GoogleGenAI } from "@google/genai";

let apiKey: string | null = null;

// Function to initialize the API key from localStorage
const initializeApiKey = () => {
    if (typeof window !== 'undefined') {
        apiKey = localStorage.getItem('gemini_api_key');
    }
};

// Call initialization when the module is loaded
initializeApiKey();

export const setApiKey = (key: string): void => {
    apiKey = key;
    if (typeof window !== 'undefined') {
        localStorage.setItem('gemini_api_key', key);
    }
};

export const getApiKey = (): string | null => {
    return apiKey;
};

export const hasApiKey = (): boolean => {
    return !!apiKey;
};

export const getAiClient = (): GoogleGenAI => {
    if (!apiKey) {
        throw new Error("Gemini API Key chưa được cài đặt. Vui lòng vào mục Cài đặt để thêm key.");
    }
    return new GoogleGenAI({ apiKey });
};
