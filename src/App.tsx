import React, { useState, useCallback } from 'react';
import { Question, AppState, FeedbackMode } from '../shared/types.js';
import ManageContentScreen from './components/ManageContentScreen';
import TestScreen from './components/TestScreen';
import ResultsScreen from './components/ResultsScreen';
import ThemeToggle from './components/ThemeToggle';
import { useDatabase } from './hooks/useDatabase';

const App: React.FC = () => {
  const db = useDatabase();
  const [appState, setAppState] = useState<AppState>('manage');
  const [testQuestions, setTestQuestions] = useState<Question[]>([]);
  const [userAnswers, setUserAnswers] = useState<Map<number, string>>(new Map());
  const [feedbackMode, setFeedbackMode] = useState<FeedbackMode>('summary');

  const handleStartTest = useCallback((questions: Question[], mode: FeedbackMode) => {
    setTestQuestions(questions);
    setFeedbackMode(mode);
    setUserAnswers(new Map());
    setAppState('testing');
  }, []);

  const handleTestSubmit = useCallback((answers: Map<number, string>) => {
    setUserAnswers(answers);
    setAppState('results');
  }, []);

  const handleRestart = useCallback(() => {
    setTestQuestions([]);
    setUserAnswers(new Map());
    setAppState('manage');
  }, []);

  const renderScreen = () => {
    if (!db) {
        return (
            <div className="w-full text-center p-8 bg-theme-surface rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-theme-primary-text">Initializing Data...</h2>
                <p className="text-theme-secondary-text mt-2">Please wait a moment.</p>
            </div>
        );
    }

    switch (appState) {
      case 'manage':
        return <ManageContentScreen db={db} onStartTest={handleStartTest} />;
      case 'testing':
        return <TestScreen questions={testQuestions} onSubmit={handleTestSubmit} feedbackMode={feedbackMode} />;
      case 'results':
        return <ResultsScreen questions={testQuestions} userAnswers={userAnswers} onRestart={handleRestart} />;
      default:
        return <ManageContentScreen db={db} onStartTest={handleStartTest} />;
    }
  };

  return (
    <div className="min-h-screen bg-theme-background flex flex-col items-center justify-center p-4 font-sans relative">
      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle />
      </div>
      <header className="w-full max-w-7xl text-center mb-8">
        <h1 className="text-4xl md:text-5xl font-bold text-theme-primary-text tracking-tight">
          Mock Test Taker
        </h1>
        <p className="text-lg text-theme-secondary-text mt-2">
          Organize your study materials, edit questions, and master your subjects.
        </p>
      </header>
      <main className="w-full max-w-7xl">
        {renderScreen()}
      </main>
    </div>
  );
};

export default App;