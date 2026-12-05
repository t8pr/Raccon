import { http, HttpResponse } from "msw";
import { expect, test, vi } from "vitest";
import { API } from "../../test/handlers";
import { server } from "../../test/server";
import { setToken } from "../auth/tokenStore";
import { generateEventContent } from "./eventsApi";

const generationUrl = `${API}/events/e1/generate-content`;
const brief = { theme: "Test hunt" };

function stream(events) {
  const body = events
    .map(([name, data]) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`)
    .join("");
  return new HttpResponse(body, {
    headers: { "Content-Type": "text/event-stream" },
  });
}

test("refreshes an expired access token before opening a generation stream", async () => {
  setToken("expired");
  const result = { event: { id: "e1", tags: [] }, feedback_token: "feedback-token" };
  const seen = [];
  const refresh = vi.fn(() => HttpResponse.json({ access_token: "new-token" }));
  server.use(
    http.post(`${API}/auth/refresh`, refresh),
    http.post(generationUrl, async ({ request }) => {
      const authorization = request.headers.get("authorization");
      seen.push({ authorization, body: await request.json() });
      if (authorization !== "Bearer new-token") {
        return new HttpResponse(null, { status: 401 });
      }
      return stream([
        ["started", { total: 1 }],
        ["tag_generated", { slot: 1 }],
        ["completed", result],
      ]);
    }),
  );

  const onProgress = vi.fn();
  await expect(generateEventContent("e1", brief, onProgress)).resolves.toEqual(result);
  expect(refresh).toHaveBeenCalledOnce();
  expect(seen).toEqual([
    { authorization: "Bearer expired", body: brief },
    { authorization: "Bearer new-token", body: brief },
  ]);
  expect(onProgress.mock.calls).toEqual([
    [{ type: "started", total: 1 }],
    [{ type: "tag_generated", slot: 1 }],
  ]);
});

test("rejects an unfinished generation without posting a second request", async () => {
  setToken("test-token");
  const request = vi.fn(() =>
    stream([
      ["started", { total: 1 }],
      ["tag_generated", { slot: 1 }],
    ]),
  );
  server.use(http.post(generationUrl, request));

  await expect(generateEventContent("e1", brief))
    .rejects.toThrow("Generation stream closed before completion");
  expect(request).toHaveBeenCalledOnce();
});
