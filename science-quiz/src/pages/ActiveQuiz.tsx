import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuiz } from '../context/QuizContext';
import type { ViewState, Question } from '../data/types';
import { ChevronLeft, ChevronRight, Send } from 'lucide-react';

interface Props {
    chapterId: string;
    subjectId: string;
    onNavigate: (v: ViewState) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

// ── Section label badges ────────────────────────────────────────────────────
const TYPE_BADGE: Record<string, { label: string; color: string }> = {
    mcq: { label: 'MCQ', color: 'var(--accent)' },
    assertion: { label: 'Assertion & Reason', color: '#8b5cf6' },
    case_study: { label: 'Case Study', color: '#0891b2' },
};

// ── Assertion-Reason question card ──────────────────────────────────────────
function AssertionCard({ q }: { q: Question }) {
    return (
        <div className="space-y-2 mb-4">
            <div className="rounded-xl p-3 text-sm"
                style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)' }}>
                <span className="font-bold text-xs uppercase tracking-wide" style={{ color: '#8b5cf6' }}>Assertion (A)</span>
                <p className="mt-1" style={{ color: 'var(--text)' }}>{q.assertionText}</p>
            </div>
            <div className="rounded-xl p-3 text-sm"
                style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)' }}>
                <span className="font-bold text-xs uppercase tracking-wide" style={{ color: '#0891b2' }}>Reason (R)</span>
                <p className="mt-1" style={{ color: 'var(--text)' }}>{q.reasonText}</p>
            </div>
        </div>
    );
}

// ── Case Study passage card ──────────────────────────────────────────────────
function PassageCard({ passage }: { passage: string }) {
    const [expanded, setExpanded] = useState(false);
    const isLong = passage.length > 300;
    const shown = isLong && !expanded ? passage.slice(0, 300) + '…' : passage;
    return (
        <div className="rounded-xl p-3 mb-4 text-sm"
            style={{ background: 'rgba(8,145,178,0.08)', border: '1px solid rgba(8,145,178,0.2)' }}>
            <span className="font-bold text-xs uppercase tracking-wide" style={{ color: '#0891b2' }}>📖 Case Study Passage</span>
            <p className="mt-1 leading-relaxed" style={{ color: 'var(--text)' }}>{shown}</p>
            {isLong && (
                <button className="text-xs font-semibold mt-1" style={{ color: '#0891b2' }}
                    onClick={() => setExpanded(e => !e)}>
                    {expanded ? 'Show less ▲' : 'Read more ▼'}
                </button>
            )}
        </div>
    );
}

