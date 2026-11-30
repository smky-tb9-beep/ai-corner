// ===== Standee settings: staff can edit this file safely =====

window.STANDEE_CONFIG = {
  title: "AI Learning Corner",
  titleUr: "اے آئی لرننگ کارنر",          // shown under the title in the start-up intro
  theme: "cyan",                          // colour: "cyan" | "lime" | "violet" | "blue" | "orange" (the original look)
  intro: true,                            // play the futuristic start-up intro when the standee starts (false = skip it)
  sounds: true,                           // intro sound + soft clicks when buttons and videos are touched (false = silent)
  soundVolume: 0.35,                      // 0 (silent) to 1 (loudest). Video sound is separate.
  libraryName: "Library",                 // e.g. "City Central Library"
  headline: ["Learn how", "machines"],    // big idle-screen headline; the last word cycles through cycleWords
  cycleWords: ["think.", "see.", "speak.", "create.", "learn."],
  headlineUr: "سیکھیں کہ مشینیں کیسے سوچتی ہیں",   // Urdu line under the idle headline
  lede: "Short videos and full courses on artificial intelligence, chosen from the best of YouTube.",
  ledeUr: "مصنوعی ذہانت پر مختصر ویڈیوز اور مکمل کورسز",
  idleSeconds: 90,                        // no touch for this long → back to the idle screen
  nextVideoCountdown: 12,                 // seconds before the next video in a chapter starts
  newMonths: 12,                          // videos uploaded within this many months get a NEW tag
  idleMaxMinutes: 20,                     // the idle screen plays every video up to this length, non-stop, on a loop
  effects: "auto",                        // "auto" = picks the best level for this screen and steps down if it lags;
                                          // or force "full" (everything), "balanced" (no blur/glow, lighter network) or "lite" (no network, no 3D)
  videoQuality: 720,                      // stream quality asked from YouTube for the player: 480, 720 or 1080 (720 = sharp + light on Wi-Fi)
  idleVideoQuality: 480,                  // quality of the muted start-screen loop (it sits under a tint, 480 is plenty)
  captions: true,                         // always show captions (the library is a quiet zone)
};

// Chapters, in this order. icon: spark | network | chip | sparkle | prompt | globe | shield | layers
// ur = Urdu subtitle shown under the chapter name.
window.CATEGORIES = [
  { id: "basics",  icon: "spark",   name: "What is AI?",        ur: "اے آئی کیا ہے؟",            desc: "The big ideas, in plain words." },
  { id: "how",     icon: "network", name: "How AI Works",       ur: "اے آئی کیسے کام کرتا ہے",    desc: "Neural networks, learning and chatbots, explained simply." },
  { id: "arch",    icon: "chip",    name: "Inside the Machine", ur: "اے آئی کی اندرونی ساخت",     desc: "The architecture: transformers, attention, backpropagation, diffusion and RAG." },
  { id: "genai",   icon: "sparkle", name: "Generative AI",      ur: "جنریٹو اے آئی",              desc: "ChatGPT, large language models, AI agents and MCP." },
  { id: "use",     icon: "prompt",  name: "Using AI Well",      ur: "اے آئی کا درست استعمال",     desc: "Prompting and everyday tools — getting better answers." },
  { id: "society", icon: "globe",   name: "AI & Our Future",    ur: "اے آئی اور ہمارا مستقبل",    desc: "Talks on work, education, policy and society." },
  { id: "safety",  icon: "shield",  name: "Deepfakes & Safety", ur: "ڈیپ فیک اور حفاظت",          desc: "Spotting fake media and staying safe online." },
  { id: "series",  icon: "playlist", name: "Complete Series",  ur: "مکمل ویڈیو سیریز",           desc: "Whole YouTube playlists: follow a course from the first video to the last." },
  { id: "courses", icon: "layers",  name: "Full Courses",       ur: "مکمل کورسز",                 desc: "University lectures and build-it-yourself courses. Start here, finish at home." },
];

// Videos stored on this computer, shown when there is no internet.
// Use only videos you are allowed to copy, such as Creative Commons ones
// (e.g. Harvard CS50 AI lectures from https://cs50.harvard.edu/ai/, credit "CS50, Harvard University").
// Put the .mp4 in the offline-videos folder and add a line like this:
//   { file: "offline-videos/cs50-ai-lecture0.mp4", title: "Search (CS50 AI Lecture 0)", channel: "CS50, Harvard (CC BY-NC-SA)", mins: 109 },
window.OFFLINE_VIDEOS = [
];
