export interface Attachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  /** Images: base64 data URL. */
  dataUrl?: string;
  /** Documents: text extracted on the server. */
  text?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  reasoning?: string;
  attachments?: Attachment[];
  error?: string;
  /** Milliseconds spent thinking (set once the answer starts). */
  thinkingMs?: number;
  stopped?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: number;
}
