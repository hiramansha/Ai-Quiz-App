import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";

const BUILTIN_QUIZZES = {
  "JavaScript & React": [
    {
      question: "Which hook is used to perform side effects in a React functional component?",
      options: ["useState", "useEffect", "useMemo", "useRef"],
      correctAnswer: "useEffect",
      explanation: "useEffect handles side effects like data fetching, subscriptions, and DOM updates after render.",
    },
    {
      question: "What does the '===' operator check in JavaScript?",
      options: ["Value only", "Type only", "Both value and type", "Memory reference only"],
      correctAnswer: "Both value and type",
      explanation: "Strict equality (===) compares both value and data type without performing type coercion.",
    },
    {
      question: "Which method creates a new array by transforming every element in an existing array?",
      options: ["forEach()", "filter()", "map()", "reduce()"],
      correctAnswer: "map()",
      explanation: "Array.prototype.map() returns a brand-new array containing the results of calling a function on every element.",
    },
    {
      question: "In Next.js App Router, which file defines the UI for a specific route segment?",
      options: ["index.js", "route.js", "page.js", "layout.js"],
      correctAnswer: "page.js",
      explanation: "page.js makes a route segment publicly accessible and renders its unique UI.",
    },
    {
      question: "What is a closure in JavaScript?",
      options: [
        "A function bundled with its lexical environment",
        "A way to close browser tabs",
        "A private class constructor",
        "An async error handler",
      ],
      correctAnswer: "A function bundled with its lexical environment",
      explanation: "A closure allows an inner function to access variables from its outer function even after the outer function has returned.",
    },
  ],
  "Artificial Intelligence": [
    {
      question: "What does 'LLM' stand for in modern generative AI?",
      options: ["Linear Logic Machine", "Large Language Model", "Low Latency Memory", "Layered Learning Matrix"],
      correctAnswer: "Large Language Model",
      explanation: "LLMs are deep learning models trained on massive text datasets to understand and generate human-like language.",
    },
    {
      question: "Which architecture introduced the self-attention mechanism used in GPT and Gemini?",
      options: ["Convolutional Neural Network", "Recurrent Neural Network", "Transformer", "Random Forest"],
      correctAnswer: "Transformer",
      explanation: "Introduced in 2017, the Transformer architecture relies on self-attention to process sequences in parallel.",
    },
    {
      question: "What is 'overfitting' in machine learning?",
      options: [
        "Model performs well on training data but poorly on unseen data",
        "Model takes too long to download",
        "Dataset has too few columns",
        "GPU runs out of memory",
      ],
      correctAnswer: "Model performs well on training data but poorly on unseen data",
      explanation: "Overfitting happens when a model memorizes noise in training data instead of learning general patterns.",
    },
    {
      question: "Which technique reduces the risk of AI models generating fabricated facts?",
      options: ["Overclocking", "Retrieval-Augmented Generation (RAG)", "Minification", "Image Compression"],
      correctAnswer: "Retrieval-Augmented Generation (RAG)",
      explanation: "RAG grounds AI answers by retrieving verified external documents before generating a response.",
    },
    {
      question: "Who proposed the famous test for machine intelligence in 1950?",
      options: ["Alan Turing", "John McCarthy", "Geoffrey Hinton", "Ada Lovelace"],
      correctAnswer: "Alan Turing",
      explanation: "Alan Turing proposed the Imitation Game (Turing Test) to evaluate whether a machine can exhibit human-like intelligence.",
    },
  ],
  "Space & Astronomy": [
    {
      question: "Which planet in our solar system has the most moons?",
      options: ["Jupiter", "Saturn", "Uranus", "Neptune"],
      correctAnswer: "Saturn",
      explanation: "Saturn leads the solar system with over 140 confirmed moons, surpassing Jupiter.",
    },
    {
      question: "What is the boundary around a black hole beyond which nothing can escape?",
      options: ["Photon Sphere", "Event Horizon", "Accretion Disk", "Singularity Ring"],
      correctAnswer: "Event Horizon",
      explanation: "Once matter or light crosses the event horizon, the escape velocity exceeds the speed of light.",
    },
    {
      question: "Which telescope succeeded the Hubble Space Telescope in infrared astronomy?",
      options: ["Kepler", "James Webb Space Telescope", "Chandra", "Spitzer"],
      correctAnswer: "James Webb Space Telescope",
      explanation: "Launched in December 2021, JWST observes the early universe primarily in infrared wavelengths.",
    },
    {
      question: "How long does light from the Sun take to reach Earth?",
      options: ["8 seconds", "8 minutes 20 seconds", "1 hour", "24 minutes"],
      correctAnswer: "8 minutes 20 seconds",
      explanation: "Sunlight travels roughly 150 million kilometers at 300,000 km/s, taking about 8 minutes and 20 seconds.",
    },
    {
      question: "Which galaxy is on a collision course with the Milky Way?",
      options: ["Triangulum", "Andromeda", "Whirlpool", "Sombrero"],
      correctAnswer: "Andromeda",
      explanation: "The Andromeda Galaxy (M31) is approaching the Milky Way and will merge with it in about 4.5 billion years.",
    },
  ],
  "Cybersecurity": [
    {
      question: "What type of attack tricks users into revealing passwords via fake emails or websites?",
      options: ["DDoS", "Phishing", "SQL Injection", "Brute Force"],
      correctAnswer: "Phishing",
      explanation: "Phishing uses deceptive messages pretending to be trusted entities to steal sensitive credentials.",
    },
    {
      question: "What does HTTPS use to encrypt data between a browser and a web server?",
      options: ["FTP", "TLS / SSL", "SMTP", "DNS"],
      correctAnswer: "TLS / SSL",
      explanation: "Transport Layer Security (TLS) encrypts HTTP traffic to ensure privacy and data integrity.",
    },
    {
      question: "Which security principle grants users only the minimum access needed for their job?",
      options: ["Zero Trust", "Least Privilege", "Defense in Depth", "Air Gapping"],
      correctAnswer: "Least Privilege",
      explanation: "The Principle of Least Privilege limits damage from accidents or compromised accounts.",
    },
    {
      question: "What is '2FA' in account security?",
      options: ["Two-Firewall Architecture", "Two-Factor Authentication", "Twice-Failed Access", "Token File Authorization"],
      correctAnswer: "Two-Factor Authentication",
      explanation: "2FA adds a second verification step (like an authenticator code) beyond just a password.",
    },
    {
      question: "Which vulnerability allows attackers to execute malicious database queries via input fields?",
      options: ["XSS", "CSRF", "SQL Injection", "Buffer Overflow"],
      correctAnswer: "SQL Injection",
      explanation: "SQL Injection occurs when untrusted user input is concatenated directly into database queries.",
    },
  ],
};

