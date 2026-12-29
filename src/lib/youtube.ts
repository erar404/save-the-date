/** YouTube Data API calls, made by the server so the key stays there. `fetcher` is swapped in tests. */

export type Video = { id: string; title: string; channel: string };

const API = "https://www.googleapis.com/youtube/v3/";

// Search results come with HTML entities in their titles.
const decode = (text: string) =>
  text.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

async function call(path: string, params: Record<string, string>, key: string, fetcher: typeof fetch) {
  // The same key serves the maps in the browser, where it is restricted to this site's addresses. Saying
  // which site is calling keeps that restriction from refusing the server.
  const site = process.env.APP_URL;
  const response = await fetcher(`${API}${path}?${new URLSearchParams(params)}`, {
    // In a header, so the key never lands in a logged address.
    headers: { "X-Goog-Api-Key": key, ...(site && { Referer: `${new URL(site).origin}/` }) },
    cache: "no-store",
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body?.error?.errors?.[0]?.reason ?? `YouTube answered ${response.status}`);
  return body.items as {
    id: string | { videoId: string };
    snippet: { title: string; channelTitle: string };
    status?: { embeddable?: boolean; privacyStatus?: string };
  }[];
}

/** Costs 100 of the key's daily quota units, so it runs only when asked for. */
export async function searchVideos(key: string, query: string, fetcher: typeof fetch = fetch): Promise<Video[]> {
  const items = await call("search", { part: "snippet", type: "video", videoEmbeddable: "true", maxResults: "6", q: query }, key, fetcher);
  return items.map((v) => ({ id: (v.id as { videoId: string }).videoId, title: decode(v.snippet.title), channel: decode(v.snippet.channelTitle) }));
}

/** Null if the video doesn't exist, is private, or its owner doesn't allow it on other sites. */
export async function lookupVideo(key: string, id: string, fetcher: typeof fetch = fetch): Promise<Video | null> {
  const [v] = await call("videos", { part: "snippet,status", id }, key, fetcher);
  if (!v || !v.status?.embeddable || v.status.privacyStatus === "private") return null;
  return { id, title: v.snippet.title, channel: v.snippet.channelTitle };
}
