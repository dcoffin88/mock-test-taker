export interface Course {
  id: number;
  name: string;
}

export interface Chapter {
  id: number;
  courseId: number;
  name: string;
}

export interface Option {
  id?: number;
  questionId?: number;
  text: string;
  isCorrect: boolean;
}

export interface Question {
  id: number;
  chapterId: number;
  questionText: string;
  imageId?: string | null;
  imageUrl?: string | null;
  explanation?: string | null;
  options: Option[];
}

export type NewQuestion = Omit<Question, 'id' | 'chapterId' | 'options' | 'imageId'> & {
  options: Omit<Option, 'id' | 'questionId'>[];
};

export type AppState = 'manage' | 'testing' | 'results';

export type FeedbackMode = 'instant' | 'summary';