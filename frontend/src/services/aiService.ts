import { axiosInstance } from "./axiosInstance";
import { AI_SERVICE_URL } from "@/constants/config";

const AI_SERVICE_BASE = `${AI_SERVICE_URL}`;

export interface AIAnswer {
  description: string;
  valid: boolean;
}

export interface AIQuestion {
  question: string;
  subject: string;
  topic: string;
  difficulty: number;
  answers: AIAnswer[];
  explanation: string;
}

export interface ExtractQuestionsResponse {
  questions: AIQuestion[];
  raw_text: string;
  message: string;
}

export async function extractQuestionsFromImage(
  file: File,
  subject: string,
  topic: string,
  numQuestions: number = 5
): Promise<ExtractQuestionsResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("subject", subject);
  formData.append("topic", topic);
  formData.append("num_questions", String(numQuestions));

  const response = await fetch(`${AI_SERVICE_BASE}/extract-questions-from-image`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

export interface SaveQuestionsRequest {
  questions: AIQuestion[];
  subjectId: string;
}

export async function saveQuestionsFromAI(data: SaveQuestionsRequest) {
  const response = await axiosInstance.post("/questions/batch-from-ai", data);

  if (response.status !== 200) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  return response.data;
}
