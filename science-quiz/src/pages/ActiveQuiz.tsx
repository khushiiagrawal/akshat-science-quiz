import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useQuiz } from '../context/QuizContext';
import type { ViewState, Question } from '../data/types';
import { ChevronLeft, ChevronRight, Send } from 'lucide-react';

interface Props {
    chapterId: string;
    subjectId: string;
    onNavigate: (v: ViewState) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

// ── Question group types ────────────────────────────────────────────────────
type QuestionGroup =
    | { kind: 'mcq'; question: Question }
    | { kind: 'assertion'; question: Question }
    | { kind: 'case_study'; passage: string; questions: Question[] };

function buildGroups(questions: Question[]): QuestionGroup[] {
    const groups: QuestionGroup[] = [];
    let i = 0;
    while (i < questions.length) {
        const q = questions[i];
        if (q.type === 'case_study' && q.passage) {
            // Collect all consecutive case study questions with the same passage
            const passageQuestions: Question[] = [q];
            let j = i + 1;
            while (j < questions.length && questions[j].type === 'case_study' && questions[j].passage === q.passage) {
                passageQuestions.push(questions[j]);
                j++;
            }
            groups.push({ kind: 'case_study', passage: q.passage, questions: passageQuestions });
            i = j;
        } else if (q.type === 'assertion') {
            groups.push({ kind: 'assertion', question: q });
            i++;
        } else {
            groups.push({ kind: 'mcq', question: q });
            i++;
        }
    }
    return groups;
}

// ── Styles ──────────────────────────────────────────────────────────────────
const sectionHeadingStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontWeight: 800,
    fontSize: '0.85rem',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    marginBottom: '0.75rem',
};

// ── Option button for a single question ────────────────────────────────────
function OptionButton({ opt, idx, chosen, onSelect }: {
    opt: string; idx: number; chosen: boolean; onSelect: () => void;
}) {
    return (
        <button
            onClick={onSelect}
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
                {OPTION_LABELS[idx]}
            </span>
            <span className="leading-snug flex-1 text-base" style={{ color: 'var(--text)' }}>{opt}</span>
        </button>
    );
}

