import { streamResponse } from "@lovable.dev/ai-gateway";

/** Run a structured-output request on the default text model and parse the JSON. */
export async function runJson<T>(name: string, schema: Record<string, unknown>, prompt: string, image?: string): Promise<T> {
  const content: Array<{ type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "high" }> = [
    { type: "input_text", text: prompt },
  ];
  if (image) content.push({ type: "input_image", image_url: image, detail: "high" });
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    input: [{ role: "user", content }],
    text: { format: { type: "json_schema", name, schema, strict: true } },
  });
  let text = "";
  for await (const ev of stream) {
    if (ev.type === "response.output_text.delta") text += ev.delta;
  }
  return JSON.parse(text) as T;
}
