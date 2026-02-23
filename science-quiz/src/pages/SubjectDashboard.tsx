import { useMemo } from 'react';
import { useQuiz } from '../context/QuizContext';
import type { ViewState } from '../data/types';
import { CheckCircle, Circle, PlayCircle } from 'lucide-react';

interface Props {
    subjectId: string;
    onNavigate: (v: ViewState) => void;
}

const STATUS_COLORS: Record<string, string> = {
    'Completed': '#10b981',
    'In progress': '#f59e0b',
    'Not started': 'var(--text-muted)',
};

export default function SubjectDashboard({ subjectId, onNavigate }: Props) {
    const { state, subjects } = useQuiz();
    const subject = subjects.find(s => s.id === subjectId);

    const subjectStats = useMemo(() => {
        if (!subject) return null;
        const done = subject.chapters.filter(c => state.chaptersData[c.id]?.status === 'Completed');
        const totalScore = done.reduce((s, c) => s + (state.chaptersData[c.id]?.score ?? 0), 0);
        const totalQ = done.reduce((s, c) => s + c.questions.length, 0);
        const accuracy = totalQ > 0 ? Math.round((totalScore / totalQ) * 100) : 0;
        return { done: done.length, total: subject.chapters.length, accuracy };
    }, [state, subject]);

    if (!subject) return <div>Subject not found</div>;

    return (
        <div className="space-y-6 fade-in">
            {/* Subject Header */}
            <div className="card p-6">
                <h1 className="text-xl font-bold mb-1" style={{ color: 'var(--text)' }}>{subject.name}</h1>
                <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
                    {subjectStats!.done} of {subjectStats!.total} chapters completed
                </p>
                <div className="flex items-center gap-3">
                    <div className="flex-1 progress-bar">
                        <div className="progress-fill" style={{ width: `${subjectStats!.done / subjectStats!.total * 100}%` }} />
                    </div>
                    <span className="text-sm font-bold" style={{ color: 'var(--accent)' }}>
                        {subjectStats!.accuracy}% accuracy
                    </span>
                </div>
            </div>

            {/* Chapter list */}
            <div className="space-y-3">
                {subject.chapters.map((ch, idx) => {
                    const prog = state.chaptersData[ch.id];
                    const status = prog?.status ?? 'Not started';
                    const attempted = prog?.answers ? Object.values(prog.answers).filter(v => v !== null).length : 0;

                    return (
                        <div key={ch.id} className="card p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                            {/* Chapter info */}
                            <div className="flex items-start gap-3 flex-1">
                                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0"
                                    style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                                    {idx + 1}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="font-semibold text-sm leading-tight mb-0.5" style={{ color: 'var(--text)' }}>
                                        Ch. {ch.chapterNum} — {ch.title}
                                    </div>
                                    <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                                        <span>{ch.questions.length} questions</span>
                                        {status !== 'Not started' && (
                                            <span style={{ color: STATUS_COLORS[status] }}>
                                                {status === 'Completed'
                                                    ? `✓ ${prog!.score}/${ch.questions.length} • ${Math.round(prog!.accuracy)}%`
                                                    : `${attempted}/${ch.questions.length} attempted`}
                                            </span>
                                        )}
                                    </div>
                                    {status === 'Completed' && (
                                        <div className="mt-1.5 progress-bar" style={{ height: '0.3rem' }}>
                                            <div className="progress-fill" style={{ width: `${prog!.accuracy}%` }} />
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Action buttons */}
                            <div className="flex gap-2 flex-shrink-0">
                                {status === 'Not started' && (
                                    <button
                                        className="btn-primary text-xs"
                                        onClick={() => onNavigate({ name: 'quiz', chapterId: ch.id, subjectId })}
                                    >
                                        <PlayCircle size={13} /> Start
                                    </button>
                                )}
                                {status === 'In progress' && (
                                    <>
                                        <button
                                            className="btn-primary text-xs"
                                            onClick={() => onNavigate({ name: 'quiz', chapterId: ch.id, subjectId })}
                                        >
                                            <Circle size={13} /> Resume
                                        </button>
                                        <button
                                            className="btn-outline text-xs"
                                            onClick={() => onNavigate({ name: 'quiz', chapterId: ch.id, subjectId })}
                                        >
                                            Restart
                                        </button>
                                    </>
                                )}
                                {status === 'Completed' && (
                                    <>
                                        <button
                                            className="btn-outline text-xs"
                                            onClick={() => onNavigate({ name: 'result', chapterId: ch.id, subjectId })}
                                        >
                                            <CheckCircle size={13} /> Results
                                        </button>
                                        <button
                                            className="btn-primary text-xs"
                                            onClick={() => onNavigate({ name: 'quiz', chapterId: ch.id, subjectId })}
                                        >
                                            Retake
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
