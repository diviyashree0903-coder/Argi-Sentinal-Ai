"use client";
import { Pause, Play, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * Product tour video. Loads only when scrolled near, plays muted while visible,
 * pauses off-screen, and respects prefers-reduced-motion (no autoplay).
 */
export function TourVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) setNear(true);
      if (reduce) return;
      if (e.intersectionRatio > 0.45) v.play().catch(() => {});
      else v.pause();
    }, { threshold: [0, 0.45], rootMargin: "200px 0px" });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  const toggle = () => { const v = ref.current; if (!v) return; if (v.paused) v.play(); else v.pause(); };
  return (
    <div className="group relative overflow-hidden rounded-[28px] border border-white/10 bg-forest shadow-2xl">
      <video
        ref={ref}
        className="block aspect-video w-full"
        poster="/media/tour-poster.jpg"
        muted
        loop
        playsInline
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onClick={toggle}
        aria-label="AgriSentinel product tour: overview, satellite, sensors, crop health, scanner, weather, irrigation, assistant and expert review"
      >
        {near && <source src="/media/tour.mp4" type="video/mp4" />}
      </video>
      <button
        onClick={toggle}
        aria-label={playing ? "Pause tour" : "Play tour"}
        className={`absolute inset-0 m-auto grid size-20 place-items-center rounded-full bg-lime text-forest shadow-xl transition ${playing ? "opacity-0 group-hover:opacity-100 scale-90" : "opacity-100"}`}
      >
        {playing ? <Pause className="size-8" /> : <Play className="size-8 translate-x-0.5" />}
      </button>
      <span className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 text-xs text-cream backdrop-blur">
        <Volume2 className="size-3.5" /> 42 s · no sound · real screens, demo data
      </span>
    </div>
  );
}
