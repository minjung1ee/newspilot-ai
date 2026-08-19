import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { askNewsPilot } from "../services/openai";
import type { Article, ChatResponse } from "../types/types";
import { Icon } from "./Icon";

export function ChatPanel({
  articles,
  fallbackArticles = [],
}: {
  articles: Article[];
  fallbackArticles?: Article[];
}) {
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState<ChatResponse>({
    answer:
      "질문을 입력하면 일반 질문은 AI 지식으로 답하고, 기사 관련 질문은 아카이브를 근거로 답합니다.",
    citations: [],
  });
  const contextArticles = articles.length
    ? articles
    : fallbackArticles.slice(0, 5);
  const isSelectionMode = articles.length > 0;

  const chatMutation = useMutation({
    mutationFn: (value: string) => askNewsPilot(value, contextArticles),
    onSuccess: (result) => setResponse(result),
  });

  const ask = () => {
    if (!question.trim()) return;
    chatMutation.mutate(question.trim());
    setQuestion("");
  };
  const answerText = chatMutation.isPending
    ? "기사를 읽고 답변을 구성하고 있습니다..."
    : response.answer;
  const answerBlocks = answerText
    .split(/\n+/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <section className="chat-panel" aria-label="아카이브 AI 챗봇">
      <div className="section-heading">
        <div>
          <h2>NewsPilot 챗봇</h2>
          <p>
            {isSelectionMode
              ? "기사 질문은 선택한 기사만 근거로 답하고, 일반 질문은 AI 지식으로 답합니다."
              : "일반 질문도 가능하며, 뉴스 질문은 AI참고로 선택된 기사들을 참고합니다."}
          </p>
        </div>
      </div>
      <div className="chat-context">
        <strong>
          {isSelectionMode
            ? `선택한 참고 기사 ${articles.length}개`
            : `뉴스 질문용 자동 참고 기사 ${contextArticles.length}개`}
        </strong>
        {contextArticles.length ? (
          <div className="chat-reference-list">
            {contextArticles.slice(0, 6).map((article) => (
              <a
                className="chat-reference-card"
                href={article.url}
                key={article.id}
                target="_blank"
                rel="noreferrer"
              >
                <img src={article.thumbnail} alt="" />
                <span>
                  <small>{article.source}</small>
                  <b>{article.title}</b>
                </span>
              </a>
            ))}
          </div>
        ) : (
          <p>아직 참고할 기사가 없습니다. 크롤링을 실행하거나 기사를 추가해주세요.</p>
        )}
      </div>
      <div className="chat-answer">
        <Icon name="spark" />
        <div>
          <div className="chat-answer-text">
            {answerBlocks.map((block, index) => (
              <p key={`${block}-${index}`}>{block}</p>
            ))}
          </div>
          {!!response.citations.length && (
            <div className="citation-list" aria-label="참고 기사">
              <span className="citation-title">참고한 기사</span>
              {response.citations.map((citation) => (
                <a
                  href={citation.url}
                  key={citation.id}
                  target="_blank"
                  rel="noreferrer"
                >
                  <strong>{citation.title}</strong>
                  <span>{citation.source}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
      {chatMutation.isError && (
        <div className="error-banner">
          <Icon name="error" />
          {chatMutation.error instanceof Error
            ? chatMutation.error.message
            : "답변 생성에 실패했습니다. API 키와 네트워크 상태를 확인해주세요."}
        </div>
      )}
      <form
        className="chat-input"
        onSubmit={(event) => {
          event.preventDefault();
          ask();
        }}
      >
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={
            isSelectionMode
              ? "예: 선택한 기사들을 핵심 키워드 중심으로 요약해줘"
              : "예: Kubernetes가 뭐야? 또는 최근 기사 흐름을 요약해줘"
          }
        />
        <button
          type="submit"
          aria-label="질문 보내기"
          disabled={chatMutation.isPending}
        >
          <Icon name="send" />
        </button>
      </form>
    </section>
  );
}