export default function ActiveQuiz({ chapterId, subjectId, onNavigate }: Props) {
    const { state, subjects, saveAnswer, updateTime, submitQuiz } = useQuiz();

    const chapter = subjects.flatMap(s => s.chapters).find(c => c.id === chapterId);
    const [current, setCurrent] = useState(0);
    const [showPalette, setShowPalette] = useState(false);
    const [timeMs, setTimeMs] = useState(state.chaptersData[chapterId]?.timeTakenMs ?? 0);
    const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

    const prog = state.chaptersData[chapterId];
    const answers = prog?.answers ?? {};

    // Timer
    useEffect(() => {
        timerRef.current = setInterval(() => setTimeMs(t => t + 1000), 1000);
        return () => clearInterval(timerRef.current);
    }, []);

    useEffect(() => {
        const t = setInterval(() => updateTime(chapterId, timeMs), 5000);
        return () => clearInterval(t);
    }, [chapterId, timeMs, updateTime]);

    const handleSelect = useCallback((idx: number) => {
        if (!chapter) return;
        saveAnswer(chapterId, chapter.questions[current].id, idx);
    }, [chapter, chapterId, current, saveAnswer]);

    const handleSubmit = () => {
        if (!chapter) return;
        updateTime(chapterId, timeMs);
        submitQuiz(chapterId);
        onNavigate({ name: 'result', chapterId, subjectId });
    };

    if (!chapter) return <div>Chapter not found</div>;

    const q = chapter.questions[current];
    const selectedIdx = answers[q.id] ?? null;
    const answeredCount = Object.values(answers).filter(v => v !== null).length;
    const badge = TYPE_BADGE[q.type] ?? TYPE_BADGE.mcq;

    const fmt = (ms: number) => {
        const s = Math.floor(ms / 1000);
        return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    };

    // Detect if next question has the same passage (to avoid re-showing it)
    const prevQ = current > 0 ? chapter.questions[current - 1] : null;
    const showPassage = q.type === 'case_study' && q.passage &&
        (!prevQ || prevQ.type !== 'case_study' || prevQ.passage !== q.passage);

    return (
        <div className="fade-in space-y-3">
            {/* Top bar */}
            <div className="card p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <div className="font-bold text-sm leading-tight" style={{ color: 'var(--text)' }}>
                        {chapter.title}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {answeredCount}/{chapter.questions.length} answered
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-sm font-mono" style={{ color: 'var(--accent)' }}>⏱ {fmt(timeMs)}</span>
                    <button
                        className="text-xs px-2.5 py-1.5 rounded-lg font-medium"
                        style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                        onClick={() => setShowPalette(s => !s)}
                    >
                        {showPalette ? 'Hide Grid' : 'Grid'}
                    </button>
                </div>
            </div>

            {/* Question Palette */}
            {showPalette && (
                <div className="card p-3">
                    <div className="flex gap-2 text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm inline-block" style={{ background: '#10b981' }} /> Answered</span>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm inline-block" style={{ background: 'var(--accent)' }} /> Current</span>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm inline-block" style={{ background: 'var(--border)' }} /> Pending</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {chapter.questions.map((qp, i) => {
                            const ans = answers[qp.id];
                            const isAnswered = ans !== null && ans !== undefined;
                            return (
                                <button key={qp.id} onClick={() => { setCurrent(i); setShowPalette(false); }}
                                    className="w-8 h-8 rounded-md text-xs font-semibold transition-all hover:scale-110"
                                    style={{
                                        background: i === current ? 'var(--accent)' : isAnswered ? '#10b981' : 'var(--border)',
                                        color: (isAnswered || i === current) ? 'white' : 'var(--text-muted)',
                                    }}
                                >
                                    {i + 1}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Progress bar */}
            <div className="progress-bar" style={{ height: '0.3rem' }}>
                <div className="progress-fill" style={{ width: `${((current + 1) / chapter.questions.length) * 100}%` }} />
            </div>

            {/* Question card */}
            <div className="card p-4">
                {/* Header row */}
                <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                            style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                            Q {current + 1} / {chapter.questions.length}
                        </span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                            style={{ background: `${badge.color}20`, color: badge.color }}>
                            {badge.label}
                        </span>
                    </div>
                </div>

                {/* Case study passage */}
                {showPassage && q.passage && <PassageCard passage={q.passage} />}

                {/* Assertion-reason display */}
                {q.type === 'assertion' ? (
                    <>
                        <AssertionCard q={q} />
                        <p className="text-xs font-medium mb-3" style={{ color: 'var(--text-muted)' }}>
                            Choose the correct statement about Assertion (A) and Reason (R):
                        </p>
                    </>
                ) : (
                    <p className="text-base font-medium leading-relaxed mb-4" style={{ color: 'var(--text)' }}>
                        {q.text}
                    </p>
                )}

                {/* Options */}
                <div className="space-y-2">
                    {q.options.map((opt, i) => {
                        const chosen = selectedIdx === i;
                        return (
                            <button key={i} onClick={() => handleSelect(i)}
                                className="w-full text-left px-3 py-2.5 rounded-xl border-2 transition-all flex items-start gap-2.5 hover:scale-[1.01] active:scale-100"
                                style={{
                                    borderColor: chosen ? 'var(--accent)' : 'var(--border)',
                                    background: chosen ? 'var(--accent-light)' : 'var(--card)',
                                }}
                            >
                                <span className="flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs font-bold mt-0.5"
                                    style={{
                                        borderColor: chosen ? 'var(--accent)' : 'var(--border)',
                                        background: chosen ? 'var(--accent)' : 'transparent',
                                        color: chosen ? 'white' : 'var(--text-muted)',
                                    }}>
                                    {OPTION_LABELS[i]}
                                </span>
                                <span className="leading-snug flex-1 text-base" style={{ color: 'var(--text)' }}>{opt}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between gap-2">
                <button className="btn-outline" disabled={current === 0}
                    onClick={() => setCurrent(c => c - 1)}
                    style={{ opacity: current === 0 ? 0.4 : 1 }}>
                    <ChevronLeft size={14} /> Prev
                </button>
                {current < chapter.questions.length - 1 ? (
                    <button className="btn-primary" onClick={() => setCurrent(c => c + 1)}>
                        Next <ChevronRight size={14} />
                    </button>
                ) : (
                    <button className="btn-primary" style={{ background: '#10b981' }} onClick={handleSubmit}>
                        Submit Quiz <Send size={13} />
                    </button>
                )}
            </div>

            {/* Early submit */}
            {answeredCount > 0 && current < chapter.questions.length - 1 && (
                <button className="w-full text-sm font-semibold py-2.5 rounded-xl"
                    style={{ background: '#10b981', color: 'white' }} onClick={handleSubmit}>
                    Submit Quiz ({answeredCount}/{chapter.questions.length} answered)
                </button>
            )}
        </div>
    );
}
