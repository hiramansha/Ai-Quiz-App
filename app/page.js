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
  Play,
  Search,
  KeyRound,
  X,
  Star,
  ArrowRight,
} from "lucide-react";

const QUIZ_CATALOG = [
  {
    title: "JavaScript & React",
    subtitle: "Hooks, Closures, ES6 & Next.js",
    emoji: "⚡",
    tag: "Coding",
    gradient: "from-amber-500 to-orange-600",
    badge: "Popular",
  },
  {
    title: "Artificial Intelligence",
    subtitle: "LLMs, Transformers, RAG & Neural Nets",
    emoji: "🤖",
    tag: "Tech",
    gradient: "from-violet-600 to-indigo-600",
    badge: "Trending",
  },
  {
    title: "Space & Astronomy",
    subtitle: "Black Holes, Planets, JWST & Galaxies",
    emoji: "🚀",
    tag: "Science",
    gradient: "from-cyan-500 to-blue-600",
    badge: "New",
  },
  {
    title: "Cybersecurity",
    subtitle: "Encryption, Phishing, TLS & Zero Trust",
    emoji: "🛡️",
    tag: "Security",
    gradient: "from-rose-500 to-pink-600",
    badge: "Pro",
  },
  {
    title: "General Knowledge",
    subtitle: "World Facts, Inventions & Culture",
    emoji: "🌍",
    tag: "Trivia",
    gradient: "from-emerald-500 to-teal-600",
    badge: "Classic",
  },
  {
    title: "Computer Science",
    subtitle: "Algorithms, OS, Networks & Hardware",
    emoji: "💻",
    tag: "CS Core",
    gradient: "from-blue-600 to-indigo-700",
    badge: "Hot",
  },
  {
    title: "World History",
    subtitle: "Empires, Revolutions & Key Milestones",
    emoji: "🏛️",
    tag: "History",
    gradient: "from-orange-500 to-red-600",
    badge: "Quiz",
  },
  {
    title: "Science & Nature",
    subtitle: "Physics, Biology, Chemistry & Earth",
    emoji: "🧬",
    tag: "Nature",
    gradient: "from-green-500 to-emerald-700",
    badge: "Quiz",
  },
  {
    title: "World Geography",
    subtitle: "Capitals, Oceans, Borders & Landmarks",
    emoji: "🗺️",
    tag: "World",
    gradient: "from-sky-500 to-cyan-600",
    badge: "Quiz",
  },
  {
    title: "Mathematics",
    subtitle: "Logic, Probability, Algebra & Numbers",
    emoji: "📐",
    tag: "Logic",
    gradient: "from-purple-600 to-fuchsia-600",
    badge: "Brain",
  },
  {
    title: "Movies & Cinema",
    subtitle: "Blockbusters, Directors & Oscar Winners",
    emoji: "🎬",
    tag: "Entertainment",
    gradient: "from-pink-500 to-rose-600",
    badge: "Fun",
  },
  {
    title: "Sports & Athletics",
    subtitle: "Olympics, Football, Cricket & Champions",
    emoji: "🏆",
    tag: "Sports",
    gradient: "from-yellow-500 to-amber-600",
    badge: "Live",
  },
];

const OPTION_LETTERS = ["A", "B", "C", "D"];
const LETTER_BADGES = [
  "bg-violet-600 text-white",
  "bg-cyan-600 text-white",
  "bg-amber-500 text-white",
  "bg-rose-500 text-white",
];

