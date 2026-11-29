import React, { useState, useEffect } from 'react';
import {
  Brain,
  FileText,
  CheckCircle,
  Target,
  Sparkles,
  BookOpen,
  Clock,
  Award,
  Send,
  AlertCircle,
} from 'lucide-react';
import { API_BASE_URL, getAuthHeaders } from '../config/env';
import { useToast } from '../components/ToastProvider';

const MOCK_EXAM_DRAFT_KEY = 'notehub_mock_exam_draft_v1';

async function parseErrorResponse(response: Response, fallback: string): Promise<string> {
  const raw = await response.text().catch(() => '');
  if (!raw) return fallback;
  try {
    const data = JSON.parse(raw);
    return data?.error || data?.message || fallback;
  } catch {
    return raw.slice(0, 160) || fallback;
  }
}

export function AssessmentAI() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'quiz' | 'exam'>('quiz');
  const [inputText, setInputText] = useState('');
  const [difficulty, setDifficulty] = useState('medium');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Results State
  const [quizData, setQuizData] = useState<any>(null);
  const [examData, setExamData] = useState<any>(null);

  // Interactive Quiz State
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);

  // Flashcard State
  const [currentFlashcardIdx, setCurrentFlashcardIdx] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  // Mock Exam Controlled Answers & Grading State
  const [shortAnswerResponses, setShortAnswerResponses] = useState<Record<number, string>>({});
  const [essayResponses, setEssayResponses] = useState<Record<number, string>>({});
  const [isGradingExam, setIsGradingExam] = useState(false);
  const [examGradeReport, setExamGradeReport] = useState<any>(null);
  const [examError, setExamError] = useState<string | null>(null);

  // Restore saved mock exam draft if present
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(MOCK_EXAM_DRAFT_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (parsed?.examData) {
        setExamData(parsed.examData);
        setShortAnswerResponses(parsed.shortAnswerResponses || {});
        setEssayResponses(parsed.essayResponses || {});
        if (parsed.inputText && !inputText) setInputText(parsed.inputText);
        if (parsed.examGradeReport) setExamGradeReport(parsed.examGradeReport);
      }
    } catch {
      // Ignore corrupt draft
    }
  }, []);

  // Persist mock exam draft automatically
  useEffect(() => {
    try {
      if (!examData) return;
      window.localStorage.setItem(
        MOCK_EXAM_DRAFT_KEY,
        JSON.stringify({
          examData,
          shortAnswerResponses,
          essayResponses,
          examGradeReport,
          inputText: inputText.slice(0, 8000),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [examData, shortAnswerResponses, essayResponses, examGradeReport, inputText]);

  const handleGenerate = async () => {
    if (!inputText.trim()) {
      setError('Please paste some text or notes to generate an assessment.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setExamError(null);

    if (activeTab === 'quiz') {
      setQuizData(null);
    } else {
      setExamData(null);
      setShortAnswerResponses({});
      setEssayResponses({});
      setExamGradeReport(null);
      try {
        window.localStorage.removeItem(MOCK_EXAM_DRAFT_KEY);
      } catch {
        // ignore
      }
    }

    try {
      const endpoint = activeTab === 'quiz' ? '/assessments/quiz' : '/assessments/exam';
      const body = activeTab === 'quiz' ? { text: inputText, difficulty } : { text: inputText };

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const msg = await parseErrorResponse(response, 'Failed to generate assessment.');
        throw new Error(msg);
      }

      const data = await response.json();

      if (activeTab === 'quiz') {
        setQuizData(data);
        setSelectedAnswers({});
        setShowResults(false);
        setCurrentFlashcardIdx(0);
        setShowAnswer(false);
      } else {
        setExamData(data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate assessment.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSelect = (questionIdx: number, optionIdx: number) => {
    if (showResults) return;
    setSelectedAnswers({
      ...selectedAnswers,
      [questionIdx]: optionIdx,
    });
  };

  const calculateScore = () => {
    if (!quizData?.mcqs) return 0;
    let score = 0;
    quizData.mcqs.forEach((q: any, idx: number) => {
      if (selectedAnswers[idx] === q.correctAnswerIndex) score++;
    });
    return score;
  };

  const totalExamQuestions =
    (examData?.shortAnswer?.length || 0) + (examData?.essay?.length || 0);

  const answeredExamQuestions =
    (examData?.shortAnswer || []).filter((_: any, idx: number) => (shortAnswerResponses[idx] || '').trim().length > 0).length +
    (examData?.essay || []).filter((_: any, idx: number) => (essayResponses[idx] || '').trim().length > 0).length;

  const handleSubmitExamForGrading = async () => {
    if (!examData) return;
    if (answeredExamQuestions === 0) {
      setExamError('Please write at least one short answer or essay response before submitting.');
      return;
    }

    setIsGradingExam(true);
    setExamError(null);

    try {
      const payload = {
        sourceText: inputText.slice(0, 8000),
        shortAnswers: (examData.shortAnswer || []).map((q: any, idx: number) => ({
          question: q.question,
          answer: shortAnswerResponses[idx] || '',
        })),
        essays: (examData.essay || []).map((q: any, idx: number) => ({
          prompt: q.prompt,
          expectedPoints: q.expectedPoints || [],
          answer: essayResponses[idx] || '',
        })),
      };

      const response = await fetch(`${API_BASE_URL}/assessments/grade-exam`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const msg = await parseErrorResponse(response, 'Failed to grade mock exam.');
        throw new Error(msg);
      }

      const graded = await response.json();
      setExamGradeReport(graded);
      toast.success(`Mock exam graded: ${graded.overallScore}/${graded.maxScore} (${graded.grade})`);
    } catch (err: any) {
      const msg = err.message || 'Failed to grade mock exam.';
      setExamError(msg);
      toast.error(msg);
    } finally {
      setIsGradingExam(false);
    }
  };

  const handleEditExamAnswers = () => {
    setExamGradeReport(null);
    setExamError(null);
  };

  const getShortAnswerFeedback = (idx: number) =>
    examGradeReport?.shortAnswerResults?.find((r: any) => r.index === idx);

  const getEssayFeedback = (idx: number) =>
    examGradeReport?.essayResults?.find((r: any) => r.index === idx);

  return (
    <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto min-h-screen pb-16">
      <div className="mb-8 flex items-center gap-4">
        <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center">
          <Brain className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
        </div>
        <div>
          <h1 className="text-3xl font-bold font-heading text-stone-900 dark:text-white flex items-center gap-2">
            AI Assessment Hub <Sparkles className="w-5 h-5 text-amber-500" />
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            Generate quizzes, flashcards, and AI-graded mock exams instantly from your notes.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* LEFT COLUMN: Input & Configuration */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-stone-900/50 backdrop-blur-md border border-stone-200 dark:border-stone-800 rounded-2xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-stone-900 dark:text-white mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-500" /> Let's Start
            </h2>

            <div className="flex bg-stone-100 dark:bg-stone-800 p-1 rounded-xl mb-6">
              <button
                onClick={() => setActiveTab('quiz')}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === 'quiz'
                    ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-300'
                }`}
              >
                Quiz & Flashcards
              </button>
              <button
                onClick={() => setActiveTab('exam')}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === 'exam'
                    ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-300'
                }`}
              >
                Mock Exam
              </button>
            </div>

            {activeTab === 'quiz' && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 rounded-xl px-4 py-2 text-stone-900 dark:text-white"
                >
                  <option value="easy">Easy (Definitions & Basics)</option>
                  <option value="medium">Medium (Application)</option>
                  <option value="hard">Hard (Complex Scenarios)</option>
                </select>
              </div>
            )}

            <div className="mb-6">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">Source Material (Paste notes here)</label>
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Paste a paragraph, lecture transcript, or study notes here..."
                className="w-full h-48 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl p-4 text-stone-900 dark:text-white focus:ring-2 focus:ring-indigo-500 transition-all resize-none"
              />
            </div>

            <button
              onClick={handleGenerate}
              disabled={isLoading || !inputText.trim()}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-indigo-500/20"
            >
              {isLoading ? (
                <>Generating AI Response...</>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" /> Generate {activeTab === 'quiz' ? 'Quiz' : 'Exam'}
                </>
              )}
            </button>

            {error && (
              <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-400 text-sm">
                {error}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Results / Interactive Area */}
        <div className="lg:col-span-7 space-y-6">
          {((activeTab === 'quiz' && !quizData) || (activeTab === 'exam' && !examData)) && !isLoading && (
            <div className="h-full min-h-[400px] border-2 border-dashed border-stone-200 dark:border-stone-800 rounded-2xl flex flex-col items-center justify-center text-center p-8">
              <div className="w-20 h-20 bg-stone-100 dark:bg-stone-800 rounded-full flex items-center justify-center mb-6">
                <Target className="w-10 h-10 text-stone-400" />
              </div>
              <h3 className="text-xl font-bold text-stone-900 dark:text-white mb-2">Ready to Test Your Knowledge?</h3>
              <p className="text-stone-500 max-w-sm">
                Provide some source material on the left, and our AI will create a personalized {activeTab === 'quiz' ? 'quiz and flashcards' : 'AI-graded mock exam'} for you.
              </p>
            </div>
          )}

          {isLoading && (
            <div className="h-full min-h-[400px] border border-stone-200 dark:border-stone-800 rounded-2xl flex flex-col items-center justify-center text-center p-8 bg-white dark:bg-stone-900/50">
              <div className="w-12 h-12 text-indigo-500 animate-pulse bg-indigo-200 dark:bg-indigo-900 rounded-full mb-4"></div>
              <h3 className="text-lg font-bold text-stone-900 dark:text-white">Analyzing Content...</h3>
              <p className="text-stone-500">Our AI is reading your notes and formulating questions. This might take a few seconds.</p>
            </div>
          )}

          {/* QUIZ RESULTS VIEW */}
          {quizData && activeTab === 'quiz' && !isLoading && (
            <div className="space-y-6">
              {quizData.flashcards && quizData.flashcards.length > 0 && (
                <div className="bg-white dark:bg-stone-900/50 border border-stone-200 dark:border-stone-800 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-purple-500" /> Key Concept Flashcards
                    </h3>
                    <span className="text-xs font-semibold text-stone-500">
                      Card {currentFlashcardIdx + 1} of {quizData.flashcards.length}
                    </span>
                  </div>
                  <div
                    onClick={() => setShowAnswer(!showAnswer)}
                    className="min-h-[200px] bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border border-indigo-100 dark:border-indigo-800 rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer hover:shadow-md transition-all group relative"
                  >
                    <div className="absolute top-4 right-4 text-xs font-semibold text-indigo-500 uppercase tracking-wide">
                      {showAnswer ? 'Definition' : 'Concept'}
                    </div>
                    <h4 className="text-2xl font-bold text-stone-900 dark:text-white mb-2">
                      {showAnswer ? quizData.flashcards[currentFlashcardIdx]?.back : quizData.flashcards[currentFlashcardIdx]?.front}
                    </h4>
                    <p className="text-stone-500 text-sm mt-4 flex items-center gap-1 opacity-50 group-hover:opacity-100 transition-opacity">
                      Click to flip
                    </p>
                  </div>
                  {quizData.flashcards.length > 1 && (
                    <div className="flex justify-between items-center mt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentFlashcardIdx((prev) => (prev - 1 + quizData.flashcards.length) % quizData.flashcards.length);
                          setShowAnswer(false);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300"
                      >
                        Previous Card
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentFlashcardIdx((prev) => (prev + 1) % quizData.flashcards.length);
                          setShowAnswer(false);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300"
                      >
                        Next Card
                      </button>
                    </div>
                  )}
                </div>
              )}

              {quizData.mcqs && quizData.mcqs.length > 0 && (
                <div className="bg-white dark:bg-stone-900/50 border border-stone-200 dark:border-stone-800 rounded-2xl p-6 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-emerald-500" /> Multiple Choice
                    </h3>
                    {showResults && (
                      <div className="px-3 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-bold rounded-lg text-sm">
                        Score: {calculateScore()} / {quizData.mcqs.length}
                      </div>
                    )}
                  </div>

                  <div className="space-y-8">
                    {quizData.mcqs.map((q: any, idx: number) => (
                      <div key={idx} className="space-y-3">
                        <p className="font-semibold text-stone-900 dark:text-white">
                          <span className="text-indigo-500 mr-2">{idx + 1}.</span> {q.question}
                        </p>
                        <div className="grid sm:grid-cols-2 gap-3">
                          {q.options.map((opt: string, optIdx: number) => {
                            const isSelected = selectedAnswers[idx] === optIdx;
                            const isCorrect = q.correctAnswerIndex === optIdx;

                            let buttonClass = 'p-3 rounded-xl border text-left transition-all ';

                            if (!showResults) {
                              buttonClass += isSelected
                                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300'
                                : 'border-stone-200 dark:border-stone-700 hover:border-indigo-300 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300';
                            } else {
                              if (isCorrect) {
                                buttonClass += 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20';
                              } else if (isSelected && !isCorrect) {
                                buttonClass += 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 line-through opacity-70';
                              } else {
                                buttonClass += 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-500 dark:text-stone-400 opacity-50';
                              }
                            }

                            return (
                              <button
                                key={optIdx}
                                onClick={() => handleAnswerSelect(idx, optIdx)}
                                disabled={showResults}
                                className={buttonClass}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {!showResults ? (
                    <button
                      onClick={() => setShowResults(true)}
                      disabled={Object.keys(selectedAnswers).length < quizData.mcqs.length}
                      className="mt-8 w-full py-3 bg-stone-900 dark:bg-white text-white dark:text-stone-900 rounded-xl font-bold disabled:opacity-50 transition-opacity"
                    >
                      Submit Quiz
                    </button>
                  ) : (
                    <button
                      onClick={handleGenerate}
                      className="mt-8 w-full py-3 bg-indigo-100 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 rounded-xl font-bold hover:bg-indigo-200 transition-colors"
                    >
                      Generate New Quiz
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* EXAM VIEW */}
          {examData && activeTab === 'exam' && !isLoading && (
            <div className="space-y-6">
              {/* Overall Grading Summary Card */}
              {examGradeReport && (
                <div className="bg-gradient-to-br from-indigo-50 to-emerald-50 dark:from-indigo-950/40 dark:to-emerald-950/30 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                        <Award className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-stone-900 dark:text-white">AI Exam Evaluation Report</h3>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Graded against rubric & source notes
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                          {examGradeReport.overallScore} / {examGradeReport.maxScore}
                        </div>
                        <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                          {examGradeReport.percentage}% Overall
                        </div>
                      </div>
                      <span className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-lg font-bold shadow-sm">
                        {examGradeReport.grade}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed bg-white/70 dark:bg-stone-900/60 p-4 rounded-xl border border-stone-200/70 dark:border-stone-800">
                    {examGradeReport.summary}
                  </p>
                </div>
              )}

              <div className="bg-white dark:bg-stone-900/50 border border-stone-200 dark:border-stone-800 rounded-2xl p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-stone-500 dark:text-stone-400 pb-4 border-b border-stone-100 dark:border-stone-800">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    <span>Mock Exam Mode — Write your responses and submit for AI grading.</span>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
                    {answeredExamQuestions} / {totalExamQuestions} answered
                  </span>
                </div>

                {examData.shortAnswer && examData.shortAnswer.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-xl font-bold text-stone-900 dark:text-white mb-4">Section A: Short Answer (10 pts each)</h3>
                    <div className="space-y-6">
                      {examData.shortAnswer.map((q: any, idx: number) => {
                        const feedback = getShortAnswerFeedback(idx);
                        return (
                          <div key={idx} className="space-y-2">
                            <div className="flex items-start justify-between gap-3">
                              <p className="font-semibold text-stone-800 dark:text-stone-200">
                                Q{idx + 1}. {q.question}
                              </p>
                              {feedback && (
                                <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 flex-shrink-0">
                                  {feedback.score} / {feedback.maxScore}
                                </span>
                              )}
                            </div>
                            <textarea
                              value={shortAnswerResponses[idx] || ''}
                              onChange={(e) =>
                                setShortAnswerResponses((prev) => ({ ...prev, [idx]: e.target.value }))
                              }
                              disabled={Boolean(examGradeReport) || isGradingExam}
                              placeholder="Type your answer here..."
                              className="w-full h-24 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl p-3 text-sm text-stone-900 dark:text-white focus:ring-1 focus:ring-indigo-500 resize-none disabled:opacity-80"
                            />
                            {feedback && (
                              <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-xs space-y-1.5">
                                <p className="text-stone-700 dark:text-stone-200">
                                  <strong className="text-indigo-600 dark:text-indigo-400">Feedback:</strong> {feedback.feedback}
                                </p>
                                {feedback.idealAnswer && (
                                  <p className="text-stone-600 dark:text-stone-300">
                                    <strong className="text-emerald-600 dark:text-emerald-400">Model Answer:</strong> {feedback.idealAnswer}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {examData.essay && examData.essay.length > 0 && (
                  <div>
                    <h3 className="text-xl font-bold text-stone-900 dark:text-white mb-4">Section B: Essay (30 pts each)</h3>
                    <div className="space-y-8">
                      {examData.essay.map((q: any, idx: number) => {
                        const feedback = getEssayFeedback(idx);
                        return (
                          <div key={idx} className="bg-stone-50 dark:bg-stone-800 border border-stone-100 dark:border-stone-700 p-5 rounded-xl">
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <p className="font-bold text-stone-900 dark:text-white">Essay Prompt {idx + 1}:</p>
                              {feedback && (
                                <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 flex-shrink-0">
                                  {feedback.score} / {feedback.maxScore}
                                </span>
                              )}
                            </div>
                            <p className="text-stone-700 dark:text-stone-300 mb-4">{q.prompt}</p>
                            <textarea
                              value={essayResponses[idx] || ''}
                              onChange={(e) =>
                                setEssayResponses((prev) => ({ ...prev, [idx]: e.target.value }))
                              }
                              disabled={Boolean(examGradeReport) || isGradingExam}
                              placeholder="Begin your essay..."
                              className="w-full h-48 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl p-4 text-sm text-stone-900 dark:text-white focus:ring-1 focus:ring-indigo-500 resize-none mb-3 disabled:opacity-80"
                            />
                            {feedback && (
                              <div className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-xs space-y-2.5 mb-3">
                                <p className="text-stone-700 dark:text-stone-200 text-sm">
                                  <strong className="text-indigo-600 dark:text-indigo-400">Professor Feedback:</strong> {feedback.feedback}
                                </p>
                                {feedback.coveredPoints?.length > 0 && (
                                  <div>
                                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">Covered Points:</span>
                                    <ul className="list-disc pl-5 mt-1 space-y-0.5 text-stone-600 dark:text-stone-300">
                                      {feedback.coveredPoints.map((pt: string, i: number) => (
                                        <li key={i}>{pt}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {feedback.missedPoints?.length > 0 && (
                                  <div>
                                    <span className="font-semibold text-amber-600 dark:text-amber-400">Points to Expand / Missed:</span>
                                    <ul className="list-disc pl-5 mt-1 space-y-0.5 text-stone-600 dark:text-stone-300">
                                      {feedback.missedPoints.map((pt: string, i: number) => (
                                        <li key={i}>{pt}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            )}
                            <details className="text-sm">
                              <summary className="cursor-pointer text-indigo-600 dark:text-indigo-400 font-semibold mb-2 outline-none">
                                Toggle Grading Key (Points to Cover)
                              </summary>
                              <ul className="list-disc pl-5 space-y-1 text-stone-600 dark:text-stone-400 bg-white dark:bg-stone-900 p-3 rounded-lg border border-stone-100 dark:border-stone-800">
                                {q.expectedPoints?.map((pt: string, pIdx: number) => (
                                  <li key={pIdx}>{pt}</li>
                                ))}
                              </ul>
                            </details>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {examError && (
                  <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-400 text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{examError}</span>
                  </div>
                )}

                <div className="mt-8 flex flex-wrap gap-3">
                  {!examGradeReport ? (
                    <button
                      type="button"
                      onClick={handleSubmitExamForGrading}
                      disabled={isGradingExam || answeredExamQuestions === 0}
                      className="flex-1 py-3 px-5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                    >
                      {isGradingExam ? (
                        <>Grading Mock Exam with AI...</>
                      ) : (
                        <>
                          <Send className="w-4 h-4" /> Submit Mock Exam for AI Grading
                        </>
                      )}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleEditExamAnswers}
                        className="flex-1 py-3 px-5 bg-stone-900 dark:bg-white text-white dark:text-stone-900 rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition"
                      >
                        <FileText className="w-4 h-4" /> Edit & Re-submit Answers
                      </button>
                      <button
                        type="button"
                        onClick={handleGenerate}
                        className="py-3 px-5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-xl font-bold hover:bg-indigo-200 transition"
                      >
                        Generate New Exam
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
