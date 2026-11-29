"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

type Props = { src: string; poster: string; descripcion: string; proporcion: string; className?: string };

/** Video en loop sin audio: se reproduce sólo cuando está a la vista y respeta "reducir movimiento". */
export function VideoDemo({ src, poster, descripcion, proporcion, className = "" }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const pausadoPorUsuario = useRef(false);
  const [reproduciendo, setReproduciendo] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) video.pause();
        else if (!pausadoPorUsuario.current) void video.play().catch(() => {});
      },
      { threshold: 0.35 },
    );
    observador.observe(video);
    return () => observador.disconnect();
  }, []);

  function alternar() {
    const video = ref.current;
    if (!video) return;
    pausadoPorUsuario.current = !video.paused;
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
  }

  return (
    <figure className={className}>
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-neutral-900">
        <video
          ref={ref}
          src={src}
          poster={poster}
          muted
          loop
          playsInline
          preload="none"
          aria-label={descripcion}
          onPlay={() => setReproduciendo(true)}
          onPause={() => setReproduciendo(false)}
          className={`block w-full object-cover ${proporcion}`}
        />
        <button
          type="button"
          onClick={alternar}
          aria-label={reproduciendo ? "Pausar video" : "Reproducir video"}
          className="absolute bottom-3 left-3 grid size-11 cursor-pointer place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/80"
        >
          {reproduciendo ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
        </button>
      </div>
      <figcaption className="mt-3 text-center text-sm text-neutral-400">{descripcion}</figcaption>
    </figure>
  );
}