export default function QuizApp() {
  const [darkMode, setDarkMode] = useState(true);
  const [view, setView] = useState("hub"); // hub | leaderboard
  const [step, setStep] = useState("browse"); // browse | loading | playing | result
  const [playerName, setPlayerName] = useState("Hira");
  const [customTopic, setCustomTopic] = useState("");
  const [activeTopic, setActiveTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [count, setCount] = useState(5);
  const [soundOn, setSoundOn] = useState(true);

  const [userApiKey, setUserApiKey] = useState("");
  const [showKeyModal, setShowKeyModal] = useState(false);

  const [quiz, setQuiz] = useState([]);
  const [quizSource, setQuizSource] = useState("");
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

  const [leaderboard, setLeaderboard] = useState([]);
  const [copied, setCopied] = useState(false);
  const audioCtxRef = useRef(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem("ai_quiz_theme");
    if (savedTheme === "light") {
      setDarkMode(false);
      document.documentElement.classList.remove("dark");
    } else {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    }

    const savedBoard = localStorage.getItem("ai_quiz_leaderboard");
    const savedName = localStorage.getItem("ai_quiz_player");
    const savedKey = localStorage.getItem("ai_quiz_custom_key");
    if (savedBoard) setLeaderboard(JSON.parse(savedBoard));
    if (savedName) setPlayerName(savedName);
    if (savedKey) setUserApiKey(savedKey);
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

  const saveApiKey = (e) => {
    e.preventDefault();
    localStorage.setItem("ai_quiz_custom_key", userApiKey.trim());
    setShowKeyModal(false);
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

  const launchQuiz = async (chosenTopic) => {
    const finalTopic = chosenTopic.trim();
    if (!finalTopic) return;

    const finalName = playerName.trim() || "Challenger";
    localStorage.setItem("ai_quiz_player", finalName);

    setActiveTopic(finalTopic);
    setView("hub");
    setStep("loading");

    try {
      const res = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: finalTopic,
          difficulty,
          count,
          userApiKey,
        }),
      });

      const data = await res.json();
      setQuiz(data.quiz);
      setQuizSource(data.source || "AI Engine");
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
    } catch {
      setStep("browse");
    }
  };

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
      name: playerName.trim() || "Challenger",
      topic: activeTopic,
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
          "text-amber-700 bg-amber-100 border-amber-300 dark:text-amber-300 dark:bg-amber-500/15 dark:border-amber-500/40",
      };
    if (pct >= 75)
      return {
        label: "A-Grade Champion",
        color:
          "text-violet-700 bg-violet-100 border-violet-300 dark:text-violet-300 dark:bg-violet-500/15 dark:border-violet-500/40",
      };
    if (pct >= 50)
      return {
        label: "B-Grade Challenger",
        color:
          "text-cyan-700 bg-cyan-100 border-cyan-300 dark:text-cyan-300 dark:bg-cyan-500/15 dark:border-cyan-500/40",
      };
    return {
      label: "Rookie Explorer",
      color:
        "text-rose-700 bg-rose-100 border-rose-300 dark:text-rose-300 dark:bg-rose-500/15 dark:border-rose-500/40",
    };
  };

  const copyResult = () => {
    const pct = Math.round((score / quiz.length) * 100);
    const text = `QuizForge.ai Challenge\nTopic: ${activeTopic} (${difficulty})\nScore: ${score}/${quiz.length} (${pct}%) | Best Streak: ${bestStreak}x\nCan you beat my score?`;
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
    <div className="min-h-screen bg-[#F4F6FB] text-slate-900 dark:bg-[#090B10] dark:text-slate-100 flex flex-col transition-colors duration-300">
      {/* API KEY MODAL */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#121622] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-violet-600/15 text-violet-600 dark:text-violet-400 rounded-xl">
                  <KeyRound className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg">Custom Gemini Key (Optional)</h3>
              </div>
              <button
                onClick={() => setShowKeyModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              All built-in & trivia quizzes work out-of-the-box without a key! Add your free Google AI Studio key only if you want unlimited custom AI topics.
            </p>
            <form onSubmit={saveApiKey} className="space-y-4">
              <input
                type="password"
                placeholder="AIzaSy..."
                value={userApiKey}
                onChange={(e) => setUserApiKey(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:border-violet-600"
              />
              <div className="flex gap-2">
                {userApiKey && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserApiKey("");
                      localStorage.removeItem("ai_quiz_custom_key");
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-rose-500 hover:bg-rose-500/10"
                  >
                    Remove
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold rounded-xl text-sm shadow-md"
                >
                  Save Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOP NAVBAR */}
      <header className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#090B10]/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            onClick={() => {
              setView("hub");
              setStep("browse");
            }}
            className="flex items-center gap-3 font-extrabold text-xl tracking-tight"
          >
            <div className="w-9 h-9 bg-gradient-to-br from-violet-600 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg shadow-violet-600/25">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span>
              QuizForge
              <span className="bg-gradient-to-r from-violet-600 to-cyan-500 bg-clip-text text-transparent">
                .ai
              </span>
            </span>
          </button>

          <div className="flex items-center gap-2">
            <nav className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <button
                onClick={() => {
                  setView("hub");
                  setStep("browse");
                }}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-bold transition ${
                  view === "hub"
                    ? "bg-white dark:bg-violet-600 text-violet-700 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Explore Quizzes
              </button>
              <button
                onClick={() => setView("leaderboard")}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1.5 transition ${
                  view === "leaderboard"
                    ? "bg-white dark:bg-violet-600 text-violet-700 dark:text-white shadow-sm"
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

            <button
              onClick={() => setShowKeyModal(true)}
              title="Optional AI Key"
              className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
                userApiKey
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-violet-500"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{userApiKey ? "AI Key Active" : "AI Key"}</span>
            </button>

            <button
              onClick={() => setSoundOn((prev) => !prev)}
              className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-300 hover:border-violet-500 transition"
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={toggleTheme}
              title={darkMode ? "Light Mode" : "Dark Mode"}
              className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-amber-400 hover:border-violet-500 transition"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* LEADERBOARD VIEW */}
        {view === "leaderboard" && (
          <div className="max-w-3xl mx-auto bg-white dark:bg-[#121622] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl text-white shadow-lg">
                  <Trophy className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold">Champions Leaderboard</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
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
                  className="text-xs font-semibold text-slate-400 hover:text-rose-500 transition"
                >
                  Reset Board
                </button>
              )}
            </div>

            {leaderboard.length === 0 ? (
              <div className="py-16 text-center text-slate-400 space-y-3">
                <History className="w-11 h-11 mx-auto opacity-40" />
                <p className="font-medium">No scores recorded yet. Play any quiz card to claim #1!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {leaderboard.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-2xl"
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm ${
                          idx === 0
                            ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white"
                            : idx === 1
                            ? "bg-slate-300 text-slate-900"
                            : idx === 2
                            ? "bg-amber-700 text-white"
                            : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="font-bold text-base">{entry.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {entry.topic} •{" "}
                          <span className="text-violet-600 dark:text-violet-400 font-semibold">
                            {entry.difficulty}
                          </span>{" "}
                          • {entry.avgTime}s avg
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                        {entry.percentage}%
                      </p>
                      <p className="text-xs text-slate-500">
                        {entry.score}/{entry.total} correct
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* QUIZ HUB (GAME GALLERY FORMAT) */}
        {view === "hub" && step === "browse" && (
          <div className="space-y-8">
            {/* TOP HERO BANNER */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-700 via-indigo-700 to-cyan-700 p-6 sm:p-10 text-white shadow-2xl">
              <div className="max-w-2xl space-y-4 relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-bold">
                  <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" /> INSTANT PLAY • NO SIGNUP NEEDED
                </div>
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                  Challenge Your Brain. Level Up Fast.
                </h1>
                <p className="text-sm sm:text-base text-white/85 max-w-xl">
                  Pick from 12+ interactive quiz arenas below or generate your own custom topic in 1 click.
                </p>

                {/* Inline Search & Quick Start Bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    launchQuiz(customTopic || "General Knowledge");
                  }}
                  className="flex flex-col sm:flex-row gap-2.5 pt-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Type any custom topic (e.g., Python, Solar System, History)..."
                      value={customTopic}
                      onChange={(e) => setCustomTopic(e.target.value)}
                      className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white text-slate-900 placeholder:text-slate-400 font-medium text-sm focus:outline-none shadow-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold rounded-2xl text-sm flex items-center justify-center gap-2 shadow-lg transition shrink-0"
                  >
                    <Sparkles className="w-4 h-4" /> Start Custom Quiz
                  </button>
                </form>
              </div>
            </div>

            {/* QUICK SETTINGS STRIP (Player Name, Difficulty, Length) */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#121622] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Player:
                </span>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Your Name"
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold w-36 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
                  {["Easy", "Medium", "Hard"].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                        difficulty === lvl
                          ? "bg-violet-600 text-white shadow-sm"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
                  {[5, 10, 15].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCount(num)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                        count === num
                          ? "bg-cyan-600 text-white shadow-sm"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {num} Qs
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 12 INTERACTIVE QUIZ CARDS GRID */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold">Choose a Quiz Arena</h2>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Click any card to play immediately
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {QUIZ_CATALOG.map((item) => (
                  <div
                    key={item.title}
                    onClick={() => launchQuiz(item.title)}
                    className="group cursor-pointer bg-white dark:bg-[#121622] border border-slate-200/90 dark:border-slate-800 hover:border-violet-500 rounded-3xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between gap-5"
                  >
                    <div className="flex items-start justify-between">
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.gradient} flex items-center justify-center text-2xl shadow-md`}
                      >
                        {item.emoji}
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {item.badge}
                      </span>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                        {item.tag}
                      </p>
                      <h3 className="text-lg font-extrabold mt-0.5 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {item.subtitle}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500 dark:text-slate-400">
                        {count} Questions • {difficulty}
                      </span>
                      <span className="inline-flex items-center gap-1 text-violet-600 dark:text-violet-400 group-hover:translate-x-1 transition">
                        Play <Play className="w-3.5 h-3.5 fill-current" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* LOADING SCREEN */}
        {view === "hub" && step === "loading" && (
          <div className="max-w-md mx-auto my-12 bg-white dark:bg-[#121622] border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center shadow-2xl space-y-4">
            <div className="w-14 h-14 border-4 border-violet-600 border-t-cyan-400 rounded-full animate-spin mx-auto" />
            <h2 className="text-xl font-extrabold">Loading &ldquo;{activeTopic}&rdquo;</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Preparing {count} {difficulty.toLowerCase()} questions...
            </p>
          </div>
        )}

        {/* PLAYING ARENA */}
        {view === "hub" && step === "playing" && quiz[currentIndex] && (
          <div className="max-w-3xl mx-auto bg-white dark:bg-[#121622] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="px-3.5 py-1.5 bg-violet-600/10 text-violet-700 dark:text-violet-300 rounded-xl font-extrabold text-sm">
                  Question {currentIndex + 1} / {quiz.length}
                </span>
                <span className="text-xs font-semibold text-slate-400 hidden sm:inline">
                  {quizSource}
                </span>
                {streak >= 2 && (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold text-xs shadow">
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
                      ? "bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed line-through"
                      : "bg-cyan-500/10 border-cyan-500/30 text-cyan-700 dark:text-cyan-400 hover:bg-cyan-500/20"
                  }`}
                >
                  <Split className="w-3.5 h-3.5" /> 50/50
                </button>

                <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                  Score: {score}
                </div>

                <div
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-mono font-extrabold text-sm ${
                    timeLeft <= 5
                      ? "bg-rose-600 text-white animate-pulse"
                      : "bg-slate-900 text-white dark:bg-slate-800"
                  }`}
                >
                  <Clock className="w-4 h-4" /> {timeLeft}s
                </div>
              </div>
            </div>

            <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-1000 linear ${
                  timeLeft <= 5
                    ? "bg-rose-500"
                    : "bg-gradient-to-r from-violet-600 to-cyan-500"
                }`}
                style={{ width: `${(timeLeft / 20) * 100}%` }}
              />
            </div>

            <div className="p-5 bg-slate-50 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-2xl">
              <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">
                {quiz[currentIndex].question}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {quiz[currentIndex].options.map((opt, idx) => {
                const isHidden = hiddenOptions.includes(opt);
                const isSelected = selectedOption === opt;
                const isCorrect = opt === quiz[currentIndex].correctAnswer;

                let cardStyle =
                  "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-violet-500 hover:-translate-y-0.5 shadow-sm";

                if (isHidden) {
                  cardStyle =
                    "bg-slate-100 dark:bg-slate-950 border-slate-200 dark:border-slate-900 opacity-30 cursor-not-allowed";
                } else if (selectedOption !== null) {
                  if (isCorrect)
                    cardStyle =
                      "bg-emerald-50 border-emerald-500 text-emerald-950 dark:bg-emerald-500/20 dark:border-emerald-400 dark:text-emerald-200";
                  else if (isSelected)
                    cardStyle =
                      "bg-rose-50 border-rose-500 text-rose-950 dark:bg-rose-500/20 dark:border-rose-400 dark:text-rose-200";
                  else
                    cardStyle =
                      "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-45";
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
                        className={`w-9 h-9 rounded-xl text-sm font-extrabold flex items-center justify-center shrink-0 ${LETTER_BADGES[idx]}`}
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

            {selectedOption !== null && (
              <div className="p-5 bg-violet-600/5 dark:bg-violet-500/10 border border-violet-500/20 rounded-2xl space-y-4">
                <p className="text-sm leading-relaxed">
                  <span className="font-extrabold text-violet-700 dark:text-violet-300">
                    Explanation:{" "}
                  </span>
                  {quiz[currentIndex].explanation}
                </p>
                <button
                  onClick={nextQuestion}
                  className="w-full py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-extrabold rounded-xl flex items-center justify-center gap-2 shadow-lg transition"
                >
                  {currentIndex + 1 < quiz.length ? "Next Question" : "See Final Results"}{" "}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* RESULT SCREEN */}
        {view === "hub" && step === "result" && (
          <div className="max-w-2xl mx-auto bg-white dark:bg-[#121622] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="text-center space-y-2.5">
              <div
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border text-xs font-extrabold ${grade.color}`}
              >
                <Award className="w-4 h-4" /> {grade.label}
              </div>
              <h2 className="text-3xl font-extrabold">
                Awesome job, {playerName.trim() || "Challenger"}!
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">
                <Trophy className="w-5 h-5 text-amber-500 mx-auto mb-1" />
                <p className="text-xl font-extrabold">
                  {score}/{quiz.length}
                </p>
                <p className="text-xs text-slate-500 font-medium">Score</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">
                <BarChart3 className="w-5 h-5 text-violet-500 mx-auto mb-1" />
                <p className="text-xl font-extrabold">{percentage}%</p>
                <p className="text-xs text-slate-500 font-medium">Accuracy</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">
                <Zap className="w-5 h-5 text-cyan-500 mx-auto mb-1" />
                <p className="text-xl font-extrabold">{avgSpeed}s</p>
                <p className="text-xs text-slate-500 font-medium">Avg Speed</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">
                <Flame className="w-5 h-5 text-rose-500 mx-auto mb-1" />
                <p className="text-xl font-extrabold">{bestStreak}x</p>
                <p className="text-xs text-slate-500 font-medium">Best Streak</p>
              </div>
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {answersLog.map((item, i) => (
                <div
                  key={i}
                  className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm space-y-1.5"
                >
                  <div className="flex justify-between gap-2">
                    <p className="font-bold">
                      {i + 1}. {item.question}
                    </p>
                    <span className="text-xs text-slate-400 shrink-0">{item.timeSpent}s</span>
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
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                    {item.explanation}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                onClick={copyResult}
                className="py-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 text-sm transition"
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
                className="py-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 text-sm transition"
              >
                <Printer className="w-4 h-4" /> Save PDF
              </button>
              <button
                onClick={() => setStep("browse")}
                className="py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-extrabold rounded-xl flex items-center justify-center gap-2 text-sm transition"
              >
                <RotateCcw className="w-4 h-4" /> More Quizzes
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
