export function extractYoutubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return u.pathname.slice(1) || null;
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname === "/watch") return u.searchParams.get("v");
      const embedMatch = u.pathname.match(/\/embed\/([^/?]+)/);
      if (embedMatch) return embedMatch[1];
      const shortsMatch = u.pathname.match(/\/shorts\/([^/?]+)/);
      if (shortsMatch) return shortsMatch[1];
    }
    return null;
  } catch {
    return null;
  }
}

export function youtubeThumbnail(url: string): string | null {
  const id = extractYoutubeId(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

export function youtubeNoCookieEmbedUrl(url: string): string | null {
  const id = extractYoutubeId(url);
  if (!id) return null;
  // Keep students watching inside the portal instead of bouncing to YouTube:
  //  - enablejsapi: lets the watch-time tracker (watch-time-tracker.tsx) read
  //    play/pause state via the YouTube IFrame Player API.
  //  - rel=0: only show related videos from the same channel (no "up next" wall).
  //  - modestbranding=1: minimise the YouTube logo in the control bar.
  //  - iv_load_policy=3: hide annotations/cards that link out.
  //  - playsinline=1: play inline on iOS instead of the native YouTube player.
  // NOTE: these only reduce the branding/links. The clickable title and the
  // "Watch on YouTube" button are blocked by an overlay in the lecture page.
  const params = new URLSearchParams({
    enablejsapi: "1",
    rel: "0",
    modestbranding: "1",
    iv_load_policy: "3",
    playsinline: "1",
  });
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

export function youtubeWatchUrl(url: string): string {
  const id = extractYoutubeId(url);
  return id ? `https://www.youtube.com/watch?v=${id}` : url;
}
