import { z } from "zod";

const API = "https://www.googleapis.com/youtube/v3";
const PAGE_SIZE = 50;

export interface Video {
  id: string;
  title: string;
  channel: string;
  durationSeconds: number;
  license: string;
  embeddable: boolean;
}

const playlistPage = z.object({
  nextPageToken: z.string().optional(),
  items: z.array(z.object({ contentDetails: z.object({ videoId: z.string() }) })),
});

const videoPage = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      snippet: z.object({ title: z.string(), channelTitle: z.string() }),
      contentDetails: z.object({ duration: z.string().optional() }),
      status: z.object({ license: z.string(), embeddable: z.boolean(), privacyStatus: z.string() }),
    }),
  ),
});

/** Parses the ISO 8601 durations used by YouTube, such as PT1H2M3S. */
export function parseDuration(value: string) {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value);
  if (!match) throw new Error(`Unexpected duration: ${value}`);
  const [days, hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
  return ((days! * 24 + hours!) * 60 + minutes!) * 60 + seconds!;
}

export function createYouTubeClient(apiKey: string, fetcher: typeof fetch = fetch) {
  async function get<T>(resource: string, params: Record<string, string>, schema: z.ZodType<T>) {
    const response = await fetcher(`${API}/${resource}?${new URLSearchParams(params)}`, {
      headers: { "X-Goog-Api-Key": apiKey }, // a header keeps the key out of logged URLs
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      throw new Error(`YouTube ${resource}: ${response.status} ${body?.error?.message ?? ""}`);
    }
    return schema.parse(await response.json());
  }

  return {
    /** Watchable videos in playlist order. Private and deleted ones are left out. */
    async listPlaylist(playlistId: string): Promise<Video[]> {
      const ids = new Set<string>();
      let pageToken: string | undefined;
      do {
        const page = await get(
          "playlistItems",
          {
            part: "contentDetails",
            playlistId,
            maxResults: String(PAGE_SIZE),
            ...(pageToken && { pageToken }),
          },
          playlistPage,
        );
        for (const item of page.items) ids.add(item.contentDetails.videoId);
        pageToken = page.nextPageToken;
      } while (pageToken);

      const ordered = [...ids];
      const videos = new Map<string, Video>();
      for (let i = 0; i < ordered.length; i += PAGE_SIZE) {
        const { items } = await get(
          "videos",
          { part: "snippet,contentDetails,status", id: ordered.slice(i, i + PAGE_SIZE).join() },
          videoPage,
        );
        for (const { id, snippet, contentDetails, status } of items) {
          if (status.privacyStatus === "private") continue;
          videos.set(id, {
            id,
            title: snippet.title,
            channel: snippet.channelTitle,
            durationSeconds: parseDuration(contentDetails.duration ?? "PT0S"),
            license: status.license,
            embeddable: status.embeddable,
          });
        }
      }
      return ordered.flatMap((id) => videos.get(id) ?? []);
    },
  };
}
