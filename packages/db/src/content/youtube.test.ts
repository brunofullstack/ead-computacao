import { expect, it } from "vitest";
import { createYouTubeClient, parseDuration } from "./youtube";

it.each([
  ["PT1H2M3S", 3723],
  ["PT45S", 45],
  ["P1DT1M", 86460],
  ["P0D", 0],
])("parses %s", (value, seconds) => {
  expect(parseDuration(value)).toBe(seconds);
});

const video = (id: string, privacyStatus = "public") => ({
  id,
  snippet: { title: `Aula ${id}`, channelTitle: "Canal" },
  contentDetails: { duration: "PT1M" },
  status: { license: "youtube", embeddable: true, privacyStatus },
});

it("follows pages, keeps the order and drops repeated, private and deleted videos", async () => {
  const requests: URL[] = [];
  const fetcher = (async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    requests.push(url);
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("secret");
    const items = (ids: string[]) => ids.map((videoId) => ({ contentDetails: { videoId } }));
    if (url.pathname.endsWith("/videos")) {
      return Response.json({ items: [video("c"), video("private", "private"), video("a")] });
    }
    return Response.json(
      url.searchParams.has("pageToken")
        ? { items: items(["private", "a", "c"]) }
        : { items: items(["a", "deleted"]), nextPageToken: "2" },
    );
  }) as typeof fetch;

  const videos = await createYouTubeClient("secret", fetcher).listPlaylist("list");
  expect(videos.map((v) => v.id)).toEqual(["a", "c"]);
  expect(requests.map(String).join()).not.toContain("secret");
});

it("reports the reason of an API error", async () => {
  const fetcher = (async () =>
    Response.json({ error: { message: "quota exceeded" } }, { status: 403 })) as typeof fetch;
  await expect(createYouTubeClient("k", fetcher).listPlaylist("list")).rejects.toThrow(
    "403 quota exceeded",
  );
});
