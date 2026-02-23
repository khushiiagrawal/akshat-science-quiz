import fs from 'fs';
import path from 'path';

const dataDir = path.join(process.cwd(), '..');

const subjects = [
    {
        id: 'physics', name: 'Physics', color: 'amber',
        files: [
            { id: 'ch10', title: 'Light – Reflection and Refraction', file: 'light.txt', chapterNum: 10 },
            { id: 'ch11', title: 'The Human Eye and Colourful World', file: 'human_eye.txt', chapterNum: 11 },
            { id: 'ch12', title: 'Electricity', file: 'electricity.txt', chapterNum: 12 },
            { id: 'ch13', title: 'Magnetic Effects of Electric Current', file: 'magnetic_effect.txt', chapterNum: 13 },
        ]
    },
    {
        id: 'chemistry', name: 'Chemistry', color: 'violet',
        files: [
            { id: 'ch1', title: 'Chemical Reactions and Equations', file: 'chemical_reactions.txt', chapterNum: 1 },
            { id: 'ch2', title: 'Acids, Bases and Salts', file: 'acid_base_and_salt.txt', chapterNum: 2 },
            { id: 'ch3', title: 'Metals and Non-metals', file: 'metals.txt', chapterNum: 3 },
            { id: 'ch4', title: 'Carbon and Its Compounds', file: 'carbon_and_its_compounds.txt', chapterNum: 4 },
        ]
    },
    {
        id: 'biology', name: 'Biology', color: 'emerald',
        files: [
            { id: 'ch5', title: 'Life Processes', file: 'life_process.txt', chapterNum: 5 },
            { id: 'ch6', title: 'Control and Coordination', file: 'control_corrdinate.txt', chapterNum: 6 },
            { id: 'ch7', title: 'How Do Organisms Reproduce?', file: 'reproductions.txt', chapterNum: 7 },
            { id: 'ch8', title: 'Heredity and Evolution', file: 'heridity_and_evolutions.txt', chapterNum: 8 },
            { id: 'ch9', title: 'Our Environment', file: 'our_enviroment.txt', chapterNum: 9 },
        ]
    }
];

// Standard assertion-reason options (always the same)
const AR_OPTIONS = [
    'Both A and R are true and R is the correct explanation of A',
    'Both A and R are true but R is not the correct explanation of A',
    'A is true but R is false',
    'A is false but R is true',
];

