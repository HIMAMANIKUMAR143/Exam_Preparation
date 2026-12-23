import OpenAI from "openai";
import type { AiActionType, PageCitation, QuizQuestion } from "@/types/conversation";
import type { DocumentChunk } from "@/types/document";
import { isOpenAiConfigured } from "@/lib/supabase/env";

export interface StudyAiProvider {
  embedTexts(texts: string[]): Promise<number[][]>;
  generateGroundedAnswer(params: {
    documentTitle: string;
    actionType: AiActionType;
    prompt: string;
    currentPage: number;
    selectedText?: string;
    chunks: DocumentChunk[];
    history?: Array<{ role: "user" | "assistant"; content: string }>;
  }): Promise<{ content: string; citations: PageCitation[]; usedFallback: boolean }>;
  generateQuiz(params: {
    documentTitle: string;
    chunks: DocumentChunk[];
    questionCount?: number;
  }): Promise<{ questions: QuizQuestion[]; usedFallback: boolean }>;
}

const ACTION_SYSTEM_GUIDANCE: Record<AiActionType, string> = {
  question: "Answer the learner's question clearly using strictly the provided PDF excerpts. Cite page numbers inline like (p. 4).",
  explain_page: "Explain the concepts on the current PDF page step-by-step in clear, student-friendly language with structure and key takeaways.",
  explain_selection: "Explain the highlighted passage clearly, breaking down terminology, intuition, and how it connects to the surrounding page.",
  explain_topic: "Provide a thorough conceptual breakdown of the requested topic based on the retrieved PDF pages.",
  simplify: "Rewrite and explain this concept in plain, simple language suitable for a first-time learner, using short sentences and analogies.",
  examples: "Give 2-3 concrete, worked examples illustrating the concepts from the cited PDF excerpts.",
  summary: "Create a concise, structured summary with bullet points highlighting core principles, definitions, and formulas.",
  quiz: "Create a short self-check set of questions grounded in the retrieved excerpts.",
  revision_notes: "Produce crisp, exam-ready revision notes with key definitions, formulas, common pitfalls, and page references.",
};

function buildCitations(chunks: DocumentChunk[]): PageCitation[] {
  const seen = new Set<number>();
  const citations: PageCitation[] = [];
  for (const chunk of chunks) {
    if (seen.has(chunk.page_number)) continue;
    seen.add(chunk.page_number);
    citations.push({
      pageNumber: chunk.page_number,
      excerpt: chunk.content.slice(0, 180).trim() + (chunk.content.length > 180 ? "..." : ""),
      similarity: chunk.similarity,
    });
    if (citations.length >= 4) break;
  }
  return citations.sort((a, b) => a.pageNumber - b.pageNumber);
}

export function keywordRankChunks(
  query: string,
  chunks: DocumentChunk[],
  currentPage: number,
  topK = 5
): DocumentChunk[] {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const scored = chunks.map((chunk) => {
    const lower = chunk.content.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (lower.includes(token)) {
        score += 1 + (lower.split(token).length - 2) * 0.25;
      }
    }
    if (chunk.page_number === currentPage) {
      score += 2.2;
    } else if (Math.abs(chunk.page_number - currentPage) === 1) {
      score += 0.6;
    }
    return { ...chunk, similarity: Math.min(0.99, score / Math.max(1, tokens.length + 2)) };
  });

  return scored
    .sort((a, b) => (b.similarity ?? 0) - (a.similarity ?? 0))
    .slice(0, topK);
}

class OpenAiStudyProvider implements StudyAiProvider {
  private getClient() {
    return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  async embedTexts(texts: string[]): Promise<number[][]> {
    if (!isOpenAiConfigured() || texts.length === 0) return [];
    const client = this.getClient();
    const model = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";
    const batchSize = 50;
    const vectors: number[][] = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize).map((t) => t.slice(0, 8000));
      const res = await client.embeddings.create({ model, input: batch });
      for (const item of res.data) {
        vectors.push(item.embedding);
      }
    }

