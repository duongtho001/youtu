import React from 'react';
import {
    AnalysisState,
    GeminiAnalysisResponse,
    VideoMetadata,
    ChatMessage,
    StepStatus
} from '../types';
import VideoHeader from './VideoHeader';
import { Stepper } from './Stepper';
import StepCard from './StepCard';
import JsonOutputCard from './JsonOutputCard';
import Step6Card from './Step6Card';
import AiChat from './AiChat';
import { LoadingSpinner } from './icons/LoadingSpinner';

interface AnalysisViewProps {
    analysisState: AnalysisState | null;
    analysisResult: GeminiAnalysisResponse | null;
    videoMetadata: VideoMetadata | null;
    chatMessages: ChatMessage[];
    isChatLoading: boolean;
    onSendMessage: (message: string) => void;
    error: string | null;
    isAnalyzing: boolean;
}

const STEP_TITLES = [
    "Lấy Siêu dữ liệu Video",
    "Tải Video (Mô phỏng)",
    "Phát hiện Ranh giới Cảnh",
    "Trích xuất & Hiển thị Keyframe",
    "Tạo Dàn Ý Kịch Bản (AI)",
    "Ghi lại Kịch bản chi tiết (AI)",
    "Tổng hợp Kịch bản JSON",
    "Tạo Prompts cho mỗi Cảnh",
];

const AnalysisView: React.FC<AnalysisViewProps> = ({
    analysisState,
    analysisResult,
    videoMetadata,
    chatMessages,
    isChatLoading,
    onSendMessage,
    error,
    isAnalyzing
}) => {
    
    const renderAnalysisProgress = () => {
        if (!analysisState) {
            return (
                <div className="flex flex-col items-center justify-center text-center p-8 bg-white rounded-lg">
                    <LoadingSpinner className="w-12 h-12" />
                    <p className="mt-4 text-gray-600">Đang khởi tạo trình phân tích...</p>
                </div>
            );
        }

        return (
            <div className="space-y-4">
                {analysisState.steps.map((step, index) => {
                     // The final step "Generate Scene Prompts" has a special card
                    if (index === 7 && step.status === StepStatus.COMPLETE && analysisResult) {
                         return <Step6Card key={index} result={analysisResult} />;
                    }
                     // The "Compose Final JSON" step is also special if complete
                    if (index === 6 && step.status === StepStatus.COMPLETE && analysisResult) {
                        return <JsonOutputCard key={index} result={analysisResult} />;
                    }
                    return (
                        <StepCard 
                            key={index} 
                            step={step}
                            isActive={analysisState.currentStep === index} 
                        />
                    );
                })}
            </div>
        );
    };
    
    return (
        <div className="space-y-8">
            {videoMetadata && <VideoHeader metadata={videoMetadata} />}

            <div className="bg-white p-4 sm:p-6 rounded-lg border border-gray-200">
                 {analysisState && <Stepper currentStep={analysisState.currentStep} steps={STEP_TITLES} />}
            </div>

            {error && (
                 <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                    <h3 className="text-lg font-semibold text-red-800">Phân tích không thành công</h3>
                    <p className="text-red-700 mt-2">{error}</p>
                </div>
            )}
            
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                <div className="lg:col-span-3 space-y-4">
                    <h2 className="text-xl font-semibold text-gray-800 border-b border-gray-200 pb-2">Tiến trình Phân tích</h2>
                    {renderAnalysisProgress()}
                </div>
                <div className="lg:col-span-2">
                    <div className="sticky top-8">
                       <AiChat 
                            messages={chatMessages}
                            onSendMessage={onSendMessage}
                            isLoading={isChatLoading || !analysisResult} // Also loading if analysis is not complete
                       />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnalysisView;