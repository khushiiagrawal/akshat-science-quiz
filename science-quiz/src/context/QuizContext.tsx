import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { QuizState, Subject } from '../data/types';
import chaptersData from '../data/chapters.json';

const STORAGE_KEY = 'class10_science_progress';

const defaultState: QuizState = { chaptersData: {} };

interface QuizContextValue {
    state: QuizState;
    subjects: Subject[];
    saveAnswer: (chapterId: string, questionId: string, optionIndex: number | null) => void;
    updateTime: (chapterId: string, ms: number) => void;
    submitQuiz: (chapterId: string) => void;
    resetQuiz: (chapterId: string, mode?: 'all' | 'wrong') => void;
}

const QuizContext = createContext<QuizContextValue | null>(null);

export function useQuiz() {
    const ctx = useContext(QuizContext);
    if (!ctx) throw new Error('useQuiz must be inside QuizProvider');
    return ctx;
}

export function QuizProvider({ children }: { children: ReactNode }) {
    const subjects = chaptersData as Subject[];

    const [state, setState] = useState<QuizState>(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? (JSON.parse(raw) as QuizState) : defaultState;
        } catch {
            return defaultState;
        }
    });

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }, [state]);

    const getChapterQuestions = (chapterId: string) =>
        subjects.flatMap(s => s.chapters).find(c => c.id === chapterId)?.questions ?? [];

    const saveAnswer = (chapterId: string, questionId: string, optionIndex: number | null) => {
        setState(prev => {
            const existing = prev.chaptersData[chapterId];
            const newAnswers = { ...(existing?.answers ?? {}), [questionId]: optionIndex };
            const questions = getChapterQuestions(chapterId);
            const answered = Object.values(newAnswers).filter(v => v !== null).length;
            return {
                ...prev,
                chaptersData: {
                    ...prev.chaptersData,
                    [chapterId]: {
                        status: answered === questions.length ? 'In progress' : 'In progress',
                        answers: newAnswers,
                        timeTakenMs: existing?.timeTakenMs ?? 0,
                        score: existing?.score ?? 0,
                        accuracy: existing?.accuracy ?? 0,
                        completedAt: existing?.completedAt,
                    }
                }
            };
        });
    };

    const updateTime = (chapterId: string, ms: number) => {
        setState(prev => {
            const existing = prev.chaptersData[chapterId];
            if (!existing) return prev;
            return {
                ...prev,
                chaptersData: {
                    ...prev.chaptersData,
                    [chapterId]: { ...existing, timeTakenMs: ms }
                }
            };
        });
    };

    const submitQuiz = (chapterId: string) => {
        setState(prev => {
            const existing = prev.chaptersData[chapterId];
            const answers = existing?.answers ?? {};
            const questions = getChapterQuestions(chapterId);
            const score = questions.filter(q => answers[q.id] === q.correctOptionIndex).length;
            const accuracy = questions.length > 0 ? (score / questions.length) * 100 : 0;
            return {
                ...prev,
                chaptersData: {
                    ...prev.chaptersData,
                    [chapterId]: {
                        ...existing,
                        status: 'Completed',
                        score,
                        accuracy,
                        completedAt: new Date().toISOString(),
                        answers,
                        timeTakenMs: existing?.timeTakenMs ?? 0,
                    }
                }
            };
        });
    };

    const resetQuiz = (chapterId: string, mode: 'all' | 'wrong' = 'all') => {
        setState(prev => {
            const existing = prev.chaptersData[chapterId];
            const questions = getChapterQuestions(chapterId);

            let newAnswers: Record<string, number | null> = {};

            if (mode === 'wrong' && existing) {
                // Keep correct answers, reset wrong/skipped
                questions.forEach(q => {
                    const ua = existing.answers[q.id];
                    if (ua !== null && ua !== undefined && ua === q.correctOptionIndex) {
                        newAnswers[q.id] = ua; // keep correct
                    }
                    // wrong/skipped will be re-attempted
                });
            }

            return {
                ...prev,
                chaptersData: {
                    ...prev.chaptersData,
                    [chapterId]: {
                        status: 'In progress',
                        answers: newAnswers,
                        timeTakenMs: 0,
                        score: 0,
                        accuracy: 0,
                    }
                }
            };
        });
    };

    return (
        <QuizContext.Provider value={{ state, subjects, saveAnswer, updateTime, submitQuiz, resetQuiz }}>
            {children}
        </QuizContext.Provider>
    );
}
