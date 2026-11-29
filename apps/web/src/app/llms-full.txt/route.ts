import { llmsFull, textResponse } from "@/lib/ai-index";

export const revalidate = 3600;

export async function GET() {
  return textResponse(await llmsFull(), "text/plain");
}
