import type { CefrLevel } from "@/types/content";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatUserContext {
  pathname?: string;
  xp?: number;
  streak?: number;
  dueCount?: number;
  masteredCount?: number;
  completedLessons?: number;
}

export interface ChatWordCard {
  kind: "word";
  word: string;
  pos: string;
  level: CefrLevel | null;
  ipa: string | null;
  vi: string | null;
  definition: string | null;
  example?: string;
  exampleVi?: string;
}

export interface ChatGrammarCard {
  kind: "grammar";
  slug: string;
  level: CefrLevel;
  title: string;
  titleEn: string;
  summary: string;
  tip?: string;
  exampleEn?: string;
  exampleVi?: string;
}

export interface ChatSoundCard {
  kind: "sound";
  symbol: string;
  group: string;
  tipVi: string;
  examples: Array<{ word: string; ipa: string | null }>;
}

export type ChatCard = ChatWordCard | ChatGrammarCard | ChatSoundCard;

export interface ChatMiniQuiz {
  id: string;
  level: CefrLevel;
  word: string;
  ipa: string | null;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface ChatActionLink {
  label: string;
  href: string;
}

export interface AssistantReply {
  reply: string;
  mode: "ai" | "builtin";
  cards?: ChatCard[];
  quiz?: ChatMiniQuiz;
  links?: ChatActionLink[];
  suggestions?: string[];
}
