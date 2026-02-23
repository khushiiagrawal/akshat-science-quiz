import { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';
import type { ViewState } from './data/types';
import Home from './pages/Home';
import SubjectDashboard from './pages/SubjectDashboard';
import ActiveQuiz from './pages/ActiveQuiz';
import QuizResult from './pages/QuizResult';

export default function App() {
  const [view, setView] = useState<ViewState>({ name: 'home' });
  const [lightMode, setLightMode] = useState(false);

  // Home is always dark; quiz/result can toggle
  const isHome = view.name === 'home';
  const isLight = !isHome && lightMode;

  useEffect(() => {
    document.documentElement.classList.toggle('light-ui', isLight);
  }, [isLight]);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: isLight ? '#f0f4ff' : 'var(--bg)',
        color: isLight ? '#1a1a2e' : 'var(--text)',
      }}
    >
      {/* Header */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: isLight ? 'rgba(255,255,255,0.95)' : 'rgba(6,6,18,0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: isLight ? '1px solid #e2e8f0' : '1px solid rgba(79,159,255,0.12)',
      }}>
        <div style={{
          maxWidth: '64rem', margin: '0 auto',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 1rem', height: '3.25rem',
        }}>
          {/* Logo */}
          <button
            onClick={() => setView({ name: 'home' })}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: 'Orbitron, monospace',
              fontSize: '0.875rem', fontWeight: 700,
              color: isLight ? '#4f46e5' : 'var(--cyan)',
              letterSpacing: '0.04em',
            }}
          >
            <span style={{ fontSize: '1.25rem' }}>🧑🏼‍🔬</span>
            <span>Science Quiz</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {view.name !== 'home' && (
              <button
                onClick={() => {
                  if (view.name === 'quiz' || view.name === 'result') {
                    setView({ name: 'subject', subjectId: (view as { subjectId: string }).subjectId });
                  } else {
                    setView({ name: 'home' });
                  }
                }}
                style={{
                  background: isLight ? '#eef2ff' : 'rgba(79,159,255,0.1)',
                  color: isLight ? '#4f46e5' : 'var(--accent)',
                  border: 'none', cursor: 'pointer',
                  padding: '0.35rem 0.875rem',
                  borderRadius: '0.5rem',
                  fontSize: '0.8rem', fontWeight: 600,
                }}
              >
                ← Back
              </button>
            )}
            {!isHome && (
              <button
                onClick={() => setLightMode(l => !l)}
                style={{
                  width: 34, height: 34, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: isLight ? '#eef2ff' : 'rgba(79,159,255,0.1)',
                  color: isLight ? '#4f46e5' : 'var(--accent)',
                  border: 'none', cursor: 'pointer',
                  transition: 'transform 0.2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.1)')}
                onMouseLeave={e => (e.currentTarget.style.transform = 'none')}
              >
                {lightMode ? <Moon size={15} /> : <Sun size={15} />}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main */}
      <main style={{ maxWidth: isHome ? '90rem' : '64rem', margin: '0 auto', padding: '1.25rem 1rem' }}>
        {view.name === 'home' && <Home onNavigate={setView} />}
        {view.name === 'subject' && (
          <SubjectDashboard subjectId={view.subjectId} onNavigate={setView} />
        )}
        {view.name === 'quiz' && (
          <ActiveQuiz chapterId={view.chapterId} subjectId={view.subjectId} onNavigate={setView} />
        )}
        {view.name === 'result' && (
          <QuizResult chapterId={view.chapterId} subjectId={view.subjectId} onNavigate={setView} />
        )}
      </main>
    </div>
  );
}
