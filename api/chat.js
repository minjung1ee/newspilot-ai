const OPENAI_API_KEY = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || process.env.VITE_OPENAI_MODEL || "gpt-5-mini";
const OPENAI_TIMEOUT_MS = Number(process.env.OPENAI_TIMEOUT_MS || 45_000);
const CHAT_INSTRUCTIONS = `You are NewsPilot AI, a Korean news archive assistant.
Answer in Korean.
Classify the user's question internally, but do not print the classification unless the user explicitly asks for it.
If the question asks about selected articles, news summaries, keywords, trends, citations, archive content, or "이 기사/선택한 기사/최근 기사", answer using the supplied articles.
If the question is general knowledge, planning, coding, career, writing, or product advice, answer normally using your own knowledge and do not force article citations.
When you use supplied articles, briefly mention that the answer is based on the selected articles.
When you answer from general knowledge, briefly mention that it is not based on the article archive.
Do not say vague phrases like "카테고리 관련 기사" unless the user asked about categories.
If the user asks for a summary of multiple selected articles, provide a polished digest with one short intro and a numbered list. Each item should include the article's core fact and why it matters.
If the user asks for keywords, include 5-7 Korean keywords and one short reason why they matter.
If the user asks for comparison or trends, group related articles into 2-3 themes.
Keep the answer concise but complete. Prefer 4-8 compact paragraphs or list items when summarizing multiple articles.
Use citations only when the answer relies on supplied articles. Return up to 3 citations that are most relevant to the answer. For general answers, return an empty citations array.
Return strict JSON with answer and citations. The answer field must contain only user-facing prose, not a JSON string.`;

function extractOutputText(payload) {
  if (payload.output_text) return payload.output_text;

  for (const output of payload.output || []) {
    for (const content of output.content || []) {
      if (typeof content.text === "string") return content.text;
    }
  }

  return "";
}

function parseChatOutput(outputText) {
  try {
    return normalizeChatResponse(JSON.parse(outputText));
  } catch {
    const jsonMatch = outputText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return normalizeChatResponse(JSON.parse(jsonMatch[0]));
      } catch {
        // Fall through to plain-text response.
      }
    }

    return {
      answer: outputText,
      citations: [],
    };
  }
}

function normalizeChatResponse(value) {
  if (typeof value === "string") {
    try {
      return normalizeChatResponse(JSON.parse(value));
    } catch {
      return { answer: value, citations: [] };
    }
  }

  if (value && typeof value.answer === "string") {
    const trimmedAnswer = value.answer.trim();
    if (trimmedAnswer.startsWith("{") && trimmedAnswer.endsWith("}")) {
      try {
        const nested = JSON.parse(trimmedAnswer);
        if (nested?.answer) return normalizeChatResponse(nested);
      } catch {
        // Keep the original answer if it only happens to look like JSON.
      }
    }

    return {
      answer: trimmedAnswer,
      citations: Array.isArray(value.citations) ? value.citations : [],
    };
  }

  return {
    answer: "답변 형식을 해석하지 못했습니다. 다시 질문해주세요.",
    citations: [],
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  if (!OPENAI_API_KEY) {
    res.status(500).json({ error: "Missing OPENAI_API_KEY" });
    return;
  }

  const { question, articles = [] } = req.body || {};
  if (!question || !Array.isArray(articles)) {
    res.status(400).json({ error: "question and articles are required" });
    return;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), OPENAI_TIMEOUT_MS);

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    signal: controller.signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      max_output_tokens: 2600,
      instructions: CHAT_INSTRUCTIONS,
      input: JSON.stringify({ question, articles }),
      text: {
        format: {
          type: "json_schema",
          name: "newspilot_chat",
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["answer", "citations"],
            properties: {
              answer: { type: "string" },
              citations: {
                type: "array",
                maxItems: 3,
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["id", "title", "source", "url"],
                  properties: {
                    id: { type: "string" },
                    title: { type: "string" },
                    source: { type: "string" },
                    url: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    }),
  });
  clearTimeout(timeoutId);

  if (!response.ok) {
    const message = await response.text();
    res.status(response.status).json({ error: message });
    return;
  }

  const payload = await response.json();
  const outputText = extractOutputText(payload);
  if (!outputText) {
    res.status(500).json({ error: "OpenAI response did not include output text." });
    return;
  }
  res.status(200).json(parseChatOutput(outputText));
}
