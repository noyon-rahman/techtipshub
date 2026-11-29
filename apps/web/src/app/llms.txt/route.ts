import { llmsIndex, textResponse } from "@/lib/ai-index";

export const revalidate = 3600;

export async function GET() {
  return textResponse(await llmsIndex(), "text/plain");
}
