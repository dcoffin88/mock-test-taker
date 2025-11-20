import React, { useState } from 'react';
import { FeedbackMode } from '../../shared/types.js';
import { XIcon } from './Icons';

interface StartTestModalProps {
    questionCount: number;
    onClose: () => void;
    onStart: (config: { feedbackMode: FeedbackMode; shuffle: boolean }) => void;
}

const StartTestModal: React.FC<StartTestModalProps> = ({ questionCount, onClose, onStart }) => {
    const [feedbackMode, setFeedbackMode] = useState<FeedbackMode>('summary');
    const [shuffle, setShuffle] = useState(true);

    const handleStart = () => {
        onStart({ feedbackMode, shuffle });
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 animate-fade-in" onClick={onClose}>
            <div className="bg-theme-surface rounded-lg shadow-2xl w-full max-w-md p-8 border border-theme-border" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-theme-primary-text">Test Configuration</h2>
                    <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-theme-hover"><XIcon/></button>
                </div>
                
                <p className="text-theme-secondary-text mb-6">
                    You are about to start a test with <span className="font-bold text-theme-primary-text">{questionCount}</span> questions.
                </p>

                <div className="space-y-6">
                    {/* Feedback Mode */}
                    <div>
                        <label className="block text-sm font-medium text-theme-secondary-text mb-2">Feedback Mode</label>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => setFeedbackMode('summary')}
                                className={`p-4 rounded-lg border-2 text-center transition-colors ${feedbackMode === 'summary' ? 'bg-accent border-blue-400 text-white' : 'bg-theme-surface-2 border-theme-border hover:bg-theme-hover'}`}
                            >
                                <h3 className="font-semibold">Summary</h3>
                                <p className="text-xs mt-1">Get results after the test.</p>
                            </button>
                             <button
                                onClick={() => setFeedbackMode('instant')}
                                className={`p-4 rounded-lg border-2 text-center transition-colors ${feedbackMode === 'instant' ? 'bg-accent border-blue-400 text-white' : 'bg-theme-surface-2 border-theme-border hover:bg-theme-hover'}`}
                            >
                                <h3 className="font-semibold">Instant</h3>
                                <p className="text-xs mt-1">Check answer after each question.</p>
                            </button>
                        </div>
                    </div>

                    {/* Shuffle Questions */}
                    <div>
                         <label htmlFor="shuffle-toggle" className="flex items-center cursor-pointer">
                            <div className="relative">
                                <input type="checkbox" id="shuffle-toggle" className="sr-only" checked={shuffle} onChange={() => setShuffle(!shuffle)} />
                                <div className={`block w-14 h-8 rounded-full transition-colors ${shuffle ? 'bg-accent' : 'bg-theme-border'}`}></div>
                                <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${shuffle ? 'translate-x-6' : ''}`}></div>
                            </div>
                            <div className="ml-3 text-theme-primary-text font-medium">
                                Shuffle Questions
                            </div>
                        </label>
                    </div>
                </div>

                <div className="mt-8 flex justify-end gap-4">
                    <button type="button" onClick={onClose} className="px-6 py-2 bg-theme-surface-2 text-theme-primary-text rounded-md hover:bg-theme-hover border border-theme-border">Cancel</button>
                    <button type="button" onClick={handleStart} className="px-6 py-2 bg-success text-white font-semibold rounded-md hover:bg-green-500">Begin Test</button>
                </div>
            </div>
        </div>
    );
};

export default StartTestModal;