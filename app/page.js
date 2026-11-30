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
  Code2,
  Cpu,
  Globe,
  ShieldCheck,
  BookOpen,
  Lightbulb,
  ArrowRight,
} from "lucide-react";

const CATEGORY_CARDS = [
  { name: "JavaScript & React", tag: "Coding", icon: Code2, color: "text-amber-600 dark:text-amber-400 bg-amber-500/10" },
  { name: "Artificial Intelligence", tag: "Tech", icon: Cpu, color: "text-teal-600 dark:text-teal-400 bg-teal-500/10" },
  { name: "Space & Astronomy", tag: "Science", icon: Globe, color: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10" },
  { name: "Cybersecurity", tag: "Security", icon: ShieldCheck, color: "text-rose-600 dark:text-rose-400 bg-rose-500/10" },
  { name: "World History", tag: "Culture", icon: BookOpen, color: "text-orange-600 dark:text-orange-400 bg-orange-500/10" },
  { name: "Human Psychology", tag: "Mind", icon: Lightbulb, color: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10" },
];

const OPTION_LETTERS = ["A", "B", "C", "D"];
const LETTER_COLORS = [
  "bg-teal-600 text-white",
  "bg-orange-500 text-white",
  "bg-indigo-600 text-white",
  "bg-rose-500 text-white",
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
        particleCount: 100,
        spread: 75,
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
        label: "S-Tier Grandmaster",
        color:
          "text-amber-800 bg-amber-100 border-amber-300 dark:text-amber-300 dark:bg-amber-500/15 dark:border-amber-500/40",
      };
    if (pct >= 75)
      return {
        label: "A-Grade Champion",
        color:
          "text-teal-800 bg-teal-100 border-teal-300 dark:text-teal-300 dark:bg-teal-500/15 dark:border-teal-500/40",
      };
    if (pct >= 50)
      return {
        label: "B-Grade Challenger",
        color:
          "text-orange-800 bg-orange-100 border-orange-300 dark:text-orange-300 dark:bg-orange-500/15 dark:border-orange-500/40",
      };
    return {
      label: "Rookie Explorer",
      color:
        "text-rose-800 bg-rose-100 border-rose-300 dark:text-rose-300 dark:bg-rose-500/15 dark:border-rose-500/40",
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
  const topScore = leaderboard.length > 0 ? `${leaderboard[0].percentage}%` : "—";

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 dark:bg-[#111318] dark:text-stone-100 flex flex-col transition-colors duration-300">
      {/* HEADER */}
      <header className="border-b border-stone-200/80 dark:border-stone-800 bg-[#FAF8F5]/90 dark:bg-[#111318]/90 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            onClick={() => {
              setView("quiz");
              setStep("setup");
            }}
            className="flex items-center gap-3 font-extrabold text-xl tracking-tight"
          >
            <div className="w-9 h-9 bg-teal-700 dark:bg-teal-500 rounded-xl flex items-center justify-center shadow-md shadow-teal-700/20">
              <Brain className="w-5 h-5 text-white dark:text-stone-950" />
            </div>
            <span>
              QuizForge<span className="text-orange-600 dark:text-teal-400">.ai</span>
            </span>
          </button>

          <div className="flex items-center gap-2.5">
            <nav className="flex items-center gap-1 bg-stone-200/70 dark:bg-stone-900 p-1 rounded-xl">
              <button
                onClick={() => setView("quiz")}
                className={`px-4 py-1.5 rounded-lg text-sm font-bold transition ${
                  view === "quiz"
                    ? "bg-white dark:bg-teal-500 text-teal-800 dark:text-stone-950 shadow-sm"
                    : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                Arena
              </button>
              <button
                onClick={() => setView("leaderboard")}
                className={`px-4 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1.5 transition ${
                  view === "leaderboard"
                    ? "bg-white dark:bg-teal-500 text-teal-800 dark:text-stone-950 shadow-sm"
                    : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <Trophy className="w-4 h-4 text-orange-500 dark:text-amber-400" />
                <span>Leaderboard</span>
                {leaderboard.length > 0 && (
                  <span className="text-xs bg-stone-300/70 dark:bg-stone-800 dark:text-stone-200 px-1.5 py-0.5 rounded-full">
                    {leaderboard.length}
                  </span>
                )}
              </button>
            </nav>

            <button
              onClick={() => setSoundOn((prev) => !prev)}
              title={soundOn ? "Mute Sound" : "Enable Sound"}
              className="p-2.5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl text-stone-700 dark:text-stone-300 hover:border-teal-600 transition"
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={toggleTheme}
              title={darkMode ? "Switch to Light Theme" : "Switch to Dark Theme"}
              className="p-2.5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl text-stone-700 dark:text-amber-400 hover:border-teal-600 transition"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN BODY */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8">
        {/* LEADERBOARD VIEW */}
        {view === "leaderboard" && (
          <div className="w-full max-w-3xl bg-white dark:bg-[#181B22] border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="p-3 bg-orange-100 dark:bg-amber-500/15 rounded-2xl text-orange-600 dark:text-amber-400">
                  <Trophy className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold">Champions Leaderboard</h2>
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    Top 10 highest-scoring quiz runs
                  </p>
                </div>
              </div>
              {leaderboard.length > 0 && (
                <button
                  onClick={() => {
                    localStorage.removeItem("ai_quiz_leaderboard");
                    setLeaderboard([]);
                  }}
                  className="text-xs font-semibold text-stone-400 hover:text-rose-600 transition"
                >
                  Reset Board
                </button>
              )}
            </div>

            {leaderboard.length === 0 ? (
              <div className="py-16 text-center text-stone-400 space-y-3">
                <History className="w-11 h-11 mx-auto opacity-40" />
                <p className="font-medium">No scores recorded yet. Complete a quiz to claim #1!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {leaderboard.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-4 bg-[#FAF8F5] dark:bg-stone-900/90 border border-stone-200/80 dark:border-stone-800 rounded-2xl"
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm ${
                          idx === 0
                            ? "bg-amber-400 text-stone-950"
                            : idx === 1
                            ? "bg-stone-300 text-stone-900"
                            : idx === 2
                            ? "bg-orange-400 text-white"
                            : "bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400"
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="font-bold text-base">{entry.name}</p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {entry.topic} •{" "}
                          <span className="text-teal-700 dark:text-teal-400 font-semibold">
                            {entry.difficulty}
                          </span>{" "}
                          • {entry.avgTime}s avg
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-extrabold text-teal-700 dark:text-teal-400">
                        {entry.percentage}%
                      </p>
                      <p className="text-xs text-stone-500">
                        {entry.score}/{entry.total} correct
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SETUP STUDIO (2-COLUMN MODERN LAYOUT) */}
        {view === "quiz" && step === "setup" && (
          <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* LEFT HERO & CATEGORIES COLUMN */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-700/10 dark:bg-teal-400/10 text-teal-800 dark:text-teal-300 text-xs font-bold tracking-wide">
                <Sparkles className="w-3.5 h-3.5" /> INSTANT AI QUIZ STUDIO
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
                Turn any curiosity into a{" "}
                <span className="text-teal-700 dark:text-teal-400 underline decoration-orange-500 decoration-4 underline-offset-8">
                  live challenge.
                </span>
              </h1>

              <p className="text-base text-stone-600 dark:text-stone-400 leading-relaxed max-w-lg">
                Pick a curated track below or enter any custom topic. Race against the 20-second clock, use your 50/50 lifeline, and climb the leaderboard.
              </p>

              {/* Quick Stats Strip */}
              <div className="grid grid-cols-3 gap-3 max-w-md">
                <div className="p-3.5 bg-white dark:bg-[#181B22] border border-stone-200 dark:border-stone-800 rounded-2xl">
                  <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Quizzes Played</p>
                  <p className="text-xl font-extrabold mt-0.5">{leaderboard.length}</p>
                </div>
                <div className="p-3.5 bg-white dark:bg-[#181B22] border border-stone-200 dark:border-stone-800 rounded-2xl">
                  <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Personal Best</p>
                  <p className="text-xl font-extrabold text-teal-700 dark:text-teal-400 mt-0.5">{topScore}</p>
                </div>
                <div className="p-3.5 bg-white dark:bg-[#181B22] border border-stone-200 dark:border-stone-800 rounded-2xl">
                  <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Lifeline</p>
                  <p className="text-xl font-extrabold text-orange-600 dark:text-orange-400 mt-0.5">50 / 50</p>
                </div>
              </div>

              {/* Curated Category Grid */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  Popular Tracks (Click to Select)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {CATEGORY_CARDS.map((cat) => {
                    const Icon = cat.icon;
                    const active = topic === cat.name;
                    return (
                      <button
                        type="button"
                        key={cat.name}
                        onClick={() => setTopic(cat.name)}
                        className={`p-3 rounded-2xl border text-left transition flex items-start gap-2.5 ${
                          active
                            ? "bg-teal-700 text-white border-teal-700 dark:bg-teal-500 dark:text-stone-950 dark:border-teal-500 shadow-md"
                            : "bg-white dark:bg-[#181B22] border-stone-200 dark:border-stone-800 hover:border-teal-600/50"
                        }`}
                      >
                        <div className={`p-2 rounded-xl shrink-0 ${active ? "bg-white/20 text-white dark:text-stone-950" : cat.color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{cat.name}</p>
                          <p className={`text-[11px] ${active ? "text-white/80 dark:text-stone-900" : "text-stone-400"}`}>
                            {cat.tag}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT QUIZ CONFIGURATOR CARD */}
            <div className="lg:col-span-6">
              <form
                onSubmit={startQuiz}
                className="bg-white dark:bg-[#181B22] border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6"
              >
                <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-4">
                  <div>
                    <h2 className="text-xl font-extrabold">Configure Session</h2>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Customize your AI challenge settings
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs font-bold">
                    20s / Question
                  </span>
                </div>

                {error && (
                  <div className="p-3.5 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl text-rose-600 dark:text-rose-400 text-sm font-medium">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
                    Your Display Name
                  </label>
                  <input
                    type="text"
                    placeholder="Enter your name (e.g., Hira)"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full px-4 py-3 bg-[#FAF8F5] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl font-medium focus:outline-none focus:border-teal-600 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
                    Custom Topic
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Next.js App Router, Solar System, World Cup..."
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-4 py-3.5 bg-[#FAF8F5] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl font-medium focus:outline-none focus:border-teal-600 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
                      Difficulty
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 bg-[#FAF8F5] dark:bg-stone-900 p-1.5 rounded-xl border border-stone-200 dark:border-stone-800">
                      {["Easy", "Medium", "Hard"].map((lvl) => (
                        <button
                          type="button"
                          key={lvl}
                          onClick={() => setDifficulty(lvl)}
                          className={`py-2 rounded-lg text-xs font-bold transition ${
                            difficulty === lvl
                              ? "bg-teal-700 dark:bg-teal-500 text-white dark:text-stone-950 shadow-sm"
                              : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
                      Questions
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 bg-[#FAF8F5] dark:bg-stone-900 p-1.5 rounded-xl border border-stone-200 dark:border-stone-800">
                      {[5, 10, 15].map((num) => (
                        <button
                          type="button"
                          key={num}
                          onClick={() => setCount(num)}
                          className={`py-2 rounded-lg text-xs font-bold transition ${
                            count === num
                              ? "bg-orange-500 text-white shadow-sm"
                              : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white"
                          }`}
                        >
                          {num} Qs
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-stone-950 font-extrabold text-base rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-teal-700/20 transition"
                >
                  Start Quiz Challenge <ArrowRight className="w-5 h-5" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* LOADING SCREEN */}
        {view === "quiz" && step === "loading" && (
          <div className="w-full max-w-md bg-white dark:bg-[#181B22] border border-stone-200 dark:border-stone-800 rounded-3xl p-10 text-center shadow-xl space-y-4">
            <div className="w-14 h-14 border-4 border-teal-600 dark:border-teal-400 border-t-transparent rounded-full animate-spin mx-auto" />
            <h2 className="text-xl font-extrabold">Building &ldquo;{topic}&rdquo;</h2>
            <p className="text-sm text-stone-500 dark:text-stone-400">
              AI is generating {count} {difficulty.toLowerCase()} questions with explanations...
            </p>
          </div>
        )}

        {/* ACTIVE QUIZ ARENA */}
        {view === "quiz" && step === "playing" && quiz[currentIndex] && (
          <div className="w-full max-w-3xl bg-white dark:bg-[#181B22] border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            {/* Top Game HUD */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="px-3.5 py-1.5 bg-teal-700/10 dark:bg-teal-400/10 text-teal-800 dark:text-teal-300 rounded-xl font-extrabold text-sm">
                  Question {currentIndex + 1} / {quiz.length}
                </span>
                {streak >= 2 && (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-orange-500 text-white font-bold text-xs shadow-sm">
                    <Flame className="w-3.5 h-3.5" /> {streak}x Streak
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={lifelineUsed || selectedOption !== null}
                  onClick={useFiftyFifty}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                    lifelineUsed
                      ? "bg-stone-100 dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-400 cursor-not-allowed line-through"
                      : "bg-orange-500/10 border-orange-500/30 text-orange-600 dark:text-orange-400 hover:bg-orange-500/20"
                  }`}
                >
                  <Split className="w-3.5 h-3.5" /> 50/50
                </button>

                <div className="px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-900 font-extrabold text-sm text-teal-700 dark:text-teal-400">
                  Score: {score}
                </div>

                <div
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-mono font-extrabold text-sm ${
                    timeLeft <= 5
                      ? "bg-rose-600 text-white animate-pulse"
                      : "bg-stone-900 text-white dark:bg-stone-800"
                  }`}
                >
                  <Clock className="w-4 h-4" /> {timeLeft}s
                </div>
              </div>
            </div>

            {/* Timer Progress Bar */}
            <div className="w-full bg-stone-200 dark:bg-stone-800 h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-1000 linear ${
                  timeLeft <= 5 ? "bg-rose-500" : "bg-teal-600 dark:bg-teal-400"
                }`}
                style={{ width: `${(timeLeft / 20) * 100}%` }}
              />
            </div>

            {/* Question Card */}
            <div className="p-5 bg-[#FAF8F5] dark:bg-stone-900/90 border border-stone-200/80 dark:border-stone-800 rounded-2xl">
              <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">
                {quiz[currentIndex].question}
              </h2>
            </div>

            {/* Colorful A/B/C/D Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {quiz[currentIndex].options.map((opt, idx) => {
                const isHidden = hiddenOptions.includes(opt);
                const isSelected = selectedOption === opt;
                const isCorrect = opt === quiz[currentIndex].correctAnswer;

                let cardStyle =
                  "bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 hover:border-teal-600 dark:hover:border-teal-400 hover:-translate-y-0.5 shadow-sm";

                if (isHidden) {
                  cardStyle =
                    "bg-stone-100 dark:bg-stone-950 border-stone-200 dark:border-stone-900 opacity-30 cursor-not-allowed";
                } else if (selectedOption !== null) {
                  if (isCorrect)
                    cardStyle =
                      "bg-emerald-50 border-emerald-500 text-emerald-950 dark:bg-emerald-500/20 dark:border-emerald-400 dark:text-emerald-200";
                  else if (isSelected)
                    cardStyle =
                      "bg-rose-50 border-rose-500 text-rose-950 dark:bg-rose-500/20 dark:border-rose-400 dark:text-rose-200";
                  else
                    cardStyle =
                      "bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 opacity-45";
                }

                return (
                  <button
                    key={idx}
                    disabled={selectedOption !== null || isHidden}
                    onClick={() => handleOptionSelect(opt)}
                    className={`w-full text-left p-4 rounded-2xl border-2 font-semibold transition-all flex items-center justify-between gap-3 ${cardStyle}`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`w-9 h-9 rounded-xl text-sm font-extrabold flex items-center justify-center shrink-0 ${LETTER_COLORS[idx]}`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className={`text-sm sm:text-base ${isHidden ? "line-through" : ""}`}>
                        {opt}
                      </span>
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

            {/* Instant AI Explanation Drawer */}
            {selectedOption !== null && (
              <div className="p-5 bg-teal-700/5 dark:bg-teal-500/10 border border-teal-700/20 dark:border-teal-400/20 rounded-2xl space-y-4">
                <p className="text-sm leading-relaxed">
                  <span className="font-extrabold text-teal-800 dark:text-teal-300">
                    Why this is right:{" "}
                  </span>
                  {quiz[currentIndex].explanation}
                </p>
                <button
                  onClick={nextQuestion}
                  className="w-full py-3.5 bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-stone-950 font-extrabold rounded-xl flex items-center justify-center gap-2 transition"
                >
                  {currentIndex + 1 < quiz.length ? "Next Question" : "See Final Results"}{" "}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* RESULT & ANALYTICS SCREEN */}
        {view === "quiz" && step === "result" && (
          <div className="w-full max-w-2xl bg-white dark:bg-[#181B22] border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="text-center space-y-2.5">
              <div
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border text-xs font-extrabold ${grade.color}`}
              >
                <Award className="w-4 h-4" /> {grade.label}
              </div>
              <h2 className="text-3xl font-extrabold">
                Well played, {playerName.trim() || "Challenger"}!
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 bg-[#FAF8F5] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-center">
                <Trophy className="w-5 h-5 text-orange-500 mx-auto mb-1" />
                <p className="text-xl font-extrabold">
                  {score}/{quiz.length}
                </p>
                <p className="text-xs text-stone-500 font-medium">Score</p>
              </div>
              <div className="p-4 bg-[#FAF8F5] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-center">
                <BarChart3 className="w-5 h-5 text-teal-600 mx-auto mb-1" />
                <p className="text-xl font-extrabold">{percentage}%</p>
                <p className="text-xs text-stone-500 font-medium">Accuracy</p>
              </div>
              <div className="p-4 bg-[#FAF8F5] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-center">
                <Zap className="w-5 h-5 text-indigo-500 mx-auto mb-1" />
                <p className="text-xl font-extrabold">{avgSpeed}s</p>
                <p className="text-xs text-stone-500 font-medium">Avg Speed</p>
              </div>
              <div className="p-4 bg-[#FAF8F5] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-center">
                <Flame className="w-5 h-5 text-rose-500 mx-auto mb-1" />
                <p className="text-xl font-extrabold">{bestStreak}x</p>
                <p className="text-xs text-stone-500 font-medium">Best Streak</p>
              </div>
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {answersLog.map((item, i) => (
                <div
                  key={i}
                  className="p-4 bg-[#FAF8F5] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-sm space-y-1.5"
                >
                  <div className="flex justify-between gap-2">
                    <p className="font-bold">
                      {i + 1}. {item.question}
                    </p>
                    <span className="text-xs text-stone-400 shrink-0">{item.timeSpent}s</span>
                  </div>
                  <p
                    className={
                      item.isCorrect
                        ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                        : "text-rose-600 dark:text-rose-400 font-semibold"
                    }
                  >
                    Your Answer: {item.selected}
                  </p>
                  {!item.isCorrect && (
                    <p className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      Correct Answer: {item.correct}
                    </p>
                  )}
                  <p className="text-xs text-stone-500 dark:text-stone-400 pt-1">
                    {item.explanation}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                onClick={copyResult}
                className="py-3.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 font-bold rounded-xl flex items-center justify-center gap-2 text-sm transition"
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
                className="py-3.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 font-bold rounded-xl flex items-center justify-center gap-2 text-sm transition"
              >
                <Printer className="w-4 h-4" /> Save PDF
              </button>
              <button
                onClick={() => setStep("setup")}
                className="py-3.5 bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-stone-950 font-extrabold rounded-xl flex items-center justify-center gap-2 text-sm transition"
              >
                <RotateCcw className="w-4 h-4" /> Play Again
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
