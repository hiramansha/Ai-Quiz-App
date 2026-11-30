"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import confetti from "canvas-confetti";
import {
  Brain,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  Share2,
  Zap,
  BarChart3,
  History,
  Award,
  Check,
  Volume2,
  VolumeX,
  Flame,
  Split,
  Printer,
  Sun,
  Moon,
} from "lucide-react";

const SUGGESTED_TOPICS = [
  "JavaScript & React",
  "Artificial Intelligence",
  "Space & Astronomy",
  "World History",
  "Cybersecurity",
  "Human Psychology",
];

export default function QuizApp() {
  const [darkMode, setDarkMode] = useState(false);
  const [view, setView] = useState("quiz"); // quiz | leaderboard
  const [step, setStep] = useState("setup"); // setup | loading | playing | result
  const [playerName, setPlayerName] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [count, setCount] = useState(5);
  const [soundOn, setSoundOn] = useState(true);

  const [quiz, setQuiz] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lifelineUsed, setLifelineUsed] = useState(false);
  const [hiddenOptions, setHiddenOptions] = useState([]);

  const [timeLeft, setTimeLeft] = useState(20);
  const [timeTakenList, setTimeTakenList] = useState([]);
  const [answersLog, setAnswersLog] = useState([]);
  const [error, setError] = useState("");

  const [leaderboard, setLeaderboard] = useState([]);
  const [copied, setCopied] = useState(false);
  const audioCtxRef = useRef(null);

  // Sync Dark Mode class with <html>
  useEffect(() => {
    const savedTheme = localStorage.getItem("ai_quiz_theme");
    if (savedTheme === "dark") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    } else {
      setDarkMode(false);
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add("dark");
        localStorage.setItem("ai_quiz_theme", "dark");
      } else {
        document.documentElement.classList.remove("dark");
        localStorage.setItem("ai_quiz_theme", "light");
      }
      return next;
    });
  };

  // Synthesized Web Audio Sound Effects
  const playSound = useCallback(
    (type) => {
      if (!soundOn || typeof window === "undefined") return;
      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") ctx.resume();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;
        if (type === "correct") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.setValueAtTime(659.25, now + 0.08);
          osc.frequency.setValueAtTime(783.99, now + 0.16);
          gain.gain.setValueAtTime(0.18, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
          osc.start(now);
          osc.stop(now + 0.35);
        } else if (type === "wrong") {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(180, now);
          osc.frequency.linearRampToValueAtTime(120, now + 0.25);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.start(now);
          osc.stop(now + 0.28);
        } else if (type === "tick") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(880, now);
          gain.gain.setValueAtTime(0.05, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.start(now);
          osc.stop(now + 0.06);
        } else if (type === "win") {
          osc.type = "triangle";
          [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
            osc.frequency.setValueAtTime(freq, now + i * 0.1);
          });
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
          osc.start(now);
          osc.stop(now + 0.6);
        }
      } catch {
        // Ignore audio errors
      }
    },
    [soundOn]
  );

  // Load saved leaderboard & player name
  useEffect(() => {
    const savedBoard = localStorage.getItem("ai_quiz_leaderboard");
    const savedName = localStorage.getItem("ai_quiz_player");
    if (savedBoard) setLeaderboard(JSON.parse(savedBoard));
    if (savedName) setPlayerName(savedName);
  }, []);

  const handleOptionSelect = useCallback(
    (option) => {
      if (selectedOption !== null) return;
      setSelectedOption(option);

      const timeSpent = 20 - timeLeft;
      setTimeTakenList((prev) => [...prev, timeSpent]);

      const currentQ = quiz[currentIndex];
      const isCorrect = option === currentQ.correctAnswer;

      if (isCorrect) {
        playSound("correct");
        setScore((prev) => prev + 1);
        setStreak((prev) => {
          const next = prev + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
      } else {
        playSound("wrong");
        setStreak(0);
      }

      setAnswersLog((prev) => [
        ...prev,
        {
          question: currentQ.question,
          selected: option,
          correct: currentQ.correctAnswer,
          isCorrect,
          explanation: currentQ.explanation,
          timeSpent,
        },
      ]);
    },
    [selectedOption, timeLeft, quiz, currentIndex, playSound]
  );

  // Countdown Timer
  useEffect(() => {
    if (step !== "playing" || selectedOption !== null) return;

    if (timeLeft === 0) {
      handleOptionSelect("Time Up");
      return;
    }

    if (timeLeft <= 5) {
      playSound("tick");
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [step, timeLeft, selectedOption, handleOptionSelect, playSound]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (step !== "playing" || !quiz[currentIndex]) return;
      if (selectedOption === null && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = quiz[currentIndex].options[idx];
        if (opt && !hiddenOptions.includes(opt)) {
          handleOptionSelect(opt);
        }
      } else if (selectedOption !== null && e.key === "Enter") {
        nextQuestion();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  // 50/50 Lifeline
  const useFiftyFifty = () => {
    if (lifelineUsed || selectedOption !== null || !quiz[currentIndex]) return;
    const currentQ = quiz[currentIndex];
    const wrongOptions = currentQ.options.filter((o) => o !== currentQ.correctAnswer);
    const shuffled = [...wrongOptions].sort(() => 0.5 - Math.random());
    setHiddenOptions(shuffled.slice(0, 2));
    setLifelineUsed(true);
  };

  const startQuiz = async (e) => {
    e.preventDefault();
    if (!topic.trim()) return;

    const finalName = playerName.trim() || "Guest Player";
    localStorage.setItem("ai_quiz_player", finalName);

    setStep("loading");
    setError("");

    try {
      const res = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, difficulty, count }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");

      setQuiz(data.quiz);
      setCurrentIndex(0);
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setLifelineUsed(false);
      setHiddenOptions([]);
      setAnswersLog([]);
      setTimeTakenList([]);
      setSelectedOption(null);
      setTimeLeft(20);
      setStep("playing");
    } catch (err) {
      setError(err.message);
      setStep("setup");
    }
  };

  const nextQuestion = () => {
    if (currentIndex + 1 < quiz.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setHiddenOptions([]);
      setTimeLeft(20);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = () => {
    const pct = Math.round((score / quiz.length) * 100);
    const avgTime =
      timeTakenList.length > 0
        ? (timeTakenList.reduce((a, b) => a + b, 0) / timeTakenList.length).toFixed(1)
        : 0;

    if (pct >= 60) {
      playSound("win");
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
      });
    }

    const newEntry = {
      id: Date.now(),
      name: playerName.trim() || "Guest Player",
      topic,
      difficulty,
      score,
      total: quiz.length,
      percentage: pct,
      avgTime,
      date: new Date().toLocaleDateString(),
    };

    const updated = [newEntry, ...leaderboard]
      .sort((a, b) => b.percentage - a.percentage || a.avgTime - b.avgTime)
      .slice(0, 10);

    setLeaderboard(updated);
    localStorage.setItem("ai_quiz_leaderboard", JSON.stringify(updated));
    setStep("result");
  };

  const getGrade = (pct) => {
    if (pct >= 90)
      return {
        label: "S-Tier Master",
        color:
          "text-amber-700 bg-amber-100 border-amber-300 dark:text-amber-300 dark:bg-amber-500/15 dark:border-amber-500/40",
      };
    if (pct >= 75)
      return {
        label: "A-Grade Pro",
        color:
          "text-emerald-700 bg-emerald-100 border-emerald-300 dark:text-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-500/40",
      };
    if (pct >= 50)
      return {
        label: "B-Grade Solid",
        color:
          "text-blue-700 bg-blue-100 border-blue-300 dark:text-blue-300 dark:bg-blue-500/15 dark:border-blue-500/40",
      };
    return {
      label: "Keep Practicing",
      color:
        "text-rose-700 bg-rose-100 border-rose-300 dark:text-rose-300 dark:bg-rose-500/15 dark:border-rose-500/40",
    };
  };

  const copyResult = () => {
    const pct = Math.round((score / quiz.length) * 100);
    const text = `QuizForge.ai Challenge\nTopic: ${topic} (${difficulty})\nScore: ${score}/${quiz.length} (${pct}%) | Best Streak: ${bestStreak}x\nCan you beat my score?`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const percentage = quiz.length > 0 ? Math.round((score / quiz.length) * 100) : 0;
  const avgSpeed =
    timeTakenList.length > 0
      ? (timeTakenList.reduce((a, b) => a + b, 0) / timeTakenList.length).toFixed(1)
      : "0.0";
  const grade = getGrade(percentage);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0F19] dark:text-slate-100 flex flex-col transition-colors duration-300">
      {/* TOP NAVIGATION BAR */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-[#0B0F19]/85 backdrop-blur-xl sticky top-0 z-20 transition-colors">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <button
            onClick={() => {
              setView("quiz");
              setStep("setup");
            }}
            className="flex items-center gap-2.5 font-bold text-lg tracking-tight"
          >
            <div className="p-2 bg-blue-600 rounded-xl shadow-md shadow-blue-600/20">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span>
              QuizForge<span className="text-blue-600 dark:text-blue-400">.ai</span>
            </span>
          </button>

          <div className="flex items-center gap-2">
            <nav className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setView("quiz")}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition ${
                  view === "quiz"
                    ? "bg-white dark:bg-blue-600 text-blue-600 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Play
              </button>
              <button
                onClick={() => setView("leaderboard")}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition ${
                  view === "leaderboard"
                    ? "bg-white dark:bg-blue-600 text-blue-600 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Trophy className="w-4 h-4 text-amber-500" />
                <span className="hidden sm:inline">Leaderboard</span>
                {leaderboard.length > 0 && (
                  <span className="text-xs bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded-full">
                    {leaderboard.length}
                  </span>
                )}
              </button>
            </nav>

            {/* Sound Toggle */}
            <button
              onClick={() => setSoundOn((prev) => !prev)}
              title={soundOn ? "Mute Sound Effects" : "Enable Sound Effects"}
              className="p-2.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-600 dark:text-slate-300 hover:border-blue-500 transition"
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            {/* Light / Dark Theme Toggle */}
            <button
              onClick={toggleTheme}
              title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="p-2.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-amber-400 hover:border-blue-500 transition"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex items-center justify-center p-4">
        {/* LEADERBOARD VIEW */}
        {view === "leaderboard" && (
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-amber-100 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 rounded-2xl text-amber-600 dark:text-amber-400">
                  <Trophy className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Hall of Fame</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Top 10 high scores saved locally
                  </p>
                </div>
              </div>
              {leaderboard.length > 0 && (
                <button
                  onClick={() => {
                    localStorage.removeItem("ai_quiz_leaderboard");
                    setLeaderboard([]);
                  }}
                  className="text-xs font-medium text-slate-400 hover:text-rose-600 transition"
                >
                  Clear History
                </button>
              )}
            </div>

            {leaderboard.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-3">
                <History className="w-10 h-10 mx-auto opacity-50" />
                <p>No quizzes completed yet. Play your first quiz to claim #1!</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {leaderboard.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-2xl"
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                          idx === 0
                            ? "bg-amber-100 text-amber-700 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30"
                            : idx === 1
                            ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                            : idx === 2
                            ? "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-400"
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="font-semibold">{entry.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {entry.topic} •{" "}
                          <span className="text-blue-600 dark:text-blue-400 font-medium">
                            {entry.difficulty}
                          </span>{" "}
                          • {entry.avgTime}s/q
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-600 dark:text-emerald-400">
                        {entry.percentage}%
                      </p>
                      <p className="text-xs text-slate-500">
                        {entry.score}/{entry.total}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* QUIZ FLOW */}
        {view === "quiz" && (
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl transition-colors">
            {/* SETUP SCREEN */}
            {step === "setup" && (
              <form onSubmit={startQuiz} className="space-y-6">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20">
                    <Zap className="w-3.5 h-3.5" /> AI-Powered Assessment Engine
                  </span>
                  <h1 className="text-2xl md:text-3xl font-bold pt-1">Master Any Topic in Seconds</h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Custom AI questions, 50/50 lifeline, live timer & instant explanations.
                  </p>
                </div>

                {error && (
                  <div className="p-3.5 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl text-rose-600 dark:text-rose-400 text-sm">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Player Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Hira"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-blue-600 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Difficulty
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-950 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
                      {["Easy", "Medium", "Hard"].map((lvl) => (
                        <button
                          type="button"
                          key={lvl}
                          onClick={() => setDifficulty(lvl)}
                          className={`py-1.5 rounded-lg text-sm font-semibold transition ${
                            difficulty === lvl
                              ? "bg-blue-600 text-white shadow-sm"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Quiz Topic
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Type any subject, coding language, or trend..."
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-4 py-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-blue-600 transition"
                  />
                  <div className="flex flex-wrap gap-2 mt-3">
                    {SUGGESTED_TOPICS.map((item) => (
                      <button
                        type="button"
                        key={item}
                        onClick={() => setTopic(item)}
                        className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition ${
                          topic === item
                            ? "bg-blue-50 border-blue-600 text-blue-700 dark:bg-blue-600/20 dark:border-blue-500 dark:text-blue-300"
                            : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Quiz Length
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {[5, 10, 15].map((num) => (
                      <button
                        type="button"
                        key={num}
                        onClick={() => setCount(num)}
                        className={`py-2.5 rounded-xl border text-sm font-semibold transition ${
                          count === num
                            ? "bg-blue-50 border-blue-600 text-blue-700 dark:bg-blue-600/20 dark:border-blue-500 dark:text-blue-300"
                            : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        {num} Questions
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition"
                >
                  <Sparkles className="w-5 h-5" /> Launch AI Quiz
                </button>
              </form>
            )}

            {/* LOADING SCREEN */}
            {step === "loading" && (
              <div className="py-16 text-center space-y-4">
                <div className="w-14 h-14 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <h2 className="text-xl font-bold">Crafting &ldquo;{topic}&rdquo; Quiz...</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Generating {count} {difficulty.toLowerCase()} questions with explanations
                </p>
              </div>
            )}

            {/* PLAYING SCREEN */}
            {step === "playing" && quiz[currentIndex] && (
              <div className="space-y-6">
                {/* Top HUD */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg font-bold">
                      Q{currentIndex + 1}/{quiz.length}
                    </span>
                    {streak >= 2 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-100 text-orange-700 border border-orange-200 dark:bg-orange-500/15 dark:border-orange-500/30 dark:text-orange-400 font-semibold text-xs">
                        <Flame className="w-3.5 h-3.5" /> {streak}x Streak
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={lifelineUsed || selectedOption !== null}
                      onClick={useFiftyFifty}
                      title="Eliminate 2 wrong answers (Once per quiz)"
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold transition ${
                        lifelineUsed
                          ? "bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed line-through"
                          : "bg-violet-100 text-violet-700 border-violet-300 hover:bg-violet-200 dark:bg-violet-500/15 dark:border-violet-500/40 dark:text-violet-300"
                      }`}
                    >
                      <Split className="w-3.5 h-3.5" /> 50/50
                    </button>

                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      Score: {score}
                    </span>
                    <span
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono font-bold ${
                        timeLeft <= 5
                          ? "bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 animate-pulse"
                          : "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400"
                      }`}
                    >
                      <Clock className="w-4 h-4" /> {timeLeft}s
                    </span>
                  </div>
                </div>

                {/* Live Timer Bar */}
                <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-1000 linear ${
                      timeLeft <= 5 ? "bg-rose-500" : "bg-blue-600"
                    }`}
                    style={{ width: `${(timeLeft / 20) * 100}%` }}
                  />
                </div>

                <h2 className="text-xl font-bold leading-relaxed">
                  {quiz[currentIndex].question}
                </h2>

                <div className="space-y-3">
                  {quiz[currentIndex].options.map((opt, idx) => {
                    const isHidden = hiddenOptions.includes(opt);
                    const isSelected = selectedOption === opt;
                    const isCorrect = opt === quiz[currentIndex].correctAnswer;
                    let btnStyle =
                      "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-slate-900";

                    if (isHidden) {
                      btnStyle =
                        "bg-slate-100 dark:bg-slate-950/40 border-slate-200 dark:border-slate-900 opacity-30 cursor-not-allowed";
                    } else if (selectedOption !== null) {
                      if (isCorrect)
                        btnStyle =
                          "bg-emerald-50 border-emerald-500 text-emerald-900 dark:bg-emerald-500/15 dark:border-emerald-500 dark:text-emerald-300";
                      else if (isSelected)
                        btnStyle =
                          "bg-rose-50 border-rose-500 text-rose-900 dark:bg-rose-500/15 dark:border-rose-500 dark:text-rose-300";
                      else
                        btnStyle =
                          "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 opacity-50";
                    }

                    return (
                      <button
                        key={idx}
                        disabled={selectedOption !== null || isHidden}
                        onClick={() => handleOptionSelect(opt)}
                        className={`w-full text-left p-4 rounded-2xl border font-medium transition flex items-center justify-between gap-3 ${btnStyle}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className={isHidden ? "line-through" : ""}>{opt}</span>
                        </div>
                        {selectedOption !== null && isCorrect && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                        {selectedOption !== null && isSelected && !isCorrect && (
                          <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-4">
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      <span className="font-bold text-blue-600 dark:text-blue-400">
                        AI Explanation:{" "}
                      </span>
                      {quiz[currentIndex].explanation}
                    </p>
                    <button
                      onClick={nextQuestion}
                      className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition"
                    >
                      {currentIndex + 1 < quiz.length ? "Next Question →" : "View Final Analytics"}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* RESULT & ANALYTICS SCREEN */}
            {step === "result" && (
              <div className="space-y-6">
                <div className="text-center space-y-2.5">
                  <div
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-xs font-bold ${grade.color}`}
                  >
                    <Award className="w-4 h-4" /> {grade.label}
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold">
                    Awesome work, {playerName.trim() || "Challenger"}!
                  </h2>
                </div>

                {/* 4 Analytics Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">
                    <Trophy className="w-5 h-5 text-amber-500 mx-auto mb-1" />
                    <p className="text-lg font-bold">
                      {score}/{quiz.length}
                    </p>
                    <p className="text-xs text-slate-500">Score</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">
                    <BarChart3 className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
                    <p className="text-lg font-bold">{percentage}%</p>
                    <p className="text-xs text-slate-500">Accuracy</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">
                    <Zap className="w-5 h-5 text-blue-500 mx-auto mb-1" />
                    <p className="text-lg font-bold">{avgSpeed}s</p>
                    <p className="text-xs text-slate-500">Avg Speed</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">
                    <Flame className="w-5 h-5 text-orange-500 mx-auto mb-1" />
                    <p className="text-lg font-bold">{bestStreak}x</p>
                    <p className="text-xs text-slate-500">Best Streak</p>
                  </div>
                </div>

                {/* Detailed Review */}
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {answersLog.map((item, i) => (
                    <div
                      key={i}
                      className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm space-y-1.5"
                    >
                      <div className="flex justify-between gap-2">
                        <p className="font-semibold">
                          {i + 1}. {item.question}
                        </p>
                        <span className="text-xs text-slate-400 shrink-0">{item.timeSpent}s</span>
                      </div>
                      <p
                        className={
                          item.isCorrect
                            ? "text-emerald-600 dark:text-emerald-400 font-medium"
                            : "text-rose-600 dark:text-rose-400 font-medium"
                        }
                      >
                        Your Answer: {item.selected}
                      </p>
                      {!item.isCorrect && (
                        <p className="text-emerald-600 dark:text-emerald-400 font-medium">
                          Correct Answer: {item.correct}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                        {item.explanation}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    onClick={copyResult}
                    className="py-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold rounded-xl flex items-center justify-center gap-2 text-sm transition"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                    {copied ? "Copied!" : "Share"}
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="py-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold rounded-xl flex items-center justify-center gap-2 text-sm transition"
                  >
                    <Printer className="w-4 h-4" /> Save PDF
                  </button>
                  <button
                    onClick={() => setStep("setup")}
                    className="py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2 text-sm transition"
                  >
                    <RotateCcw className="w-4 h-4" /> Play Again
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
