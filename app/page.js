"use client";

import { useState, useEffect } from "react";
import { Brain, Clock, CheckCircle2, XCircle, RotateCcw, Sparkles, Trophy } from "lucide-react";

export default function QuizApp() {
  const [step, setStep] = useState("setup"); // setup | loading | playing | result
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [count, setCount] = useState(5);
  const [quiz, setQuiz] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [answersLog, setAnswersLog] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (step !== "playing" || selectedOption !== null) return;

    if (timeLeft === 0) {
      handleOptionSelect("Time Up");
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [step, timeLeft, selectedOption]);

  const startQuiz = async (e) => {
    e.preventDefault();
    if (!topic.trim()) return;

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
      setAnswersLog([]);
      setSelectedOption(null);
      setTimeLeft(20);
      setStep("playing");
    } catch (err) {
      setError(err.message);
      setStep("setup");
    }
  };

  const handleOptionSelect = (option) => {
    if (selectedOption !== null) return;
    setSelectedOption(option);

    const currentQ = quiz[currentIndex];
    const isCorrect = option === currentQ.correctAnswer;
    if (isCorrect) setScore((prev) => prev + 1);

    setAnswersLog((prev) => [
      ...prev,
      {
        question: currentQ.question,
        selected: option,
        correct: currentQ.correctAnswer,
        isCorrect,
        explanation: currentQ.explanation,
      },
    ]);
  };

  const nextQuestion = () => {
    if (currentIndex + 1 < quiz.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setTimeLeft(20);
    } else {
      setStep("result");
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-zinc-950 text-zinc-100">
      <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl p-6 md:p-8 shadow-2xl">
        
        {/* SETUP SCREEN */}
        {step === "setup" && (
          <form onSubmit={startQuiz} className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-600/20 rounded-xl text-indigo-400">
                <Brain className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">AI Quiz Generator</h1>
                <p className="text-sm text-zinc-400">Enter any topic and test your knowledge</p>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">Quiz Topic</label>
              <input
                type="text"
                required
                placeholder="e.g., JavaScript Closures, Space Exploration, World History..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl focus:outline-none focus:border-indigo-500"
                >
                  <option>Easy</option>
                  <option>Medium</option>
                  <option>Hard</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Questions</label>
                <select
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl focus:outline-none focus:border-indigo-500"
                >
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                  <option value={15}>15 Questions</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 font-semibold rounded-xl flex items-center justify-center gap-2 transition"
            >
              <Sparkles className="w-5 h-5" /> Generate AI Quiz
            </button>
          </form>
        )}

        {/* LOADING SCREEN */}
        {step === "loading" && (
          <div className="py-16 text-center space-y-4">
            <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <h2 className="text-xl font-semibold">Crafting your quiz on &ldquo;{topic}&rdquo;...</h2>
            <p className="text-sm text-zinc-400">Generating {count} {difficulty.toLowerCase()} questions with AI</p>
          </div>
        )}

        {/* PLAYING SCREEN */}
        {step === "playing" && quiz[currentIndex] && (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-sm text-zinc-400">
              <span>Question {currentIndex + 1} of {quiz.length}</span>
              <span className={`flex items-center gap-1.5 font-mono font-semibold ${timeLeft <= 5 ? "text-red-400" : "text-indigo-400"}`}>
                <Clock className="w-4 h-4" /> {timeLeft}s
              </span>
            </div>

            <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-indigo-500 h-full transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / quiz.length) * 100}%` }}
              />
            </div>

            <h2 className="text-xl font-semibold leading-relaxed">{quiz[currentIndex].question}</h2>

            <div className="space-y-3">
              {quiz[currentIndex].options.map((opt, idx) => {
                const isSelected = selectedOption === opt;
                const isCorrect = opt === quiz[currentIndex].correctAnswer;
                let btnStyle = "bg-zinc-950 border-zinc-800 hover:border-zinc-600";

                if (selectedOption !== null) {
                  if (isCorrect) btnStyle = "bg-emerald-500/20 border-emerald-500 text-emerald-300";
                  else if (isSelected) btnStyle = "bg-red-500/20 border-red-500 text-red-300";
                  else btnStyle = "bg-zinc-950 border-zinc-800 opacity-50";
                }

                return (
                  <button
                    key={idx}
                    disabled={selectedOption !== null}
                    onClick={() => handleOptionSelect(opt)}
                    className={`w-full text-left p-4 rounded-xl border transition flex items-center justify-between ${btnStyle}`}
                  >
                    <span>{opt}</span>
                    {selectedOption !== null && isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                    {selectedOption !== null && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-red-400 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl space-y-3">
                <p className="text-sm text-zinc-300">
                  <span className="font-semibold text-indigo-400">Explanation: </span>
                  {quiz[currentIndex].explanation}
                </p>
                <button
                  onClick={nextQuestion}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 font-semibold rounded-xl transition"
                >
                  {currentIndex + 1 < quiz.length ? "Next Question" : "View Results"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* RESULT SCREEN */}
        {step === "result" && (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
              <h2 className="text-2xl font-bold">Quiz Completed!</h2>
              <p className="text-zinc-400">
                You scored <span className="text-white font-bold">{score}</span> out of <span className="text-white font-bold">{quiz.length}</span> ({Math.round((score / quiz.length) * 100)}%)
              </p>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {answersLog.map((item, i) => (
                <div key={i} className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl text-sm space-y-1">
                  <p className="font-medium text-zinc-200">{i + 1}. {item.question}</p>
                  <p className={item.isCorrect ? "text-emerald-400" : "text-red-400"}>
                    Your Answer: {item.selected}
                  </p>
                  {!item.isCorrect && (
                    <p className="text-emerald-400">Correct Answer: {item.correct}</p>
                  )}
                </div>
              ))}
            </div>

            <button
              onClick={() => setStep("setup")}
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 font-semibold rounded-xl flex items-center justify-center gap-2 transition"
            >
              <RotateCcw className="w-5 h-5" /> Start Another Quiz
            </button>
          </div>
        )}

      </div>
    </main>
  );
}
