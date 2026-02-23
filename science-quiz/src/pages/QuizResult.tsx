import { useState } from 'react';
import { useQuiz } from '../context/QuizContext';
import type { ViewState, Question } from '../data/types';
import { CheckCircle, XCircle, ChevronDown, ChevronUp, RefreshCw, Zap } from 'lucide-react';

interface Props {
    chapterId: string;
    subjectId: string;
    onNavigate: (v: ViewState) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

const TYPE_BADGE: Record<string, { label: string; color: string }> = {
    mcq: { label: 'MCQ', color: 'var(--accent)' },
    assertion: { label: 'Assertion & Reason', color: '#8b5cf6' },
    case_study: { label: 'Case Study', color: '#0891b2' },
};

function QuestionReviewItem({
    q, idx, userAnswer, expanded, onToggle,
}: {
    q: Question; idx: number; userAnswer: number | null | undefined;
    expanded: boolean; onToggle: () => void;
}) {
    const isCorrect = userAnswer === q.correctOptionIndex;
    const isSkipped = userAnswer === null || userAnswer === undefined;
    const badge = TYPE_BADGE[q.type] ?? TYPE_BADGE.mcq;

    // Compact summary of user's answer for collapsed state
    const answerSummary = isSkipped
        ? 'Skipped'
        : isCorrect
            ? `✓ ${OPTION_LABELS[userAnswer]} — Correct`
            : `✗ ${OPTION_LABELS[userAnswer as number]} — Wrong (Correct: ${OPTION_LABELS[q.correctOptionIndex]})`;

    const summaryColor = isSkipped
        ? 'var(--text-muted)'
        : isCorrect ? '#16a34a' : '#dc2626';

    return (
        <div className="card overflow-hidden">
            <button className="w-full p-4 flex items-start gap-3 text-left" onClick={onToggle}>
                {/* Status icon */}
                <div className="flex-shrink-0 mt-0.5">
                    {isSkipped
                        ? <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs"
                            style={{ borderColor: 'var(--text-muted)', color: 'var(--text-muted)' }}>—</div>
                        : isCorrect
                            ? <CheckCircle size={18} color="#16a34a" />
                            : <XCircle size={18} color="#dc2626" />}
                </div>

                {/* Summary */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Q.{idx + 1}</span>
                        <span className="text-xs px-1.5 py-0.5 rounded-full font-semibold"
                            style={{ background: `${badge.color}20`, color: badge.color }}>
                            {badge.label}
                        </span>
                    </div>
                    <p className="text-base leading-snug" style={{ color: 'var(--text)' }}>
                        {q.type === 'assertion'
                            ? `A: ${q.assertionText?.slice(0, 60)}${(q.assertionText?.length ?? 0) > 60 ? '…' : ''}`
                            : q.text.length > 80 && !expanded ? q.text.slice(0, 80) + '…' : !expanded ? q.text : q.text}
                    </p>
                    {!expanded && (
                        <p className="text-xs mt-0.5 font-medium" style={{ color: summaryColor }}>{answerSummary}</p>
                    )}
                </div>

                <div className="flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
                    {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </div>
            </button>

            {/* Expanded: full question + all options colored */}
            {expanded && (
                <div className="px-4 pb-4 space-y-3 border-t" style={{ borderColor: 'var(--border)' }}>
                    {/* Passage (case study) */}
                    {q.type === 'case_study' && q.passage && (
                        <div className="mt-3 rounded-xl p-3 text-xs leading-relaxed"
                            style={{ background: 'rgba(8,145,178,0.08)', border: '1px solid rgba(8,145,178,0.2)', color: 'var(--text)' }}>
                            <span className="font-bold uppercase tracking-wide text-xs" style={{ color: '#0891b2' }}>📖 Passage</span>
                            <p className="mt-1">{q.passage}</p>
                        </div>
                    )}

                    {/* Assertion / Reason */}
                    {q.type === 'assertion' && (
                        <div className="mt-3 space-y-2">
                            <div className="rounded-xl p-3 text-sm"
                                style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)' }}>
                                <span className="font-bold text-xs uppercase" style={{ color: '#8b5cf6' }}>Assertion (A)</span>
                                <p className="mt-1" style={{ color: 'var(--text)' }}>{q.assertionText}</p>
                            </div>
                            <div className="rounded-xl p-3 text-sm"
                                style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)' }}>
                                <span className="font-bold text-xs uppercase" style={{ color: '#0891b2' }}>Reason (R)</span>
                                <p className="mt-1" style={{ color: 'var(--text)' }}>{q.reasonText}</p>
                            </div>
                        </div>
                    )}

                    {/* Full question text for MCQ and case study */}
                    {q.type !== 'assertion' && (
                        <p className="text-base font-medium mt-3 leading-relaxed" style={{ color: 'var(--text)' }}>{q.text}</p>
                    )}

                    {/* Options */}
                    <div className="space-y-1.5">
                        {q.options.map((opt, i) => {
                            const isCorrectOpt = i === q.correctOptionIndex;
                            const isUserOpt = i === userAnswer;
                            const isBothCorrectAndUser = isCorrectOpt && isUserOpt;

                            let borderColor = 'var(--border)';
                            let bgColor = 'var(--card)';
                            let labelText = '';
                            let labelColor = '';

                            if (isCorrectOpt) {
                                borderColor = '#16a34a';
                                bgColor = 'rgba(16,185,129,0.12)';
                                labelText = isBothCorrectAndUser ? '✓ Your answer' : '✓ Correct';
                                labelColor = '#16a34a';
                            }
                            if (isUserOpt && !isCorrectOpt) {
                                borderColor = '#dc2626';
                                bgColor = 'rgba(239,68,68,0.1)';
                                labelText = '✗ Your answer';
                                labelColor = '#dc2626';
                            }

                            return (
                                <div key={i} className="flex items-start gap-2 rounded-lg px-3 py-2 text-sm border"
                                    style={{ background: bgColor, borderColor }}>
                                    <span className="flex-shrink-0 w-5 h-5 rounded-full border flex items-center justify-center text-xs font-bold"
                                        style={{ borderColor }}>
                                        {OPTION_LABELS[i]}
                                    </span>
                                    <span className="leading-snug flex-1 text-base" style={{ color: 'var(--text)' }}>{opt}</span>
                                    {labelText && (
                                        <span className="text-xs font-semibold flex-shrink-0" style={{ color: labelColor }}>{labelText}</span>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Explanation */}
                    {q.explanation && (
                        <div className="rounded-xl p-3 text-sm"
                            style={{ background: 'var(--accent-light)' }}>
                            <span className="font-semibold" style={{ color: 'var(--accent)' }}>💡 Explanation: </span>
                            <span style={{ color: 'var(--text)', fontSize: '0.95rem' }}>{q.explanation}</span>
                        </div>
                    )}

                    {isSkipped && (
                        <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>You skipped this question.</p>
                    )}
                </div>
            )}
        </div>
    );
}

export default function QuizResult({ chapterId, subjectId, onNavigate }: Props) {
    const { state, subjects, resetQuiz } = useQuiz();
    const [expandedQ, setExpandedQ] = useState<string | null>(null);
    const [filter, setFilter] = useState<'all' | 'wrong' | 'correct'>('all');

    const chapter = subjects.flatMap(s => s.chapters).find(c => c.id === chapterId);
    const prog = state.chaptersData[chapterId];
    const answers = prog?.answers ?? {};

    if (!chapter || !prog) return <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>No result data found</div>;

    const total = chapter.questions.length;
    const score = prog.score;
    const accuracy = Math.round(prog.accuracy);

    const fmt = (ms: number) => {
        const s = Math.floor(ms / 1000);
        return `${Math.floor(s / 60)}m ${s % 60}s`;
    };

    const wrongCount = chapter.questions.filter(q => {
        const ua = answers[q.id];
        return ua !== null && ua !== undefined && ua !== q.correctOptionIndex;
    }).length;
    const skipped = chapter.questions.filter(q => answers[q.id] === null || answers[q.id] === undefined).length;

    const filteredQuestions = chapter.questions.filter(q => {
        const ua = answers[q.id];
        if (filter === 'wrong') return ua !== q.correctOptionIndex;
        if (filter === 'correct') return ua === q.correctOptionIndex;
        return true;
    });

    return (
        <div className="fade-in space-y-4">
            {/* Score summary */}
            <div className="card p-5">
                <div className="text-center mb-4">
                    <div className="text-5xl font-bold mb-1"
                        style={{ color: accuracy >= 80 ? '#10b981' : accuracy >= 50 ? '#f59e0b' : '#ef4444' }}>
                        {accuracy}%
                    </div>
                    <div className="font-semibold text-base mb-0.5" style={{ color: 'var(--text)' }}>
                        {score} / {total} correct
                    </div>
                    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                        {accuracy >= 80 ? '🏆 Excellent work, Akshat!' :
                            accuracy >= 60 ? '👍 Good effort! Review the missed ones.' :
                                '📚 Keep practising — you\'re getting there!'}
                    </p>
                </div>

                <div className="progress-bar mb-4">
                    <div className="progress-fill" style={{ width: `${accuracy}%` }} />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center mb-4">
                    {[
                        { val: score, label: 'Correct', color: '#10b981' },
                        { val: wrongCount, label: 'Wrong', color: '#ef4444' },
                        { val: skipped, label: 'Skipped', color: 'var(--text-muted)' },
                    ].map(({ val, label, color }) => (
                        <div key={label} className="rounded-xl py-2.5" style={{ background: 'var(--accent-light)' }}>
                            <div className="font-bold text-xl" style={{ color }}>{val}</div>
                            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</div>
                        </div>
                    ))}
                </div>

                {prog.timeTakenMs > 0 && (
                    <p className="text-center text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
                        ⏱ Time taken: {fmt(prog.timeTakenMs)}
                    </p>
                )}

                <div className="flex gap-2">
                    <button className="btn-outline flex-1" onClick={() => { resetQuiz(chapterId); onNavigate({ name: 'quiz', chapterId, subjectId }); }}>
                        <RefreshCw size={13} /> Retake All
                    </button>
                    {wrongCount > 0 && (
                        <button className="btn-primary flex-1" style={{ background: '#ef4444' }}
                            onClick={() => { resetQuiz(chapterId, 'wrong'); onNavigate({ name: 'quiz', chapterId, subjectId }); }}>
                            <Zap size={13} /> Practice {wrongCount} Wrong
                        </button>
                    )}
                </div>
            </div>

            {/* Filter tabs + Review */}
            <div>
                <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                    <h2 className="font-bold text-sm" style={{ color: 'var(--text)' }}>Question Review</h2>
                    <div className="flex gap-1 rounded-lg p-0.5" style={{ background: 'var(--border)' }}>
                        {(['all', 'wrong', 'correct'] as const).map(f => (
                            <button key={f} onClick={() => setFilter(f)}
                                className="text-xs px-3 py-1 rounded-md font-semibold capitalize transition-all"
                                style={{
                                    background: filter === f ? 'var(--card)' : 'transparent',
                                    color: filter === f ? 'var(--accent)' : 'var(--text-muted)',
                                    boxShadow: filter === f ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                                }}>
                                {f} {f === 'all' ? `(${total})` : f === 'wrong' ? `(${wrongCount})` : `(${score})`}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-2">
                    {filteredQuestions.map((q) => (
                        <QuestionReviewItem
                            key={q.id}
                            q={q}
                            idx={chapter.questions.indexOf(q)}
                            userAnswer={answers[q.id] ?? null}
                            expanded={expandedQ === q.id}
                            onToggle={() => setExpandedQ(expandedQ === q.id ? null : q.id)}
                        />
                    ))}
                    {filteredQuestions.length === 0 && (
                        <div className="text-center py-6 text-sm" style={{ color: 'var(--text-muted)' }}>
                            No {filter} answers to show.
                        </div>
                    )}
                </div>
            </div>

            <button className="w-full btn-outline" onClick={() => onNavigate({ name: 'subject', subjectId })}>
                ← Back to {subjectId.charAt(0).toUpperCase() + subjectId.slice(1)}
            </button>
        </div>
    );
}
