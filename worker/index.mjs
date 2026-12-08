const TOPICS = {
  drone: "a benign mini-drone workshop, equipment check, or test report",
  office: "a workplace email about a meeting, training, or schedule change",
  delivery: "a short message about a store order, delivery, or pickup",
};
const LEVELS = {
  basic: "A1–A2. Use very short sentences and common verbs.",
  practice: "A2–B1. Use mostly simple sentences and everyday workplace vocabulary.",
};
const fields = keys => Object.fromEntries(keys.map(key => [key, { type: "string" }]));
const object = properties => ({ type: "object", properties, required: Object.keys(properties) });
const list = (items, count) => ({ type: "array", items, minItems: count, maxItems: count });
const SCHEMA = object({
  ...fields(["title", "passage"]),
  questions: list(object(fields(["question", "answer"])), 3),
  vocabulary: list(object(fields(["phrase", "meaning", "example"])), 5),
});
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent";
const encoder = new TextEncoder();
const codePattern = /^[A-Za-z0-9_-]{24,128}$/;

async function authorized(value, secret) {
  const code = value?.match(/^Bearer ([A-Za-z0-9_-]{24,128})$/)?.[1];
  if (!code) return false;
  const [provided, expected] = await Promise.all(
    [code, secret].map(input => crypto.subtle.digest("SHA-256", encoder.encode(input))),
  );
  return crypto.subtle.timingSafeEqual(provided, expected);
}

function readFields(input, limits) {
  const result = {};
  for (const [key, max] of Object.entries(limits)) {
    const value = input?.[key];
    if (typeof value !== "string" || !value.trim() || value.length > max) {
      throw new Error("Invalid lesson field");
    }
    result[key] = value.trim();
  }
  return result;
}

function validateLesson(raw) {
  if (!Array.isArray(raw?.questions) || raw.questions.length !== 3 ||
      !Array.isArray(raw?.vocabulary) || raw.vocabulary.length !== 5) {
    throw new Error("Invalid lesson length");
  }
  return {
    ...readFields(raw, { title: 100, passage: 1350 }),
    questions: raw.questions.map(item => readFields(item, { question: 160, answer: 220 })),
    vocabulary: raw.vocabulary.map(item => readFields(item, { phrase: 100, meaning: 160, example: 260 })),
  };
}

async function generate(topic, level, key) {
  const prompt = [
    "Create one ORIGINAL English reading exercise for a Vietnamese learner practicing TOEIC.",
    "Topic: " + TOPICS[topic] + ". Level: " + LEVELS[level],
    "Provide an English title and an English passage of about 60–100 words in the form of an email, notice, or short report.",
    "Write three English comprehension questions and short English answers supported by the passage.",
    "Select five distinct useful English phrases appearing in the passage. Give each a Vietnamese meaning and a different simple English example.",
    "Use plain text in all values, no Markdown. Use fictional names and details.",
  ].join("\n");
  const response = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 1536,
        thinkingConfig: { thinkingLevel: "MINIMAL" },
        responseMimeType: "application/json",
        responseJsonSchema: SCHEMA,
      },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (response.status === 429) return { status: 429, body: { error: "limit" } };
  if (!response.ok) return { status: 502, body: { error: "provider" } };

  const result = await response.json();
  const candidate = result.candidates?.[0];
  if (candidate?.finishReason !== "STOP") {
    return { status: 502, body: { error: "provider" } };
  }
  const raw = candidate.content?.parts?.filter(part => !part.thought).map(part => part.text || "").join("");
  return { status: 200, body: { lesson: validateLesson(JSON.parse(raw)) } };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const allowedOrigin = env.APP_ORIGIN || "https://phucttp.github.io";
    const headers = { "Cache-Control": "no-store", Vary: "Origin" };
    if (origin !== allowedOrigin) return new Response(null, { status: 403, headers });
    headers["Access-Control-Allow-Origin"] = allowedOrigin;

    const reply = (status, body) => Response.json(body, { status, headers });
    if (new URL(request.url).pathname !== "/generate") return reply(404, { error: "not_found" });
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        ...headers,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        "Access-Control-Max-Age": "600",
      } });
    }
    if (request.method !== "POST") return reply(405, { error: "method" });
    if (!env.GEMINI_API_KEY || !codePattern.test(env.TOEIC_ACCESS_CODE || "")) {
      return reply(503, { error: "configuration" });
    }
    if (!await authorized(request.headers.get("Authorization"), env.TOEIC_ACCESS_CODE)) {
      return reply(401, { error: "access_code" });
    }

    let input;
    try {
      const text = await request.text();
      if (text.length > 512) return reply(413, { error: "request" });
      input = JSON.parse(text);
    } catch {
      return reply(400, { error: "request" });
    }
    const { topic, level } = input || {};
    if (typeof topic !== "string" || typeof level !== "string" ||
        !Object.hasOwn(TOPICS, topic) || !Object.hasOwn(LEVELS, level)) {
      return reply(400, { error: "request" });
    }

    try {
      const result = await generate(topic, level, env.GEMINI_API_KEY);
      return reply(result.status, result.body);
    } catch (error) {
      if (["TimeoutError", "AbortError"].includes(error?.name)) return reply(504, { error: "timeout" });
      return reply(502, { error: "provider" });
    }
  },
};
