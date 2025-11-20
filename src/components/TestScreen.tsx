import React, { useState } from 'react';
import { Question, FeedbackMode } from '../../shared/types.js';
import ProgressBar from './ProgressBar';
import { CheckIcon, XIcon } from './Icons';

declare const marked: any;
declare const DOMPurify: any;

interface TestScreenProps {
  questions: Question[];
  onSubmit: (answers: Map<number, string>) => void;
  feedbackMode: FeedbackMode;
}

const TestScreen: React.FC<TestScreenProps> = ({ questions, onSubmit, feedbackMode }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Map<number, string>>(new Map());
  const [isFinishing, setIsFinishing] = useState(false);

  const currentQuestion = questions[currentQuestionIndex];
  const correctAnswer = currentQuestion.options.find(opt => opt.isCorrect)?.text || '';

  const isAnswered = selectedAnswers.has(currentQuestion.id);

  const handleSelectAnswer = (optionText: string) => {
    if (feedbackMode === 'instant' && isAnswered) {
      return;
    }

    const newAnswers = new Map(selectedAnswers);
    newAnswers.set(currentQuestion.id, optionText);
    setSelectedAnswers(newAnswers);
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };
  
  const handleSkip = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };
  
  const handleFinish = () => {
    setIsFinishing(true);
    setTimeout(() => {
        onSubmit(selectedAnswers);
    }, 1000);
  };

  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  
  const selectedAnswer = selectedAnswers.get(currentQuestion.id);
  const isCorrect = selectedAnswer === correctAnswer;
  
  const sanitizedQuestionHtml = DOMPurify.sanitize(marked.parse(currentQuestion.questionText));
  const explanation = currentQuestion.explanation;
  const sanitizedExplanationHtml = explanation ? DOMPurify.sanitize(marked.parse(explanation)) : '';

  return (
    <div className="bg-theme-surface p-8 rounded-lg shadow-2xl border border-theme-border w-full animate-fade-in">
        <div className="mb-6">
            <p className="text-sm text-theme-secondary-text mb-2">Question {currentQuestionIndex + 1} of {questions.length}</p>
            <ProgressBar progress={progress} />
        </div>

        {currentQuestion.imageUrl && (
          <div className="mb-6 rounded-lg overflow-hidden border border-theme-border">
            <img 
              src={currentQuestion.imageUrl} 
              alt={`Image for question ${currentQuestionIndex + 1}`} 
              className="w-full max-h-72 object-contain bg-theme-surface-2" 
            />
          </div>
        )}

        <div
          className="text-2xl font-bold text-theme-primary-text mb-8 min-h-[4rem] markdown-content"
          dangerouslySetInnerHTML={{ __html: sanitizedQuestionHtml }}
        />

        <div className="space-y-4">
            {currentQuestion.options.map((option, index) => {
                const isSelectedOption = selectedAnswer === option.text;
                
                let buttonClass = 'bg-theme-surface-2 border-theme-border hover:bg-theme-hover hover:border-accent/50 text-theme-primary-text';
                
                if (feedbackMode === 'summary') {
                    if (isSelectedOption) {
                        buttonClass = 'bg-accent border-blue-400 text-white shadow-lg';
                    }
                } else {
                    if (isAnswered) {
                        const isCorrectAnswer = option.text === correctAnswer;
                        if (isCorrectAnswer) {
                            buttonClass = 'bg-success border-green-500 text-white shadow-md cursor-not-allowed';
                        } else if (isSelectedOption) {
                            buttonClass = 'bg-error border-red-500 text-white shadow-md cursor-not-allowed';
                        } else {
                            buttonClass = 'bg-theme-surface-2 border-theme-border text-theme-secondary-text opacity-60 cursor-not-allowed';
                        }
                    } else if (isSelectedOption) {
                        buttonClass = 'bg-accent border-blue-400 text-white shadow-lg';
                    }
                }

                return (
                    <button
                        key={index}
                        onClick={() => handleSelectAnswer(option.text)}
                        disabled={feedbackMode === 'instant' && isAnswered}
                        className={`w-full text-left p-4 rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-theme-surface flex justify-between items-center ${buttonClass}`}
                    >
                        <span className="font-semibold">{option.text}</span>
                        {feedbackMode === 'instant' && isAnswered && (
                            <>
                                {option.text === correctAnswer && <CheckIcon />}
                                {isSelectedOption && option.text !== correctAnswer && <XIcon />}
                            </>
                        )}
                    </button>
                );
            })}
        </div>
        
        {feedbackMode === 'instant' && isAnswered && (
            <div className={`mt-6 p-4 rounded-lg text-white font-medium animate-fade-in ${isCorrect ? 'bg-success/90' : 'bg-error/90'}`}>
                {isCorrect ? 'Correct!' : `The correct answer is: ${correctAnswer}`}
                {!isCorrect && explanation && (
                    <div 
                        className="mt-2 pt-2 border-t border-white/30 text-sm markdown-content [&_code]:text-white/80"
                        dangerouslySetInnerHTML={{ __html: sanitizedExplanationHtml }}
                    />
                )}
            </div>
        )}
        
        <div className="mt-10 flex justify-between items-center">
            <button
                onClick={handlePrevious}
                disabled={currentQuestionIndex === 0}
                className="px-6 py-2 bg-theme-surface-2 text-theme-primary-text rounded-md hover:bg-theme-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-theme-border"
            >
                Previous
            </button>
            
            <div className="flex items-center gap-4">
                {currentQuestionIndex < questions.length - 1 && (
                     <button
                        onClick={handleSkip}
                        className="px-6 py-2 bg-theme-surface-2 text-theme-primary-text rounded-md hover:bg-theme-hover transition-colors border border-theme-border"
                    >
                        Skip
                    </button>
                )}
            
                {currentQuestionIndex < questions.length - 1 ? (
                    <button
                        onClick={handleNext}
                        disabled={feedbackMode === 'instant' && !isAnswered}
                        className="px-6 py-2 bg-secondary text-white font-semibold rounded-md hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Next
                    </button>
                ) : (
                    <button
                        onClick={handleFinish}
                        disabled={isFinishing || (feedbackMode === 'instant' && !isAnswered)}
                        className="px-6 py-2 bg-success text-white font-semibold rounded-md hover:bg-green-500 transition-colors disabled:bg-green-700 disabled:cursor-wait"
                    >
                        {isFinishing ? 'Submitting...' : 'Finish Test'}
                    </button>
                )}
            </div>
        </div>
    </div>
  );
};

export default TestScreen;