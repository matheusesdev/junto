"use client";

import { Play, X } from "lucide-react";
import { useRef } from "react";

/** O vídeo de 36 segundos abre por cima da página. Nada dele é baixado antes do toque. */
export function Video() {
  const caixa = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  return (
    <>
      <button type="button" className="cv-assistir" onClick={() => {
        caixa.current!.showModal();
        video.current!.currentTime = 0;
        video.current!.play().catch(() => {}); // se o aparelho não deixar, os controles já estão na tela
      }}><span aria-hidden><Play /></span> Ver o vídeo</button>
      <dialog ref={caixa} className="cv-video" aria-label="Vídeo de apresentação do Juntô" onClose={() => video.current!.pause()} onClick={(e) => { if (e.target === caixa.current) caixa.current.close(); }}>
        <video ref={video} src="/conheca/juntar-a-dois.mp4" poster="/conheca/capa.webp" width={720} height={1280} preload="none" playsInline controls />
        <button type="button" aria-label="Fechar o vídeo" onClick={() => caixa.current!.close()}><X aria-hidden /></button>
      </dialog>
    </>
  );
}