// ── Case Study Group ────────────────────────────────────────────────────────
function CaseStudyGroupCard({ group, answers, onSelect }: {
    group: Extract<QuestionGroup, { kind: 'case_study' }>;
    answers: Record<string, number | null>;
    onSelect: (qId: string, idx: number) => void;
}) {
    const romanNumerals = ['(i)', '(ii)', '(iii)', '(iv)', '(v)', '(vi)', '(vii)', '(viii)'];

    return (
        <div className="card p-4 space-y-4">
            {/* Heading */}
            <div style={{ ...sectionHeadingStyle, color: '#0891b2' }}>
                <span>📖</span>
                <span>Case Study Questions</span>
            </div>

            {/* Passage */}
            <div className="rounded-xl p-4 text-sm leading-relaxed"
                style={{ background: 'rgba(8,145,178,0.08)', border: '1px solid rgba(8,145,178,0.2)', color: 'var(--text)' }}>
                {group.passage}
            </div>

            {/* Sub-questions */}
            <div className="space-y-5">
                {group.questions.map((q, qi) => {
                    const chosen = answers[q.id] ?? null;
                    return (
                        <div key={q.id} className="space-y-2">
                            {/* Sub-question text */}
                            <p className="font-semibold text-base leading-snug" style={{ color: 'var(--text)' }}>
                                <span style={{ color: '#0891b2', marginRight: 6 }}>{romanNumerals[qi] ?? `(${qi + 1})`}</span>
                                {q.text}
                            </p>
                            {/* Options */}
                            <div className="space-y-1.5 pl-5">
                                {q.options.map((opt, i) => (
                                    <OptionButton
                                        key={i}
                                        opt={opt}
                                        idx={i}
                                        chosen={chosen === i}
                                        onSelect={() => onSelect(q.id, i)}
                                    />
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ── Assertion Reasoning Group ───────────────────────────────────────────────
function AssertionGroupCard({ group, answers, onSelect }: {
    group: Extract<QuestionGroup, { kind: 'assertion' }>;
    answers: Record<string, number | null>;
    onSelect: (qId: string, idx: number) => void;
}) {
    const q = group.question;
    const chosen = answers[q.id] ?? null;

    return (
        <div className="card p-4 space-y-4">
            {/* Heading */}
            <div style={{ ...sectionHeadingStyle, color: '#8b5cf6' }}>
                <span>🧠</span>
                <span>Assertion Reasoning</span>
            </div>

            {/* Assertion block */}
            <div className="rounded-xl p-3 text-sm"
                style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)' }}>
                <span className="font-bold text-xs uppercase tracking-wide" style={{ color: '#8b5cf6' }}>Assertion (A)</span>
                <p className="mt-1 text-base leading-relaxed" style={{ color: 'var(--text)' }}>{q.assertionText}</p>
            </div>

            {/* Reason block */}
            <div className="rounded-xl p-3 text-sm"
                style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)' }}>
                <span className="font-bold text-xs uppercase tracking-wide" style={{ color: '#0891b2' }}>Reason (R)</span>
                <p className="mt-1 text-base leading-relaxed" style={{ color: 'var(--text)' }}>{q.reasonText}</p>
            </div>

            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Choose the correct statement about Assertion (A) and Reason (R):
            </p>

            {/* Options */}
            <div className="space-y-2">
                {q.options.map((opt, i) => (
                    <OptionButton
                        key={i}
                        opt={opt}
                        idx={i}
                        chosen={chosen === i}
                        onSelect={() => onSelect(q.id, i)}
                    />
                ))}
            </div>
        </div>
    );
}

// ── MCQ Card ────────────────────────────────────────────────────────────────
function MCQCard({ group, groupIdx, totalGroups, answers, onSelect }: {
    group: Extract<QuestionGroup, { kind: 'mcq' }>;
    groupIdx: number;
    totalGroups: number;
    answers: Record<string, number | null>;
    onSelect: (qId: string, idx: number) => void;
}) {
    const q = group.question;
    const chosen = answers[q.id] ?? null;

    return (
        <div className="card p-4 space-y-4">
            {/* Header */}
            <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                    Q {groupIdx + 1} / {totalGroups}
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(79,159,255,0.15)', color: 'var(--accent)' }}>
                    MCQ
                </span>
            </div>

            <p className="text-base font-medium leading-relaxed" style={{ color: 'var(--text)' }}>{q.text}</p>

            <div className="space-y-2">
                {q.options.map((opt, i) => (
                    <OptionButton
                        key={i}
                        opt={opt}
                        idx={i}
                        chosen={chosen === i}
                        onSelect={() => onSelect(q.id, i)}
                    />
                ))}
            </div>
        </div>
    );
}

// ── Main Component ───────────────────────────────────────────────────────────
export default function ActiveQuiz({ chapterId, subjectId, onNavigate }: Props) {
    const { state, subjects, saveAnswer, updateTime, submitQuiz } = useQuiz();

    const chapter = subjects.flatMap(s => s.chapters).find(c => c.id === chapterId);
    const groups = useMemo(() => buildGroups(chapter?.questions ?? []), [chapter]);

    const [currentGroup, setCurrentGroup] = useState(0);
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

    const handleSelect = useCallback((qId: string, idx: number) => {
        saveAnswer(chapterId, qId, idx);
    }, [chapterId, saveAnswer]);

    const handleSubmit = () => {
        if (!chapter) return;
        updateTime(chapterId, timeMs);
        submitQuiz(chapterId);
        onNavigate({ name: 'result', chapterId, subjectId });
    };

    if (!chapter) return <div>Chapter not found</div>;

    const fmt = (ms: number) => {
        const s = Math.floor(ms / 1000);
        return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    };

    const totalQuestions = chapter.questions.length;
    const answeredCount = Object.values(answers).filter(v => v !== null && v !== undefined).length;

    // For question palette — map each question to its group index
    const questionToGroup: Record<string, number> = {};
    groups.forEach((g, gi) => {
        if (g.kind === 'case_study') g.questions.forEach(q => { questionToGroup[q.id] = gi; });
        else questionToGroup[g.question.id] = gi;
    });

    const group = groups[currentGroup];

    return (
        <div className="fade-in space-y-3">
            {/* Top bar */}
            <div className="card p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <div className="font-bold text-sm leading-tight" style={{ color: 'var(--text)' }}>
                        {chapter.title}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {answeredCount}/{totalQuestions} answered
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
                            const isCurrentGroup = questionToGroup[qp.id] === currentGroup;
                            return (
                                <button key={qp.id}
                                    onClick={() => { setCurrentGroup(questionToGroup[qp.id]); setShowPalette(false); }}
                                    className="w-8 h-8 rounded-md text-xs font-semibold transition-all hover:scale-110"
                                    style={{
                                        background: isCurrentGroup ? 'var(--accent)' : isAnswered ? '#10b981' : 'var(--border)',
                                        color: (isAnswered || isCurrentGroup) ? 'white' : 'var(--text-muted)',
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
                <div className="progress-fill" style={{ width: `${((currentGroup + 1) / groups.length) * 100}%` }} />
            </div>

            {/* Group counter badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                    Section {currentGroup + 1} / {groups.length}
                </span>
            </div>

            {/* Render the current group */}
            {group.kind === 'case_study' && (
                <CaseStudyGroupCard group={group} answers={answers} onSelect={handleSelect} />
            )}
            {group.kind === 'assertion' && (
                <AssertionGroupCard group={group} answers={answers} onSelect={handleSelect} />
            )}
            {group.kind === 'mcq' && (
                <MCQCard group={group} groupIdx={currentGroup} totalGroups={groups.length} answers={answers} onSelect={handleSelect} />
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between gap-2">
                <button className="btn-outline" disabled={currentGroup === 0}
                    onClick={() => setCurrentGroup(g => g - 1)}
                    style={{ opacity: currentGroup === 0 ? 0.4 : 1 }}>
                    <ChevronLeft size={14} /> Prev
                </button>
                {currentGroup < groups.length - 1 ? (
                    <button className="btn-primary" onClick={() => setCurrentGroup(g => g + 1)}>
                        Next <ChevronRight size={14} />
                    </button>
                ) : (
                    <button className="btn-primary" style={{ background: '#10b981' }} onClick={handleSubmit}>
                        Submit Quiz <Send size={13} />
                    </button>
                )}
            </div>

            {/* Early submit */}
            {answeredCount > 0 && currentGroup < groups.length - 1 && (
                <button className="w-full text-sm font-semibold py-2.5 rounded-xl"
                    style={{ background: '#10b981', color: 'white' }} onClick={handleSubmit}>
                    Submit Quiz ({answeredCount}/{totalQuestions} answered)
                </button>
            )}
        </div>
    );
}