function cleanMd(txt) {
    return txt
        // Remove note/editor annotations like *(Note: ...)* or (Note: ...) on their own lines
        .replace(/\*?\(Note:[^)]*\)\.?\*?/gi, '')
        .replace(/\*?\(Correction Applied:[^)]*\)\.?\*?/gi, '')
        // Remove heading markers
        .replace(/^#{1,4}\s*/gm, '')
        // Strip all remaining asterisks (bold/italic markers)
        .replace(/\*+/g, '')
        // Collapse whitespace and newlines
        .replace(/\n/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .trim();
}

function stripMd(txt) {
    return cleanMd(txt);
}

// Get the last match of a regex pattern in text
function lastMatch(text, pattern) {
    const re = new RegExp(pattern, 'gi');
    let last = null, m;
    while ((m = re.exec(text)) !== null) last = m;
    return last;
}

// Extract answer letter and explanation from a block of text
function extractAnswer(block) {
    const answerMatch =
        block.match(/\*{0,2}\s*ANSWER\s*[:–\-]?\s*([a-dA-D])/i) ||
        block.match(/ANS\s*[-–]?\s*([a-dA-D])\b/i);
    const letter = answerMatch ? answerMatch[1].toLowerCase() : null;
    const correctOptionIndex = letter ? ({ a: 0, b: 1, c: 2, d: 3 }[letter] ?? 0) : 0;

    const explMatch =
        block.match(/\*Explanation:\s*([\s\S]*?)\*(?!\*)/i) ||
        block.match(/\*Correction Applied:\s*([\s\S]*?)\*(?!\*)/i);
    const explanation = explMatch ? cleanMd(explMatch[1]).replace(/\*+/g, '') : undefined;

    return { correctOptionIndex, explanation, hasAnswer: !!answerMatch };
}

// Parse options block: (a) text, a. text, (A) text, A. text etc.
function parseOptions(block) {
    const optMap = {};
    const re = /[\(\[]?([a-dA-D])[\)\].]\s*([\s\S]*?)(?=\n\s*[\(\[]?[a-dA-D][\)\].]|\*?\s*ANSWER|\*?\s*ANS\s*[-–]|$)/g;
    let m;
    while ((m = re.exec(block)) !== null) {
        const letter = m[1].toLowerCase();
        let text = m[2].trim().replace(/\*?\s*ANSWER[\s\S]*/i, '').trim();
        text = cleanMd(text);
        if (text && !optMap[letter]) optMap[letter] = text;
    }
    return [optMap['a'] || '—', optMap['b'] || '—', optMap['c'] || '—', optMap['d'] || '—'];
}

// Extract a section of text between two heading patterns
function extractSection(text, startPattern, endPattern) {
    const startRe = new RegExp(startPattern, 'gi');
    // Find LAST occurrence of start
    let startIdx = -1, startLen = 0, m;
    while ((m = startRe.exec(text)) !== null) { startIdx = m.index; startLen = m[0].length; }
    if (startIdx === -1) return null;
    const after = text.slice(startIdx + startLen);
    const endMatch = endPattern ? after.search(new RegExp(endPattern, 'i')) : -1;
    return endMatch === -1 ? after : after.slice(0, endMatch);
}

// ──────────────────────────────────────────────────────────────────────────────
// 1. Parse MCQ section
// ──────────────────────────────────────────────────────────────────────────────
function parseMCQSection(text, chapterId) {
    const questions = [];
    const mcqText = extractSection(
        text,
        '#{0,4}\\s*\\*{0,2}MULTIPLE[\\s-]*CHOICE\\s+QUESTIONS\\*{0,2}',
        '#{1,4}\\s*\\*{0,2}(?:ASSERTION|CASE\\s*STUDY)\\*{0,2}'
    );
    if (!mcqText) return questions;

    const qPattern = /\*{0,2}\s*Q\.?\s*(\d+)[.:\s]\s*\*{0,2}/g;
    const qMatches = [];
    let m;
    while ((m = qPattern.exec(mcqText)) !== null) {
        qMatches.push({ index: m.index, end: m.index + m[0].length, num: parseInt(m[1]) });
    }

    qMatches.forEach((qm, idx) => {
        const block = mcqText.slice(qm.end, qMatches[idx + 1]?.index ?? mcqText.length);

        // Find start of options
        const optStart = block.search(/[\(\[]?[a-dA-D][\)\].]/);
        if (optStart === -1 || optStart > 700) return;

        let questionText = block.slice(0, optStart).trim();
        // Remove note/correction lines (lines starting with * or containing Note:)
        questionText = questionText
            .split('\n')
            .filter(line => {
                const t = line.trim();
                return !t.startsWith('*(Note') && !t.startsWith('(Note') &&
                    !t.startsWith('*(Correction') && !t.startsWith('*(Note');
            })
            .join('\n');
        questionText = cleanMd(questionText);
        if (!questionText) return;

        const options = parseOptions(block.slice(optStart));
        if (options.filter(o => o !== '—').length < 2) return;

        const { correctOptionIndex, explanation, hasAnswer } = extractAnswer(block);
        if (!hasAnswer) console.log(`  ⚠️  MCQ no answer: ${chapterId} Q.${qm.num}`);

        questions.push({
            id: `${chapterId}_mcq_q${qm.num}`,
            type: 'mcq',
            text: questionText,
            options,
            correctOptionIndex,
            explanation,
        });
    });

    return questions;
}

// ──────────────────────────────────────────────────────────────────────────────
// 2. Parse Assertion-Reason section
// ──────────────────────────────────────────────────────────────────────────────
function parseAssertionSection(text, chapterId) {
    const questions = [];
    const arText = extractSection(
        text,
        '#{0,4}\\s*\\*{0,2}ASSERTION[\\s-]*(?:AND[\\s-]*)?REASON(?:[\\s-]*(?:TYPE|BASED|QUESTIONS?))?\\*{0,2}',
        '#{1,4}\\s*\\*{0,2}CASE\\s*STUDY\\*{0,2}'
    );
    if (!arText) return questions;

    // Match numbered assertion items: **1. or 1. or Q.1. or Q1.
    // Pattern: number followed by Assertion (A): ...
    const arBlockRe = /(?:\*{0,2}\s*(?:Q\.?)?\s*(\d+)[.:\s]\s*\*{0,2})[\s\S]*?(?=\*{0,2}\s*(?:Q\.?)?\s*\d+[.:\s]|\n---|\n#{1,4}|$)/g;
    let m;

    while ((m = arBlockRe.exec(arText)) !== null) {
        const num = parseInt(m[1]);
        const block = m[0];

        // Extract Assertion and Reason text
        const assertionMatch = block.match(/Assertion\s*(?:\(A\))?\s*[:–]\s*([\s\S]*?)(?=Reason|ANSWER|ANS\s*[-–])/i);
        const reasonMatch = block.match(/Reason\s*(?:\(R\))?\s*[:–]\s*([\s\S]*?)(?=\*?\s*ANSWER|\*?\s*ANS\s*[-–]|$)/i);

        if (!assertionMatch || !reasonMatch) continue;

        const assertionText = cleanMd(assertionMatch[1]).replace(/\*+/g, '').trim();
        const reasonText = cleanMd(reasonMatch[1]).replace(/\*+/g, '').split(/ANSWER/i)[0].trim();

        if (!assertionText || !reasonText) continue;

        const { correctOptionIndex, explanation, hasAnswer } = extractAnswer(block);
        if (!hasAnswer) console.log(`  ⚠️  A/R no answer: ${chapterId} Q.${num}`);

        const questionText = `Assertion (A): ${assertionText} | Reason (R): ${reasonText}`;

        questions.push({
            id: `${chapterId}_ar_q${num}`,
            type: 'assertion',
            text: questionText,
            assertionText,
            reasonText,
            options: AR_OPTIONS,
            correctOptionIndex,
            explanation,
        });
    }

    return questions;
}

// ──────────────────────────────────────────────────────────────────────────────
// 3. Parse Case Study section
// ──────────────────────────────────────────────────────────────────────────────
function parseCaseStudySection(text, chapterId) {
    const questions = [];
    const csText = extractSection(
        text,
        '#{0,4}\\s*\\*{0,2}CASE\\s+STUDY(?:[\\s-]*(?:BASED)?[\\s-]*QUESTIONS?)?\\*{0,2}',
        null
    );
    if (!csText) return questions;

    // Split into individual case studies by numbered headings: "#### Case Study 1", "1.", "Q.1." etc.
    // We detect sub-cases by lines like "**Case Study 1**" or "#### Case Study 1" or just numbered passage blocks
    const caseBlocks = csText.split(/(?=#{1,4}\s*\*{0,2}Case\s+Study\s+\d+|\n\*\*Case\s+Study)/i).filter(Boolean);

    // If only one block (or detection failed), treat entire section as one case study
    const blocksToProcess = caseBlocks.length > 1 ? caseBlocks : [csText];

    blocksToProcess.forEach((caseBlock, caseIdx) => {
        // Find the passage: text before the first sub-question
        // Sub-questions match: **Q(i)**, Q(1), Q.1., Q1. etc.
        // Sub-questions: Q(i), Q.1., Q.1, Q1., **Q.1**, 1., (1), i), etc.
        const subQRe = /(?:\*{0,2}\s*Q\.?\s*[\(\[]?\s*(?:[ivxIVX]+|\d+)[\)\].]?\s*\*{0,2}(?:\s*\*{0,2})?|\b(?:[ivxIVX]+|\d+)[\)\.]\s+(?=[A-Z\w]))/g;
        const subQMatches = [];
        let m;
        while ((m = subQRe.exec(caseBlock)) !== null) {
            subQMatches.push({ index: m.index, end: m.index + m[0].length });
        }
        if (subQMatches.length === 0) return;

        // Extract passage (text before first sub-question, after case study header)
        let passageRaw = caseBlock.slice(0, subQMatches[0].index);
        // Remove the case study header line
        passageRaw = passageRaw.replace(/^#{1,4}.*?\n/m, '').replace(/^\*\*Case\s+Study.*?\*\*.*?\n/im, '');
        const passage = cleanMd(passageRaw).replace(/^\*+|\*+$/g, '').trim();

        subQMatches.forEach((sqm, idx) => {
            const blockStart = sqm.end;
            const blockEnd = subQMatches[idx + 1]?.index ?? caseBlock.length;
            const block = caseBlock.slice(blockStart, blockEnd);

            const optStart = block.search(/[\(\[]?[a-dA-D1-4][\)\].]/);
            if (optStart === -1) {
                // No options → might be a descriptive question, skip
                return;
            }

            let qText = block.slice(0, optStart).trim();
            qText = cleanMd(qText).replace(/\*+/g, '').trim();
            if (!qText && passage) qText = '(See passage above)';
            if (!qText) return;

            const options = parseOptions(block.slice(optStart));
            if (options.filter(o => o !== '—').length < 2) return;

            const { correctOptionIndex, explanation, hasAnswer } = extractAnswer(block);
            if (!hasAnswer) console.log(`  ⚠️  CS no answer: ${chapterId} cs${caseIdx + 1} q${idx + 1}`);

            questions.push({
                id: `${chapterId}_cs${caseIdx + 1}_q${idx + 1}`,
                type: 'case_study',
                text: qText,
                passage: passage || undefined,
                options,
                correctOptionIndex,
                explanation,
            });
        });
    });

    return questions;
}

// ──────────────────────────────────────────────────────────────────────────────
// Main: parse all question types from a file
// ──────────────────────────────────────────────────────────────────────────────
function parseAllQuestions(rawText, chapterId) {
    const text = rawText.replace(/\f/g, '');
    const mcqs = parseMCQSection(text, chapterId);
    const ars = parseAssertionSection(text, chapterId);
    const cases = parseCaseStudySection(text, chapterId);
    return [...mcqs, ...ars, ...cases];
}

// ──────────────────────────────────────────────────────────────────────────────
// Generate JSON
// ──────────────────────────────────────────────────────────────────────────────
const parsedData = subjects.map(subject => ({
    id: subject.id,
    name: subject.name,
    color: subject.color,
    chapters: subject.files.map(f => {
        let rawText = '';
        try {
            rawText = fs.readFileSync(path.join(dataDir, f.file), 'utf-8');
        } catch {
            console.warn(`  File not found: ${f.file}`);
            return { id: f.id, title: f.title, chapterNum: f.chapterNum, questions: [] };
        }

        const questions = parseAllQuestions(rawText, f.id);
        const mcqCount = questions.filter(q => q.type === 'mcq').length;
        const arCount = questions.filter(q => q.type === 'assertion').length;
        const csCount = questions.filter(q => q.type === 'case_study').length;
        console.log(`✅ ${f.file}: ${questions.length} total — ${mcqCount} MCQ, ${arCount} A/R, ${csCount} Case Study`);

        return { id: f.id, title: f.title, chapterNum: f.chapterNum, questions };
    })
}));

const outDir = path.join(process.cwd(), 'src', 'data');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'chapters.json'), JSON.stringify(parsedData, null, 2));

const total = parsedData.flatMap(s => s.chapters).flatMap(c => c.questions).length;
console.log(`\n✨ chapters.json generated — ${total} questions total!`);
