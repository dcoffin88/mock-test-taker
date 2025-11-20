import React from 'react';
import { Question } from '../../shared/types.js';
import { CheckIcon, XIcon, RestartIcon } from './Icons';

declare const marked: any;
declare const DOMPurify: any;

interface ResultsScreenProps {
  questions: Question[];
  userAnswers: Map<number, string>;
  onRestart: () => void;
}

const ResultsScreen: React.FC<ResultsScreenProps> = ({ questions, userAnswers, onRestart }) => {
  const correctAnswersCount = questions.reduce((count, question) => {
    const correctAnswer = question.options.find(opt => opt.isCorrect)?.text;
    return userAnswers.get(question.id) === correctAnswer ? count + 1 : count;
  }, 0);

  const scorePercentage = questions.length > 0 ? Math.round((correctAnswersCount / questions.length) * 100) : 0;

  return (
    <div className="bg-theme-surface p-8 rounded-lg shadow-2xl border border-theme-border w-full animate-fade-in">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-theme-primary-text">Test Completed!</h2>
        <p className="text-theme-secondary-text mt-2">Here's how you did.</p>
      </div>

      <div className="bg-theme-surface-2 p-6 rounded-lg mb-8 flex flex-col md:flex-row items-center justify-around gap-6 border border-theme-border">
        <div className="text-center">
          <p className="text-lg text-theme-secondary-text">Your Score</p>
          <p className={`text-5xl font-bold ${scorePercentage >= 70 ? 'text-success' : scorePercentage >= 40 ? 'text-warning' : 'text-error'}`}>
            {scorePercentage}%
          </p>
        </div>
        <div className="w-px bg-theme-border h-16 hidden md:block"></div>
        <div className="text-center">
          <p className="text-lg text-theme-secondary-text">Correct Answers</p>
          <p className="text-5xl font-bold text-theme-primary-text">
            <span className="text-success">{correctAnswersCount}</span> / {questions.length}
          </p>
        </div>
      </div>
      
      <div className="space-y-6">
        <h3 className="text-xl font-semibold text-theme-primary-text border-b border-theme-border pb-2">Review Your Answers</h3>
        {questions.map((question, index) => {
          const userAnswer = userAnswers.get(question.id) || 'Not Answered';
          const correctAnswer = question.options.find(opt => opt.isCorrect)?.text || '';
          const isCorrect = userAnswer === correctAnswer;
          const sanitizedQuestionHtml = DOMPurify.sanitize(marked.parse(question.questionText));
          const explanation = question.explanation;
          const sanitizedExplanationHtml = explanation ? DOMPurify.sanitize(marked.parse(explanation)) : '';
          
          return (
            <div key={question.id} className="bg-theme-surface-2 p-4 rounded-lg border border-theme-border">
              {question.imageUrl && (
                <div className="mb-4 rounded-md overflow-hidden border border-theme-border">
                  <img src={question.imageUrl} alt={`Image for question ${index + 1}`} className="w-full max-h-60 object-contain bg-theme-surface-3" />
                </div>
              )}
              <div className="flex justify-between items-start">
                  <div className="font-semibold text-theme-primary-text mb-3 flex-1 markdown-content">
                    <span className="mr-2">{index + 1}.</span>
                    <span dangerouslySetInnerHTML={{ __html: sanitizedQuestionHtml }}/>
                  </div>
                  {isCorrect ? (
                      <span className="flex-shrink-0 ml-4 p-1 bg-success/20 text-success rounded-full"><CheckIcon /></span>
                  ) : (
                      <span className="flex-shrink-0 ml-4 p-1 bg-error/20 text-error rounded-full"><XIcon /></span>
                  )}
              </div>
              <div className="text-sm space-y-2">
                <p className={`p-2 rounded-md ${isCorrect ? 'bg-success/10 text-green-400' : 'bg-error/10 text-red-400'}`}>
                  Your answer: <span className="font-medium">{userAnswer}</span>
                </p>
                {!isCorrect && (
                  <>
                    <p className="bg-success/10 text-green-400 p-2 rounded-md">
                      Correct answer: <span className="font-medium">{correctAnswer}</span>
                    </p>
                    {explanation && (
                      <div className="mt-2 p-2 rounded-md bg-theme-surface-3 border border-theme-border">
                          <h4 className="text-xs font-bold text-theme-secondary-text mb-1 uppercase tracking-wider">Explanation</h4>
                          <div 
                              className="text-sm text-theme-secondary-text markdown-content"
                              dangerouslySetInnerHTML={{ __html: sanitizedExplanationHtml }}
                          />
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-10 text-center">
        <button
          onClick={onRestart}
          className="inline-flex items-center px-8 py-3 bg-secondary text-white font-semibold rounded-md hover:bg-accent transition-colors shadow-lg"
        >
            <RestartIcon />
          <span className="ml-2">Back to Content Manager</span>
        </button>
      </div>
    </div>
  );
};

export default ResultsScreen;