import { it, expect, vi } from "vitest";
import { parseSuggestions, suggest } from "../pages/api/suggest";
it("drops invented evidence from a provider", () => {
  expect(
    parseSuggestions(
      '{"items":[{"field":"budget","quote":"$500"},{"field":"deliverable","quote":"map"}]}',
      "Draw a map",
    ),
  ).toEqual([{ field: "deliverable", quote: "map" }]);
});
it("rejects malformed response keys", () => {
  expect(() =>
    parseSuggestions('{"items":[{"field":"mood","quote":"map"}]}', "map"),
  ).toThrow();
});
it("retries a transient failure once before returning to local review", async () => {
  const send = vi.fn(async () => new Response("offline", { status: 503 }));
  await expect(suggest("text", "dummy", "test", send)).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(2);
});
it("respects provider rate limits", async () => {
  const send = vi.fn(async () => new Response("limited", { status: 429 }));
  await expect(suggest("text", "dummy", "test", send)).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(1);
});