function decodeHtml(str) {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&rsquo;/g, "'")
    .replace(/&ldquo;/g, '"')
    .replace(/&rdquo;/g, '"');
}

export async function POST(req) {
  try {
    const { topic, difficulty, count, userApiKey } = await req.json();
    const apiKey = (userApiKey && userApiKey.trim()) || process.env.GEMINI_API_KEY;

    // 1. If Gemini API Key exists, generate custom AI quiz
    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const prompt = `Generate a ${difficulty} level quiz about "${topic}" with ${count} multiple-choice questions.
        Provide 4 distinct options for each question, the exact matching correctAnswer string from the options, and a clear 1-sentence explanation.`;

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctAnswer: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ["question", "options", "correctAnswer", "explanation"],
              },
            },
          },
        });

        const quiz = JSON.parse(response.text);
        return NextResponse.json({ quiz, source: "Gemini AI" });
      } catch (aiErr) {
        console.warn("Gemini fallback triggered:", aiErr.message);
      }
    }

    // 2. Check Built-in Curated Bank first for exact topic matches
    if (BUILTIN_QUIZZES[topic]) {
      const bank = BUILTIN_QUIZZES[topic];
      const expanded = [];
      for (let i = 0; i < count; i++) {
        expanded.push(bank[i % bank.length]);
      }
      return NextResponse.json({ quiz: expanded, source: "Curated Studio Bank" });
    }

    // 3. Free Open Trivia DB API (Zero API Key Required!)
    const categoryMap = {
      "General Knowledge": 9,
      "Books & Literature": 10,
      "Movies & Cinema": 11,
      "Science & Nature": 17,
      "Computer Science": 18,
      "Mathematics": 19,
      "Sports & Athletics": 21,
      "World Geography": 22,
      "World History": 23,
    };

    const catId = categoryMap[topic] || "";
    const diffParam = difficulty ? `&difficulty=${difficulty.toLowerCase()}` : "";
    const catParam = catId ? `&category=${catId}` : "";
    const triviaRes = await fetch(
      `https://opentdb.com/api.php?amount=${count}${catParam}${diffParam}&type=multiple`
    );
    const triviaData = await triviaRes.json();

    if (triviaData.results && triviaData.results.length > 0) {
      const formatted = triviaData.results.map((item) => {
        const correct = decodeHtml(item.correct_answer);
        const options = [...item.incorrect_answers.map(decodeHtml), correct].sort(
          () => 0.5 - Math.random()
        );
        return {
          question: decodeHtml(item.question),
          options,
          correctAnswer: correct,
          explanation: `The verified correct answer in ${decodeHtml(item.category)} is "${correct}".`,
        };
      });
      return NextResponse.json({ quiz: formatted, source: "Live Trivia Engine" });
    }

    // Final guaranteed fallback
    const fallback = BUILTIN_QUIZZES["Artificial Intelligence"];
    return NextResponse.json({ quiz: fallback, source: "Studio Bank" });
  } catch (error) {
    console.error("Quiz API Error:", error);
    return NextResponse.json({ quiz: BUILTIN_QUIZZES["JavaScript & React"], source: "Studio Bank" });
  }
}
