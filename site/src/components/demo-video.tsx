"use client";

import { useEffect, useRef } from "react";

type Props = {
  src: string;
  still: string;
  label: string;
  width: number;
  height: number;
  className?: string;
};

/**
 * A silent looping clip. It plays only while it is on screen, and never by
 * itself with reduced motion. The browser's own controls let anyone pause it.
 */
export function DemoVideo({ src, still, label, ...rest }: Props) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Remembers a pause made by the visitor, so scrolling doesn't undo it.
    let pausedByVisitor = false;
    let onScreen = false;

    const observer = new IntersectionObserver(
      (entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        if (!onScreen) video.pause();
        else if (!calm.matches && !pausedByVisitor) {
          // Some browsers refuse to autoplay. The still and controls remain.
          video.play().catch(() => {});
        }
      },
      { threshold: 0.4 },
    );
    const onPause = () => {
      if (onScreen && !document.hidden) pausedByVisitor = true;
    };
    const onPlay = () => {
      pausedByVisitor = false;
    };

    observer.observe(video);
    video.addEventListener("pause", onPause);
    video.addEventListener("play", onPlay);
    return () => {
      observer.disconnect();
      video.removeEventListener("pause", onPause);
      video.removeEventListener("play", onPlay);
    };
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={still}
      aria-label={label}
      controls
      loop
      muted
      playsInline
      preload="none"
      {...rest}
    />
  );
}