    return vectors;
  }

  async generateGroundedAnswer({
    documentTitle,
    actionType,
    prompt,
    currentPage,
    selectedText,
    chunks,
    history = [],
  }: {
    documentTitle: string;
    actionType: AiActionType;
    prompt: string;
    currentPage: number;
    selectedText?: string;
    chunks: DocumentChunk[];
    history?: Array<{ role: "user" | "assistant"; content: string }>;
  }): Promise<{ content: string; citations: PageCitation[]; usedFallback: boolean }> {
    const citations = buildCitations(chunks);

    if (!isOpenAiConfigured()) {
      const primary = chunks[0];
      const pageRefs = citations.map((c) => `p. ${c.pageNumber}`).join(", ");
      const excerptBlock = primary
        ? `From page ${primary.page_number}:\n> ${primary.content.slice(0, 420)}${primary.content.length > 420 ? "..." : ""}`
        : `No extracted text was found for page ${currentPage} yet.`;

      return {
        usedFallback: true,
        citations,
        content: [
          `**Document excerpt retrieved (${pageRefs || `p. ${currentPage}`})**`,
          "",
          excerptBlock,
          "",
          selectedText ? `Selected passage: "${selectedText.slice(0, 220)}"\n` : "",
          "Connect `OPENAI_API_KEY` on the server to unlock full AI explanations, examples, and grounded tutoring powered by your document embeddings.",
        ]
          .filter((line) => line !== "")
          .join("\n"),
      };
    }

    const client = this.getClient();
    const model = process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini";
    const context = chunks
      .map((c) => `[Page ${c.page_number}]\n${c.content}`)
      .join("\n\n---\n\n");

    const systemPrompt = [
      `You are StudyAI, a precise and encouraging AI tutor helping a student learn from "${documentTitle}".`,
      ACTION_SYSTEM_GUIDANCE[actionType] || ACTION_SYSTEM_GUIDANCE.question,
      "Rules:",
      "- Ground every factual claim strictly in the provided PDF excerpts.",
      "- Always cite page numbers inline like (p. 3) when referencing content.",
      "- If the excerpts do not contain enough information, state that honestly and point to what is available.",
      "- Use clean markdown headings, concise paragraphs, and bullet points.",
    ].join("\n");

    const userContent = [
      `Current page viewed: Page ${currentPage}`,
      selectedText ? `Selected text from PDF:\n"${selectedText}"` : "",
      `PDF Context Excerpts:\n${context || "No text excerpts available."}`,
      `Student Request:\n${prompt}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const completion = await client.chat.completions.create({
      model,
      temperature: 0.35,
      max_tokens: 900,
      messages: [
        { role: "system", content: systemPrompt },
        ...history.slice(-6),
        { role: "user", content: userContent },
      ],
    });

    const content =
      completion.choices[0]?.message?.content?.trim() ||
      "I could not generate an explanation from the provided excerpts. Please try rephrasing your question.";

    return { content, citations, usedFallback: false };
  }

  async generateQuiz({
    documentTitle,
    chunks,
    questionCount = 4,
  }: {
    documentTitle: string;
    chunks: DocumentChunk[];
    questionCount?: number;
  }): Promise<{ questions: QuizQuestion[]; usedFallback: boolean }> {
    if (!isOpenAiConfigured()) {
      return { questions: [], usedFallback: true };
    }

    const client = this.getClient();
    const model = process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini";
    const context = chunks
      .slice(0, 6)
      .map((c) => `[Page ${c.page_number}]\n${c.content}`)
      .join("\n\n---\n\n");

    const completion = await client.chat.completions.create({
      model,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            'Generate a multiple-choice comprehension quiz strictly grounded in the provided PDF excerpts. Return JSON: { "questions": [ { "id": "q1", "question": "...", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "...", "pageNumber": 1 } ] }.',
        },
        {
          role: "user",
          content: `Document: ${documentTitle}\nCreate ${questionCount} challenging concept questions grounded in:\n\n${context}`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content || '{"questions":[]}';
    const parsed = JSON.parse(raw) as { questions?: QuizQuestion[] };
    const questions = (parsed.questions || []).map((q, idx) => ({
      id: q.id || `q${idx + 1}`,
      question: String(q.question || ""),
      options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [],
      correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
      explanation: String(q.explanation || ""),
      pageNumber: Math.max(1, Number(q.pageNumber) || chunks[0]?.page_number || 1),
    }));

    return { questions, usedFallback: false };
  }
}

export const studyAiProvider: StudyAiProvider = new OpenAiStudyProvider();
