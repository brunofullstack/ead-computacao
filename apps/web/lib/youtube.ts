const EMBED = "https://www.youtube-nocookie.com/embed";
const ID = /^[\w-]+$/;

export const videoEmbedUrl = (videoId: string) => `${EMBED}/${encodeURIComponent(videoId)}`;

/**
 * The privacy-enhanced player address for a YouTube video or playlist link, or null for any
 * other link. A video in a playlist plays with the rest of the playlist after it.
 */
export function youtubeEmbedUrl(link: string) {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  if (host !== "youtube.com" && host !== "youtu.be") return null;

  const list = url.searchParams.get("list");
  const video =
    host === "youtu.be"
      ? url.pathname.slice(1)
      : url.pathname === "/watch"
        ? url.searchParams.get("v")
        : null;
  const validList = list && ID.test(list) ? list : null;
  if (video && ID.test(video)) {
    return validList ? `${videoEmbedUrl(video)}?list=${validList}` : videoEmbedUrl(video);
  }
  if (validList && (url.pathname === "/playlist" || url.pathname === "/watch")) {
    return `${EMBED}/videoseries?list=${validList}`;
  }
  return null;
}
