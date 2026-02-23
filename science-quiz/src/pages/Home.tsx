import { useMemo, useRef } from 'react';
import { useQuiz } from '../context/QuizContext';
import type { ViewState } from '../data/types';

interface Props { onNavigate: (v: ViewState) => void; }

/* ─── Rank system ──────────────────────────────────────────────────────────── */
const RANKS = [
    { min: 0, label: 'Novice', icon: '🌱', color: '#6b7280', next: 'Explorer' },
    { min: 20, label: 'Explorer', icon: '🔭', color: '#3b82f6', next: 'Scientist' },
    { min: 40, label: 'Scientist', icon: '⚗️', color: '#8b5cf6', next: 'Expert' },
    { min: 60, label: 'Expert', icon: '🧪', color: '#06b6d4', next: 'Mastermind' },
    { min: 80, label: 'Mastermind', icon: '🏆', color: '#f59e0b', next: null },
];

function getRank(accuracy: number) {
    return [...RANKS].reverse().find(r => accuracy >= r.min) ?? RANKS[0];
}

/* ─── Progress ring SVG ────────────────────────────────────────────────────── */
function ProgressRing({ pct, color, size = 68 }: { pct: number; color: string; size?: number }) {
    const r = (size - 8) / 2;
    const circ = 2 * Math.PI * r;
    const dash = (pct / 100) * circ;
    return (
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none"
                stroke="rgba(255,255,255,0.1)" strokeWidth={6} />
            <circle cx={size / 2} cy={size / 2} r={r} fill="none"
                stroke={color} strokeWidth={6}
                strokeDasharray={`${dash} ${circ}`}
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0 0 6px ${color})`, transition: 'stroke-dasharray 0.8s ease' }} />
        </svg>
    );
}

/* ─── Floating particle (pure CSS no canvas) ───────────────────────────────── */
function Particles() {
    const items = [
        { x: '10%', y: '20%', e: '⚡', dur: '4s', delay: '0s', size: 20 },
        { x: '85%', y: '15%', e: '🔬', dur: '6s', delay: '1s', size: 22 },
        { x: '70%', y: '55%', e: '🧬', dur: '5s', delay: '0.5s', size: 18 },
        { x: '15%', y: '65%', e: '🌙', dur: '7s', delay: '2s', size: 16 },
        { x: '55%', y: '80%', e: '⭐', dur: '4.5s', delay: '1.5s', size: 14 },
        { x: '90%', y: '70%', e: '🧪', dur: '5.5s', delay: '0.8s', size: 20 },
        { x: '35%', y: '10%', e: '🔭', dur: '6s', delay: '2.5s', size: 18 },
        { x: '5%', y: '85%', e: '💥', dur: '3.5s', delay: '0.3s', size: 16 },
    ];
    return (
        <div className="pointer-events-none" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
            {items.map((p, i) => (
                <span key={i} style={{
                    position: 'absolute', left: p.x, top: p.y,
                    fontSize: p.size, opacity: 0.25,
                    animation: `float ${p.dur} ease-in-out infinite`,
                    animationDelay: p.delay,
                }}>{p.e}</span>
            ))}
            {/* Glowing orbs */}
            {[
                { x: '-10%', y: '-10%', c: '#4f9fff', s: 300 },
                { x: '80%', y: '60%', c: '#a855f7', s: 250 },
                { x: '40%', y: '85%', c: '#00d4ff', s: 200 },
            ].map((o, i) => (
                <div key={`orb-${i}`} style={{
                    position: 'absolute', left: o.x, top: o.y,
                    width: o.s, height: o.s,
                    borderRadius: '50%',
                    background: o.c,
                    filter: 'blur(80px)',
                    opacity: 0.12,
                    animation: `float-slow ${5 + i * 2}s ease-in-out infinite`,
                    animationDelay: `${i}s`,
                }} />
            ))}
        </div>
    );
}

/* ─── World card ───────────────────────────────────────────────────────────── */
const WORLDS = [
    {
        id: 'physics', name: 'Space Station', subject: 'Physics',
        emoji: '🚀', bg: 'linear-gradient(135deg,#0f1f4a 0%,#1a1040 100%)',
        color: '#4f9fff', glow: 'rgba(79,159,255,0.35)',
        particles: ['⚡', '🔌', '🧲', '💫'],
        lore: 'Electromagnetic fields • Light & Optics • Electric circuits',
    },
    {
        id: 'chemistry', name: 'Potion Lab', subject: 'Chemistry',
        emoji: '🧪', bg: 'linear-gradient(135deg,#2a0a3a 0%,#150a2a 100%)',
        color: '#a855f7', glow: 'rgba(168,85,247,0.35)',
        particles: ['⚗️', '💜', '🌫️', '✨'],
        lore: 'Acids & Metals • Reactions • Carbon bonds',
    },
    {
        id: 'biology', name: 'Bio Dome', subject: 'Biology',
        emoji: '🧬', bg: 'linear-gradient(135deg,#0a2a1a 0%,#0a1a10 100%)',
        color: '#10b981', glow: 'rgba(16,185,129,0.35)',
        particles: ['🌿', '🦠', '💚', '🌱'],
        lore: 'Life Processes • DNA & Evolution • Ecosystems',
    },
];

function WorldCard({ world, pct, done, total, onClick }: {
    world: typeof WORLDS[0]; pct: number; done: number; total: number; onClick: () => void;
}) {
    const cardRef = useRef<HTMLDivElement>(null);

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        const card = cardRef.current;
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width - 0.5) * 20;
        const y = ((e.clientY - rect.top) / rect.height - 0.5) * -20;
        card.style.transform = `perspective(800px) rotateX(${y}deg) rotateY(${x}deg) scale(1.03)`;
    };
    const handleMouseLeave = () => {
        if (cardRef.current)
            cardRef.current.style.transform = 'perspective(800px) rotateX(0) rotateY(0) scale(1)';
    };

    return (
        <div
            ref={cardRef}
            onClick={onClick}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="world-card relative overflow-hidden cursor-pointer select-none"
            style={{
                background: world.bg,
                border: `1.5px solid ${world.color}44`,
                borderRadius: '1.5rem',
                padding: '1.75rem',
                minHeight: '240px',
                transition: 'transform 0.25s ease, box-shadow 0.25s ease',
            }}
            onMouseEnter={e => {
                (e.currentTarget as HTMLDivElement).style.boxShadow = `0 0 40px ${world.glow}, 0 0 80px ${world.glow}40`;
                (e.currentTarget as HTMLDivElement).style.borderColor = `${world.color}88`;
            }}
        >
            {/* Floating particles inside */}
            {world.particles.map((p, i) => (
                <span key={i} style={{
                    position: 'absolute',
                    right: `${8 + i * 18}%`, top: `${10 + i * 15}%`,
                    fontSize: '1.2rem', opacity: 0.3,
                    animation: `float ${3 + i * 0.7}s ease-in-out infinite`,
                    animationDelay: `${i * 0.5}s`,
                }}>{p}</span>
            ))}

            {/* Glow ring behind emoji */}
            <div style={{
                position: 'absolute', top: -30, right: -30,
                width: 120, height: 120, borderRadius: '50%',
                background: world.color, filter: 'blur(50px)', opacity: 0.2,
            }} />

            {/* Content */}
            <div className="relative z-10">
                <div className="flex items-start justify-between mb-3">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-widest"
                            style={{ color: world.color, letterSpacing: '0.12em' }}>
                            {world.subject}
                        </span>
                        <h3 className="text-xl font-black mt-0.5" style={{ color: '#fff', fontFamily: 'Orbitron,monospace' }}>
                            {world.name}
                        </h3>
                    </div>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                        <ProgressRing pct={pct} color={world.color} size={64} />
                        <span style={{
                            position: 'absolute', inset: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '0.65rem', fontWeight: 700, color: world.color,
                        }}>{Math.round(pct)}%</span>
                    </div>
                </div>

                <p className="text-xs mb-4" style={{ color: 'rgba(255,255,255,0.45)', lineHeight: 1.5 }}>{world.lore}</p>

                <div className="flex items-center justify-between">
                    <span style={{
                        background: `${world.color}22`, color: world.color,
                        border: `1px solid ${world.color}44`,
                        padding: '0.3rem 0.8rem', borderRadius: '999px',
                        fontSize: '0.72rem', fontWeight: 700,
                    }}>
                        {done}/{total} Chapters
                    </span>
                    <span style={{
                        background: world.color, color: '#000',
                        padding: '0.35rem 1rem', borderRadius: '999px',
                        fontSize: '0.75rem', fontWeight: 800,
                        boxShadow: `0 0 12px ${world.color}80`,
                    }}>
                        Enter →
                    </span>
                </div>
            </div>
        </div>
    );
}

/* ─── Achievement badge ────────────────────────────────────────────────────── */
function Badge({ icon, label, earned }: { icon: string; label: string; earned: boolean }) {
    return (
        <div className="flex flex-col items-center gap-1.5 animate-badge" style={{ animationDelay: '0.1s' }}>
            <div style={{
                width: 52, height: 52, borderRadius: '50%',
                background: earned ? 'linear-gradient(135deg,#f59e0b,#ef4444)' : 'rgba(255,255,255,0.05)',
                border: earned ? '2px solid #f59e0b' : '2px solid rgba(255,255,255,0.1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.5rem',
                boxShadow: earned ? '0 0 16px rgba(245,158,11,0.5)' : 'none',
                filter: earned ? 'none' : 'grayscale(1)',
                opacity: earned ? 1 : 0.35,
            }}>
                {icon}
            </div>
            <span style={{ fontSize: '0.62rem', color: earned ? '#e8eaff' : '#3a3a5c', textAlign: 'center', fontWeight: 600 }}>
                {label}
            </span>
        </div>
    );
}

/* ─── Main component ───────────────────────────────────────────────────────── */
export default function Home({ onNavigate }: Props) {
    const { state, subjects } = useQuiz();

    const stats = useMemo(() => {
        const subjectStats = subjects.map(subj => {
            const done = subj.chapters.filter(c => state.chaptersData[c.id]?.status === 'Completed');
            const totalScore = done.reduce((s, c) => s + (state.chaptersData[c.id]?.score ?? 0), 0);
            const totalQ = done.reduce((s, c) => s + c.questions.length, 0);
            const accuracy = totalQ > 0 ? Math.round((totalScore / totalQ) * 100) : 0;
            const allQ = subj.chapters.flatMap(c => c.questions).length;
            return {
                id: subj.id,
                name: subj.name,
                accuracy,
                chaptersDone: done.length,
                chaptersTotal: subj.chapters.length,
                questionsTotal: allQ,
            };
        });

        const avgAcc = subjectStats.filter(s => s.chaptersDone > 0);
        const overall = avgAcc.length > 0
            ? Math.round(avgAcc.reduce((a, s) => a + s.accuracy, 0) / avgAcc.length)
            : 0;

        const totalAnswered = Object.values(state.chaptersData)
            .reduce((sum, cp) => sum + Object.values(cp.answers).filter(v => v !== null).length, 0);
        const xp = totalAnswered * 10;

        return { subjectStats, overall, xp };
    }, [state, subjects]);

    const rank = getRank(stats.overall);
    const nextRankIdx = RANKS.findIndex(r => r.label === rank.label) + 1;
    const nextRank = RANKS[nextRankIdx];
    const rankPct = nextRank
        ? Math.min(100, Math.round(((stats.overall - rank.min) / (nextRank.min - rank.min)) * 100))
        : 100;

    const totalChaptersDone = stats.subjectStats.reduce((a, s) => a + s.chaptersDone, 0);
    const hasStarted = totalChaptersDone > 0;

    const achievements = [
        { icon: '🔥', label: 'First Blood', earned: totalChaptersDone >= 1 },
        { icon: '⚡', label: '10 Chapters', earned: totalChaptersDone >= 10 },
        { icon: '🎯', label: '80% Accuracy', earned: stats.overall >= 80 },
        { icon: '🏆', label: 'Mastermind', earned: stats.overall >= 80 && totalChaptersDone >= 10 },
        { icon: '🧬', label: 'Bio Wizard', earned: (stats.subjectStats.find(s => s.id === 'biology')?.accuracy ?? 0) >= 70 },
        { icon: '⚗️', label: 'Chem Master', earned: (stats.subjectStats.find(s => s.id === 'chemistry')?.accuracy ?? 0) >= 70 },
    ];

    return (
        <div style={{ position: 'relative' }}>
            <Particles />

            {/* ── XP bar (top of page, below header) ─────────────────────────────── */}
            <div style={{
                background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '0.875rem', padding: '0.6rem 1rem',
                marginBottom: '1.25rem',
                display: 'flex', alignItems: 'center', gap: '0.875rem',
            }}>
                <span style={{
                    background: `linear-gradient(135deg, ${rank.color}, ${rank.color}99)`,
                    color: '#fff', fontSize: '0.65rem', fontWeight: 800,
                    padding: '0.25rem 0.7rem', borderRadius: '999px',
                    letterSpacing: '0.08em', whiteSpace: 'nowrap',
                    fontFamily: 'Orbitron,monospace', flexShrink: 0,
                }}>
                    {rank.icon} {rank.label}
                </span>

                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                        <span style={{ fontSize: '0.62rem', color: 'rgba(255,255,255,0.4)' }}>
                            XP to {nextRank?.label ?? 'Max'}
                        </span>
                        <span style={{ fontSize: '0.62rem', color: '#f59e0b', fontWeight: 700 }}>
                            {stats.xp} XP
                        </span>
                    </div>
                    <div className="progress-bar" style={{ height: '0.35rem' }}>
                        <div className="progress-fill-xp" style={{ width: `${rankPct}%` }} />
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <span style={{ fontSize: '1.1rem', animation: 'streak-flame 0.8s ease-in-out infinite' }}>🔥</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#fb923c' }}>
                        {totalChaptersDone} day streak
                    </span>
                </div>
            </div>

            {/* ── Hero section ────────────────────────────────────────────────────── */}
            <div style={{
                position: 'relative', overflow: 'hidden',
                background: 'linear-gradient(135deg, #0a0a2a 0%, #0f0a1f 40%, #0a1520 100%)',
                border: '1px solid rgba(79,159,255,0.15)',
                borderRadius: '1.75rem', padding: '2.5rem 2rem',
                marginBottom: '1.5rem',
            }}>
                {/* Big glowing grid lines */}
                <div style={{
                    position: 'absolute', inset: 0, opacity: 0.04,
                    backgroundImage: 'linear-gradient(rgba(79,159,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(79,159,255,1) 1px, transparent 1px)',
                    backgroundSize: '40px 40px',
                    borderRadius: 'inherit',
                }} />

                <div style={{ position: 'relative', zIndex: 1 }}>
                    {/* Eyebrow */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1rem' }}>
                        <span style={{
                            background: 'rgba(79,159,255,0.15)',
                            border: '1px solid rgba(79,159,255,0.35)',
                            color: '#4f9fff', padding: '0.25rem 0.75rem',
                            borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700,
                            letterSpacing: '0.1em', textTransform: 'uppercase',
                        }}>
                            🎮 Mission Control
                        </span>
                        <span style={{
                            color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem',
                        }}>
                            Welcome back, Akshat
                        </span>
                    </div>

                    {/* Headline */}
                    <h1 style={{
                        fontSize: 'clamp(2rem, 6vw, 3.2rem)',
                        fontFamily: 'Orbitron, monospace',
                        fontWeight: 900,
                        lineHeight: 1.1,
                        marginBottom: '0.75rem',
                        background: 'linear-gradient(135deg, #fff 0%, #4f9fff 50%, #a855f7 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                    }}>
                        Level Up Your<br />Science
                    </h1>

                    <p style={{
                        color: 'rgba(255,255,255,0.5)', fontSize: '1rem',
                        marginBottom: '1.75rem', maxWidth: 420,
                    }}>
                        Turn chapters into missions. Beat quizzes. Unlock ranks.
                    </p>

                    {/* CTA buttons */}
                    <div style={{ display: 'flex', gap: '0.875rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        {hasStarted && (
                            <button
                                onClick={() => {
                                    const inProg = subjects.flatMap(s => s.chapters).find(
                                        c => state.chaptersData[c.id]?.status === 'In progress'
                                    );
                                    if (inProg) {
                                        const subj = subjects.find(s => s.chapters.some(c => c.id === inProg.id));
                                        if (subj) onNavigate({ name: 'quiz', chapterId: inProg.id, subjectId: subj.id });
                                    }
                                }}
                                className="animate-pulse-glow"
                                style={{
                                    background: 'linear-gradient(135deg, #ff6b35, #ff4500)',
                                    color: '#fff', border: 'none',
                                    padding: '0.875rem 2rem',
                                    borderRadius: '0.875rem',
                                    fontSize: '1rem', fontWeight: 800,
                                    cursor: 'pointer', letterSpacing: '0.04em',
                                    fontFamily: 'Orbitron, monospace',
                                    display: 'flex', alignItems: 'center', gap: 8,
                                    transition: 'transform 0.2s',
                                }}
                                onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-3px) scale(1.03)')}
                                onMouseLeave={e => (e.currentTarget.style.transform = 'none')}
                            >
                                🔥 Continue Streak
                            </button>
                        )}
                    </div>

                    {/* Stats chips */}
                    {hasStarted && (
                        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
                            {[
                                { label: 'Overall Accuracy', val: `${stats.overall}%`, c: '#4f9fff' },
                                { label: 'Chapters Done', val: totalChaptersDone, c: '#a855f7' },
                                { label: 'XP Earned', val: `${stats.xp} XP`, c: '#f59e0b' },
                            ].map(({ label, val, c }) => (
                                <div key={label} style={{
                                    background: `${c}15`,
                                    border: `1px solid ${c}30`,
                                    borderRadius: '0.875rem', padding: '0.5rem 1rem',
                                }}>
                                    <div style={{ fontSize: '0.62rem', color: 'rgba(255,255,255,0.4)', marginBottom: 1 }}>{label}</div>
                                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: c, fontFamily: 'Orbitron,monospace' }}>{val}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Decorative floating emoji – top right */}
                <div style={{ position: 'absolute', right: '2rem', top: '1.5rem', pointerEvents: 'none' }}>
                    {[
                        { e: '🧬', style: { top: 0, right: 0, fontSize: 40, animation: 'float 4s ease-in-out infinite' } },
                        { e: '⚡', style: { top: 50, right: 50, fontSize: 28, animation: 'float 5s ease-in-out infinite', animationDelay: '1s' } },
                        { e: '🔬', style: { top: 100, right: 10, fontSize: 32, animation: 'float 6s ease-in-out infinite', animationDelay: '0.5s' } },
                    ].map((item, i) => (
                        <span key={i} style={{ position: 'absolute', opacity: 0.25, ...item.style }}>{item.e}</span>
                    ))}
                </div>
            </div>



            {/* ── Mission Worlds ───────────────────────────────────────────────────── */}
            <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.875rem' }}>
                    <h2 style={{
                        fontFamily: 'Orbitron, monospace', fontSize: '1rem',
                        fontWeight: 700, color: 'rgba(255,255,255,0.9)',
                        letterSpacing: '0.08em', textTransform: 'uppercase',
                    }}>
                        🗺️ Mission Worlds
                    </h2>
                    <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)' }}>
                        {totalChaptersDone} missions cleared
                    </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                    {WORLDS.map(world => {
                        const s = stats.subjectStats.find(x => x.id === world.id)!;
                        const pct = s.chaptersDone > 0
                            ? Math.round((s.chaptersDone / s.chaptersTotal) * 100)
                            : 0;
                        return (
                            <WorldCard
                                key={world.id}
                                world={world}
                                pct={pct}
                                done={s.chaptersDone}
                                total={s.chaptersTotal}
                                onClick={() => onNavigate({ name: 'subject', subjectId: world.id })}
                            />
                        );
                    })}
                </div>
            </div>

            {/* ── Achievements ─────────────────────────────────────────────────────── */}
            <div style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '1.25rem', padding: '1.25rem',
                marginBottom: '1.25rem',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                    <h2 style={{
                        fontFamily: 'Orbitron, monospace', fontSize: '0.85rem',
                        fontWeight: 700, color: 'rgba(255,255,255,0.8)',
                        textTransform: 'uppercase', letterSpacing: '0.08em',
                    }}>
                        🏅 Achievements
                    </h2>
                    <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)' }}>
                        {achievements.filter(a => a.earned).length}/{achievements.length} unlocked
                    </span>
                </div>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'space-around' }}>
                    {achievements.map((a, i) => <Badge key={i} {...a} />)}
                </div>
            </div>

            {/* ── AI Companion tip ─────────────────────────────────────────────────── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(168,85,247,0.1), rgba(79,159,255,0.08))',
                border: '1px solid rgba(168,85,247,0.2)',
                borderRadius: '1.25rem', padding: '1rem 1.25rem',
                display: 'flex', gap: '1rem', alignItems: 'flex-start',
            }}>
                <div style={{
                    flexShrink: 0, width: 48, height: 48, borderRadius: '1rem',
                    background: 'linear-gradient(135deg,#a855f7,#4f9fff)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1.5rem',
                    boxShadow: '0 0 16px rgba(168,85,247,0.4)',
                    animation: 'float 3s ease-in-out infinite',
                }}>
                    🤖
                </div>
                <div>
                    <div style={{ fontSize: '0.65rem', color: '#a855f7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 3 }}>
                        AI Companion · AkshaBot
                    </div>
                    <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.5 }}>
                        {stats.overall === 0
                            ? '💡 Hey Akshat! Start with Chemistry — Chemical Reactions is the highest-scoring chapter in CBSE boards. Go snag those marks!'
                            : stats.overall < 50
                                ? `💡 You're losing marks in Assertion-Reason questions. Try focusing on understanding "why" the reason explains the assertion. Practice 5 today!`
                                : `💡 ${stats.overall}% accuracy — impressive! Push for Mastermind rank by finishing Case Study questions. They're worth big marks in boards!`}
                    </p>
                </div>
            </div>
        </div>
    );
}
