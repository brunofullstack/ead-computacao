import { describe, expect, it } from "vitest";
import { youtubeEmbedUrl } from "./youtube";

const embed = "https://www.youtube-nocookie.com/embed";

describe("youtubeEmbedUrl", () => {
  it("plays a whole playlist", () => {
    expect(youtubeEmbedUrl("https://www.youtube.com/playlist?list=PL_a-1")).toBe(
      `${embed}/videoseries?list=PL_a-1`,
    );
    expect(youtubeEmbedUrl("https://youtube.com/playlist?list=PLx&si=tracking")).toBe(
      `${embed}/videoseries?list=PLx`,
    );
  });

  it("plays a video, followed by its playlist", () => {
    expect(youtubeEmbedUrl("https://www.youtube.com/watch?v=abc-_1")).toBe(`${embed}/abc-_1`);
    expect(youtubeEmbedUrl("https://www.youtube.com/watch?v=abc&list=PLx&index=1")).toBe(
      `${embed}/abc?list=PLx`,
    );
    expect(youtubeEmbedUrl("https://youtu.be/abc")).toBe(`${embed}/abc`);
  });

  it("leaves other links alone", () => {
    expect(youtubeEmbedUrl("https://pt.coursera.org/learn/aprender")).toBeNull();
    expect(youtubeEmbedUrl("https://www.youtube.com/@canal")).toBeNull();
    expect(youtubeEmbedUrl("https://www.youtube.com/watch?v=a%22b")).toBeNull();
    expect(youtubeEmbedUrl("https://evil.example/watch?v=abc&x=youtube.com")).toBeNull();
    expect(youtubeEmbedUrl("not a link")).toBeNull();
  });
});
