export type QuestionType = 'mcq' | 'assertion' | 'case_study';

export interface Question {
    id: string;
    text: string;
    options: string[];
    correctOptionIndex: number;
    explanation?: string;
    type: QuestionType;
    passage?: string;        // For case study: the shared passage text
    assertionText?: string;  // For assertion: "Assertion (A): ..."
    reasonText?: string;     // For assertion: "Reason (R): ..."
}

export interface Chapter {
    id: string;
    title: string;
    chapterNum: number;
    questions: Question[];
}

export interface Subject {
    id: string;
    name: string;
    color: string;
    chapters: Chapter[];
}

export type QuizStatus = 'Not started' | 'In progress' | 'Completed';

export interface ChapterProgress {
    status: QuizStatus;
    answers: Record<string, number | null>;
    timeTakenMs: number;
    score: number;
    accuracy: number;
    completedAt?: string;
}

export interface QuizState {
    chaptersData: Record<string, ChapterProgress>;
}

export type ViewState =
    | { name: 'home' }
    | { name: 'subject'; subjectId: string }
    | { name: 'quiz'; chapterId: string; subjectId: string }
    | { name: 'result'; chapterId: string; subjectId: string };
