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

  // Synthesized Web Audio Sound Effects (No external MP3 needed)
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
          osc.frequency.setValueAtTime(523.25, now); // C5
          osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
          osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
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
        // Ignore audio errors if blocked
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

  // Countdown Timer + Urgent Tick Sound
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

  // Keyboard shortcuts (1-4 to select, Enter for next)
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

  // 50/50 Lifeline Handler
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
      return { label: "S-Tier Master", color: "text-amber-300 bg-amber-500/15 border-amber-500/40" };
    if (pct >= 75)
      return { label: "A-Grade Pro", color: "text-emerald-300 bg-emerald-500/15 border-emerald-500/40" };
    if (pct >= 50)
      return { label: "B-Grade Solid", color: "text-indigo-300 bg-indigo-500/15 border-indigo-500/40" };
    return { label: "Keep Practicing", color: "text-rose-300 bg-rose-500/15 border-rose-500/40" };
  };

  const copyResult = () => {
    const pct = Math.round((score / quiz.length) * 100);
    const text = `🧠 QuizForge.ai Challenge\n📌 Topic: ${topic} (${difficulty})\n🏆 Score: ${score}/${quiz.length} (${pct}%) | 🔥 Best Streak: ${bestStreak}\nCan you beat my score?`;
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
    <div className="min-h-screen bg-[#060609] text-zinc-100 flex flex-col relative overflow-x-hidden">
      {/* Ambient Background Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[320px] bg-indigo-600/15 blur-[130px] rounded-full" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[300px] bg-violet-600/10 blur-[120px] rounded-full" />
      </div>

      {/* TOP NAVIGATION BAR */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <button
            onClick={() => {
              setView("quiz");
              setStep("setup");
            }}
            className="flex items-center gap-2.5 font-bold text-lg tracking-tight"
          >
            <div className="p-2 bg-gradient-to-tr from-indigo-600 to-violet-500 rounded-xl shadow-lg shadow-indigo-500/25">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span>
              QuizForge<span className="text-indigo-400">.ai</span>
            </span>
          </button>

          <div className="flex items-center gap-2">
            <nav className="flex items-center gap-1 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800">
              <button
                onClick={() => setView("quiz")}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition ${
                  view === "quiz"
                    ? "bg-indigo-600 text-white shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Play
              </button>
              <button
                onClick={() => setView("leaderboard")}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
                  view === "leaderboard"
                    ? "bg-indigo-600 text-white shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">Leaderboard</span>
                {leaderboard.length > 0 && (
                  <span className="text-xs bg-zinc-800 px-1.5 py-0.5 rounded-full">
                    {leaderboard.length}
                  </span>
                )}
              </button>
            </nav>

            <button
              onClick={() => setSoundOn((prev) => !prev)}
              title={soundOn ? "Mute Sound Effects" : "Enable Sound Effects"}
              className="p-2.5 bg-zinc-900/90 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white transition"
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-indigo-400" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex items-center justify-center p-4 z-10">
        {/* LEADERBOARD VIEW */}
        {view === "leaderboard" && (
          <div className="w-full max-w-2xl bg-zinc-900/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-amber-400">
                  <Trophy className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Hall of Fame</h2>
                  <p className="text-sm text-zinc-400">Top 10 high scores on this device</p>
                </div>
              </div>
              {leaderboard.length > 0 && (
                <button
                  onClick={() => {
                    localStorage.removeItem("ai_quiz_leaderboard");
                    setLeaderboard([]);
                  }}
                  className="text-xs text-zinc-500 hover:text-red-400 transition"
                >
                  Clear History
                </button>
              )}
            </div>

            {leaderboard.length === 0 ? (
              <div className="py-12 text-center text-zinc-500 space-y-3">
                <History className="w-10 h-10 mx-auto opacity-40" />
                <p>No quizzes completed yet. Play your first quiz to claim #1!</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {leaderboard.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-4 bg-zinc-950/90 border border-zinc-800/90 rounded-2xl"
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                          idx === 0
                            ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                            : idx === 1
                            ? "bg-zinc-400/20 text-zinc-300"
                            : idx === 2
                            ? "bg-orange-500/20 text-orange-400"
                            : "bg-zinc-900 text-zinc-500"
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="font-semibold text-zinc-100">{entry.name}</p>
                        <p className="text-xs text-zinc-400">
                          {entry.topic} • <span className="text-indigo-400">{entry.difficulty}</span> •{" "}
                          {entry.avgTime}s/q
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-400">{entry.percentage}%</p>
                      <p className="text-xs text-zinc-500">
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
          <div className="w-full max-w-2xl bg-zinc-900/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 md:p-8 shadow-2xl">
            {/* SETUP SCREEN */}
            {step === "setup" && (
              <form onSubmit={startQuiz} className="space-y-6">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    <Zap className="w-3.5 h-3.5" /> AI-Powered Assessment Engine
                  </span>
                  <h1 className="text-2xl md:text-3xl font-bold pt-1">Master Any Topic in Seconds</h1>
                  <p className="text-sm text-zinc-400">
                    Custom AI questions, 50/50 lifeline, live timer & instant explanations.
                  </p>
                </div>

                {error && (
                  <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                      Player Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Hira"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="w-full px-4 py-3 bg-zinc-950/90 border border-zinc-800 rounded-xl focus:outline-none focus:border-indigo-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                      Difficulty
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 bg-zinc-950/90 p-1.5 rounded-xl border border-zinc-800">
                      {["Easy", "Medium", "Hard"].map((lvl) => (
                        <button
                          type="button"
                          key={lvl}
                          onClick={() => setDifficulty(lvl)}
                          className={`py-1.5 rounded-lg text-sm font-medium transition ${
                            difficulty === lvl
                              ? "bg-indigo-600 text-white shadow"
                              : "text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                    Quiz Topic
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Type any subject, coding language, or trend..."
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-4 py-3.5 bg-zinc-950/90 border border-zinc-800 rounded-xl focus:outline-none focus:border-indigo-500 transition"
                  />
                  <div className="flex flex-wrap gap-2 mt-3">
                    {SUGGESTED_TOPICS.map((item) => (
                      <button
                        type="button"
                        key={item}
                        onClick={() => setTopic(item)}
                        className={`text-xs px-3 py-1.5 rounded-lg border transition ${
                          topic === item
                            ? "bg-indigo-600/20 border-indigo-500 text-indigo-300"
                            : "bg-zinc-950/80 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                    Quiz Length
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {[5, 10, 15].map((num) => (
                      <button
                        type="button"
                        key={num}
                        onClick={() => setCount(num)}
                        className={`py-2.5 rounded-xl border text-sm font-medium transition ${
                          count === num
                            ? "bg-indigo-600/20 border-indigo-500 text-indigo-300"
                            : "bg-zinc-950/80 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                        }`}
                      >
                        {num} Questions
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition"
                >
                  <Sparkles className="w-5 h-5" /> Launch AI Quiz
                </button>
              </form>
            )}

            {/* LOADING SCREEN */}
            {step === "loading" && (
              <div className="py-16 text-center space-y-4">
                <div className="w-14 h-14 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
                <h2 className="text-xl font-bold">Crafting &ldquo;{topic}&rdquo; Quiz...</h2>
                <p className="text-sm text-zinc-400">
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
                    <span className="px-2.5 py-1 bg-zinc-800 rounded-lg font-semibold text-zinc-200">
                      Q{currentIndex + 1}/{quiz.length}
                    </span>
                    {streak >= 2 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-500/15 border border-orange-500/30 text-orange-400 font-semibold text-xs">
                        <Flame className="w-3.5 h-3.5" /> {streak}x Streak
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    {/* 50/50 Lifeline Button */}
                    <button
                      type="button"
                      disabled={lifelineUsed || selectedOption !== null}
                      onClick={useFiftyFifty}
                      title="Eliminate 2 wrong answers (Once per quiz)"
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition ${
                        lifelineUsed
                          ? "bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed line-through"
                          : "bg-violet-500/15 border-violet-500/40 text-violet-300 hover:bg-violet-500/25"
                      }`}
                    >
                      <Split className="w-3.5 h-3.5" /> 50/50
                    </button>

                    <span className="text-emerald-400 font-semibold">Score: {score}</span>
                    <span
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono font-bold ${
                        timeLeft <= 5
                          ? "bg-red-500/20 text-red-400 animate-pulse"
                          : "bg-indigo-500/10 text-indigo-400"
                      }`}
                    >
                      <Clock className="w-4 h-4" /> {timeLeft}s
                    </span>
                  </div>
                </div>

                {/* Live Timer Bar */}
                <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-1000 linear ${
                      timeLeft <= 5 ? "bg-red-500" : "bg-indigo-500"
                    }`}
                    style={{ width: `${(timeLeft / 20) * 100}%` }}
                  />
                </div>

                <h2 className="text-xl font-semibold leading-relaxed">
                  {quiz[currentIndex].question}
                </h2>

                <div className="space-y-3">
                  {quiz[currentIndex].options.map((opt, idx) => {
                    const isHidden = hiddenOptions.includes(opt);
                    const isSelected = selectedOption === opt;
                    const isCorrect = opt === quiz[currentIndex].correctAnswer;
                    let btnStyle =
                      "bg-zinc-950/90 border-zinc-800 hover:border-indigo-500/60 hover:bg-zinc-900";

                    if (isHidden) {
                      btnStyle = "bg-zinc-950/40 border-zinc-900 opacity-25 cursor-not-allowed";
                    } else if (selectedOption !== null) {
                      if (isCorrect)
                        btnStyle = "bg-emerald-500/15 border-emerald-500 text-emerald-300";
                      else if (isSelected)
                        btnStyle = "bg-red-500/15 border-red-500 text-red-300";
                      else btnStyle = "bg-zinc-950 border-zinc-800/50 opacity-45";
                    }

                    return (
                      <button
                        key={idx}
                        disabled={selectedOption !== null || isHidden}
                        onClick={() => handleOptionSelect(opt)}
                        className={`w-full text-left p-4 rounded-2xl border transition flex items-center justify-between gap-3 ${btnStyle}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-mono flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className={isHidden ? "line-through" : ""}>{opt}</span>
                        </div>
                        {selectedOption !== null && isCorrect && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        )}
                        {selectedOption !== null && isSelected && !isCorrect && (
                          <XCircle className="w-5 h-5 text-red-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="p-4 bg-zinc-950/90 border border-zinc-800 rounded-2xl space-y-4">
                    <p className="text-sm text-zinc-300 leading-relaxed">
                      <span className="font-semibold text-indigo-400">AI Explanation: </span>
                      {quiz[currentIndex].explanation}
                    </p>
                    <button
                      onClick={nextQuestion}
                      className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 font-semibold rounded-xl transition"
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
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-xs font-semibold ${grade.color}`}
                  >
                    <Award className="w-4 h-4" /> {grade.label}
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold">
                    Awesome work, {playerName.trim() || "Challenger"}!
                  </h2>
                </div>

                {/* 4 Analytics Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 bg-zinc-950/90 border border-zinc-800 rounded-2xl text-center">
                    <Trophy className="w-5 h-5 text-amber-400 mx-auto mb-1" />
                    <p className="text-lg font-bold">
                      {score}/{quiz.length}
                    </p>
                    <p className="text-xs text-zinc-400">Score</p>
                  </div>
                  <div className="p-3.5 bg-zinc-950/90 border border-zinc-800 rounded-2xl text-center">
                    <BarChart3 className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
                    <p className="text-lg font-bold">{percentage}%</p>
                    <p className="text-xs text-zinc-400">Accuracy</p>
                  </div>
                  <div className="p-3.5 bg-zinc-950/90 border border-zinc-800 rounded-2xl text-center">
                    <Zap className="w-5 h-5 text-indigo-400 mx-auto mb-1" />
                    <p className="text-lg font-bold">{avgSpeed}s</p>
                    <p className="text-xs text-zinc-400">Avg Speed</p>
                  </div>
                  <div className="p-3.5 bg-zinc-950/90 border border-zinc-800 rounded-2xl text-center">
                    <Flame className="w-5 h-5 text-orange-400 mx-auto mb-1" />
                    <p className="text-lg font-bold">{bestStreak}x</p>
                    <p className="text-xs text-zinc-400">Best Streak</p>
                  </div>
                </div>

                {/* Detailed Review */}
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {answersLog.map((item, i) => (
                    <div
                      key={i}
                      className="p-4 bg-zinc-950/90 border border-zinc-800 rounded-2xl text-sm space-y-1.5"
                    >
                      <div className="flex justify-between gap-2">
                        <p className="font-medium text-zinc-200">
                          {i + 1}. {item.question}
                        </p>
                        <span className="text-xs text-zinc-500 shrink-0">{item.timeSpent}s</span>
                      </div>
                      <p className={item.isCorrect ? "text-emerald-400" : "text-red-400"}>
                        Your Answer: {item.selected}
                      </p>
                      {!item.isCorrect && (
                        <p className="text-emerald-400">Correct Answer: {item.correct}</p>
                      )}
                      <p className="text-xs text-zinc-400 pt-1">{item.explanation}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    onClick={copyResult}
                    className="py-3.5 bg-zinc-800 hover:bg-zinc-700 font-semibold rounded-xl flex items-center justify-center gap-2 text-sm transition"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
                    {copied ? "Copied!" : "Share"}
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="py-3.5 bg-zinc-800 hover:bg-zinc-700 font-semibold rounded-xl flex items-center justify-center gap-2 text-sm transition"
                  >
                    <Printer className="w-4 h-4" /> Save PDF
                  </button>
                  <button
                    onClick={() => setStep("setup")}
                    className="py-3.5 bg-indigo-600 hover:bg-indigo-500 font-semibold rounded-xl flex items-center justify-center gap-2 text-sm transition"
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
