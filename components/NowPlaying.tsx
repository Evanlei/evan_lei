"use client";

import { useEffect, useState } from "react";
import type { NowPlaying as Track } from "@/lib/spotify";

// Served by app/api/spotify/now-playing. An empty response hides the note.
const URL = "/api/spotify/now-playing";

/** A small note in the corner with what I'm listening to on Spotify. */
export default function NowPlaying() {
  const [track, setTrack] = useState<Track | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch(URL, { cache: "no-store" });
        const d = r.ok ? ((await r.json()) as Track | null) : null;
        if (alive) setTrack(d && d.title ? d : null);
      } catch {
        if (alive) setTrack(null);
      }
    };
    load();
    const id = window.setInterval(load, 30000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  if (!track) return null;
  const state = track.isPlaying ? "listening to" : "last played";
  return (
    <a
      className={track.isPlaying ? "np" : "np paused"}
      href={track.url || "https://open.spotify.com/"}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${state} on Spotify: ${track.title} by ${track.artist}`}
    >
      {track.albumArt ? <img src={track.albumArt} alt="" /> : <span className="np-disc" aria-hidden="true" />}
      <span className="np-text">
        <span className="np-state">
          {track.isPlaying && <span className="np-bars" aria-hidden="true"><i /><i /><i /></span>}
          {state}
        </span>
        <span className="np-title">{track.title}</span>
        <span className="np-artist">{track.artist}</span>
      </span>
    </a>
  );
}
