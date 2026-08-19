import react from "@vitejs/plugin-react";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";

async function readJsonBody(req) {
  const chunks = [];

  for await (const chunk of req) {
    chunks.push(chunk);
  }

  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

const chatInstructions = `You are NewsPilot AI, a Korean news archive assistant.
Answer in Korean.
Classify the user's question first.
If the question asks about selected articles, news summaries, keywords, trends, citations, archive content, or "이 기사/선택한 기사/최근 기사", answer using the supplied articles.
If the question is general knowledge, planning, coding, career, writing, or product advice, answer normally using your own knowledge and do not force article citations.
When you use supplied articles, mention that the answer is based on the selected/archive articles.
When you answer from general knowledge, mention that it is not based on the article archive.
Do not say vague phrases like "카테고리 관련 기사" unless the user asked about categories.
If the user asks for a summary, provide a concise synthesis of the article set, not a list of link descriptions.
If the user asks for keywords, include 5-7 Korean keywords and one short reason why they matter.
If the user asks for comparison or trends, group related articles into 2-3 themes.
Keep the answer concise, within 6 Korean sentences.
Use citations only when the answer relies on supplied articles. Return up to 3 citations that are most relevant to the answer. For general answers, return an empty citations array.
Return strict JSON with answer and citations.`;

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
    return JSON.parse(outputText);
  } catch {
    return {
      answer: outputText,
      citations: [],
    };
  }
}

function localApiPlugin(env) {
  return {
    name: "newspilot-local-api",
    configureServer(server) {
      server.middlewares.use("/api/archive-news", async (_req, res) => {
        const archivePath = resolve(process.env.NEWS_ARCHIVE_PATH || "storage/news-archive.json");

        try {
          const raw = await readFile(archivePath, "utf8");
          sendJson(res, 200, { items: JSON.parse(raw) });
        } catch {
          sendJson(res, 200, { items: [] });
        }
      });

      server.middlewares.use("/api/chat", async (req, res) => {
        if (req.method !== "POST") {
          sendJson(res, 405, { error: "Method not allowed" });
          return;
        }

        const apiKey = env.OPENAI_API_KEY || env.VITE_OPENAI_API_KEY;
        const model = env.OPENAI_MODEL || env.VITE_OPENAI_MODEL || "gpt-5-mini";
        const openaiTimeoutMs = Number(env.OPENAI_TIMEOUT_MS || 20_000);

        if (!apiKey) {
          sendJson(res, 500, { error: "Missing OPENAI_API_KEY. Add it to .env and restart npm run dev." });
          return;
        }

        try {
          const body = await readJsonBody(req);
          const { question, articles = [] } = body;

          if (!question || !Array.isArray(articles)) {
            sendJson(res, 400, { error: "question and articles are required" });
            return;
          }

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), openaiTimeoutMs);

          const response = await fetch("https://api.openai.com/v1/responses", {
            method: "POST",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model,
              max_output_tokens: 1200,
              instructions: chatInstructions,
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
            sendJson(res, response.status, { error: await response.text() });
            return;
          }

          const payload = await response.json();
          const outputText = extractOutputText(payload);
          if (!outputText) {
            sendJson(res, 500, { error: "OpenAI response did not include output text." });
            return;
          }
          sendJson(res, 200, parseChatOutput(outputText));
        } catch (error) {
          sendJson(res, 500, { error: error instanceof Error ? error.message : "Unknown chat error" });
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react(), localApiPlugin(env)],
  };
});
