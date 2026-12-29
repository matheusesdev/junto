"use client";

import { Play } from "lucide-react";
import { useRef, useState } from "react";

/** O vídeo de 36 segundos. Nada dele é baixado antes do toque; até lá aparece só a capa. */
export function Video() {
  const video = useRef<HTMLVideoElement>(null);
  const [aberto, setAberto] = useState(false);
  return (
    <div className="cv-video">
      <video ref={video} src="/conheca/juntar-a-dois.mp4" poster="/conheca/capa.webp" width={720} height={1280} preload="none" playsInline controls={aberto} tabIndex={aberto ? 0 : -1} aria-label="Vídeo de apresentação do Juntô, com 36 segundos" />
      {!aberto && (
        <button type="button" aria-label="Assistir ao vídeo, com som" onClick={() => {
          setAberto(true);
          video.current!.play().catch(() => {}); // se o aparelho não deixar, os controles já estão na tela
          video.current!.focus({ preventScroll: true });
        }}><Play aria-hidden /></button>
      )}
    </div>
  );
}
