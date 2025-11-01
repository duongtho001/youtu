import React, { useState, useCallback, useEffect } from 'react';
import UrlInputForm from './components/UrlInputForm';
import AnalysisView from './components/AnalysisView';
import {
    AnalysisState,
    GeminiAnalysisResponse,
    VideoMetadata,
    ChatMessage,
    StepStatus,
} from './types';
import { runAnalysis, QuotaError } from './services/analysisService';
import { startChat, sendChatMessage } from './services/geminiService';
import ApiKeyModal from './components/ApiKeyModal';
import ApiKeySettingsModal from './components/ApiKeySettingsModal';
import { hasApiKey, getApiKey, setApiKey as setGlobalApiKey } from './services/geminiClient';
import { KeyIcon } from './components/icons/KeyIcon';

const App: React.FC = () => {
    const [view, setView] = useState<'form' | 'analysis'>('form');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisState, setAnalysisState] = useState<AnalysisState | null>(null);
    const [analysisResult, setAnalysisResult] = useState<GeminiAnalysisResponse | null>(null);
    const [videoMetadata, setVideoMetadata] = useState<VideoMetadata | null>(null);
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [isChatLoading, setIsChatLoading] = useState(false);
    const [analysisError, setAnalysisError] = useState<string | null>(null);

    // State for API Key modals
    const [isQuotaModalOpen, setQuotaModalOpen] = useState(false);
    const [quotaPromiseResolve, setQuotaPromiseResolve] = useState<((key: string) => void) | null>(null);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [apiKey, setApiKeyState] = useState<string | null>(getApiKey());
    
    // Check for API key on initial load
    useEffect(() => {
        if (!hasApiKey()) {
            setIsSettingsOpen(true);
        }
    }, []);

    const handleAnalyze = useCallback(async (url: string, style: string, summaryDurationMinutes?: number, variationPrompt?: string) => {
        if (!hasApiKey()) {
            setAnalysisError("Vui lòng cài đặt API Key trước khi phân tích.");
            setIsSettingsOpen(true);
            return;
        }

        setIsAnalyzing(true);
        setView('analysis');
        setAnalysisState(null);
        setAnalysisResult(null);
        setVideoMetadata(null);
        setChatMessages([]);
        setAnalysisError(null);
        setQuotaModalOpen(false);

        const handleQuotaError = (chunkIndex: number, partialResult: GeminiAnalysisResponse | null): Promise<string> => {
            return new Promise((resolve) => {
                setQuotaModalOpen(true);
                setQuotaPromiseResolve(() => (newKey: string) => resolve(newKey));
            });
        };

        try {
            await runAnalysis(
                url, style, summaryDurationMinutes, variationPrompt,
                (state) => {
                    setAnalysisState(state);
                    if (state.steps[0]?.status === StepStatus.COMPLETE && !videoMetadata) {
                        try {
                            const output = state.steps[0].output;
                            if (typeof output === 'string') {
                                const parsedMeta = JSON.parse(output);
                                setVideoMetadata(parsedMeta);
                            }
                        } catch (e) {
                            console.error("Failed to parse video metadata", e);
                        }
                    }
                },
                (result) => {
                    setAnalysisResult(result);
                    startChat(JSON.stringify(result));
                    setChatMessages([{ sender: 'ai', text: 'Xin chào! Bạn muốn hỏi gì về video này?' }]);
                },
                handleQuotaError
            );
        } catch (error) {
             if (error instanceof QuotaError && error.message === 'USER_CANCELLED') {
                setAnalysisError('Phân tích đã bị hủy bởi người dùng.');
            } else {
                const errorMessage = error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định';
                setAnalysisError(errorMessage);
                console.error(error);
            }
        } finally {
            setIsAnalyzing(false);
            setQuotaModalOpen(false);
            setQuotaPromiseResolve(null);
        }
    }, [videoMetadata]);

    const handleResumeAnalysis = (newKey: string) => {
        if (quotaPromiseResolve) {
            setGlobalApiKey(newKey); // Update client-side key
            setApiKeyState(newKey);
            quotaPromiseResolve(newKey);
            setQuotaModalOpen(false);
            setQuotaPromiseResolve(null);
        }
    };
    
    const handleSendMessage = useCallback(async (message: string) => {
        if (!analysisResult) return;

        setChatMessages(prev => [...prev, { sender: 'user', text: message }]);
        setIsChatLoading(true);

        try {
            const aiResponse = await sendChatMessage(message);
            setChatMessages(prev => [...prev, { sender: 'ai', text: aiResponse }]);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Lỗi không xác định';
            setChatMessages(prev => [...prev, { sender: 'ai', text: `Rất tiếc, đã xảy ra lỗi: ${errorMessage}` }]);
        } finally {
            setIsChatLoading(false);
        }
    }, [analysisResult]);
    
    const handleReset = () => {
        if (quotaPromiseResolve) {
            quotaPromiseResolve('');
        }
        setView('form');
        setIsAnalyzing(false);
        setAnalysisState(null);
        setAnalysisResult(null);
        setVideoMetadata(null);
        setChatMessages([]);
        setAnalysisError(null);
        setQuotaModalOpen(false);
        setQuotaPromiseResolve(null);
    }

    const handleSaveApiKey = (newKey: string) => {
        setGlobalApiKey(newKey);
        setApiKeyState(newKey);
        setIsSettingsOpen(false);
        if (analysisError?.includes("API Key")) {
            setAnalysisError(null); // Clear API key error after saving
        }
    };

    return (
        <div className="bg-gray-100 text-gray-900 min-h-screen font-sans">
            <header className="p-4 border-b border-gray-200 bg-white">
                <div className="container mx-auto flex justify-between items-center gap-4">
                    <h1 className="text-xl sm:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-red-400">
                        Trình Phân Tích Video Ai by Đường Thọ - 0934415387
                    </h1>
                    <div className="flex items-center gap-2">
                        {view === 'analysis' && (
                            <button 
                                onClick={handleReset}
                                className="px-4 py-2 bg-gray-200 text-gray-800 text-sm font-semibold rounded-md hover:bg-gray-300 transition-colors"
                            >
                                Phân tích video khác
                            </button>
                        )}
                         <button 
                            onClick={() => setIsSettingsOpen(true)}
                            className="p-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors"
                            aria-label="Cài đặt API Key"
                        >
                            <KeyIcon className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </header>
            <main className="container mx-auto p-4 md:p-8">
                {view === 'form' ? (
                    <UrlInputForm onAnalyze={handleAnalyze} isAnalyzing={isAnalyzing} />
                ) : (
                    <AnalysisView
                        analysisState={analysisState}
                        analysisResult={analysisResult}
                        videoMetadata={videoMetadata}
                        chatMessages={chatMessages}
                        isChatLoading={isChatLoading}
                        onSendMessage={handleSendMessage}
                        error={analysisError}
                        isAnalyzing={isAnalyzing}
                    />
                )}
            </main>
             <footer className="text-center p-4 text-xs text-gray-500 border-t border-gray-200 mt-8">
                Bản quyền của Đường Thọ
            </footer>
             <ApiKeyModal
                isOpen={isQuotaModalOpen}
                onContinue={handleResumeAnalysis}
                onCancel={handleReset}
            />
            <ApiKeySettingsModal
                isOpen={isSettingsOpen}
                currentKey={apiKey}
                onSave={handleSaveApiKey}
                onClose={() => setIsSettingsOpen(false)}
                isDismissible={hasApiKey()}
            />
        </div>
    );
};

export default App;
