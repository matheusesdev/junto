/** O emoji pidão, redesenhado em vetor. Com `feliz`, depois que a pessoa guarda. */
export function Carinha({ feliz = false }: { feliz?: boolean }) {
  return (
    <svg viewBox="0 60 660 660" aria-hidden>
      <defs>
        <radialGradient id="bota-corpo" gradientUnits="userSpaceOnUse" cx="290" cy="250" r="430">
          <stop offset="0" stopColor="#fff08a" /><stop offset=".45" stopColor="#ffdf48" /><stop offset=".72" stopColor="#fdb92a" /><stop offset=".92" stopColor="#ee8d12" /><stop offset="1" stopColor="#f3a13c" />
        </radialGradient>
        <radialGradient id="bota-lado" gradientUnits="userSpaceOnUse" cx="80" cy="440" r="205">
          <stop offset="0" stopColor="#ffee80" /><stop offset=".4" stopColor="#fed03c" /><stop offset=".75" stopColor="#f1960f" /><stop offset="1" stopColor="#f6ab4d" />
        </radialGradient>
        <linearGradient id="bota-traco" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a2a08" /><stop offset="1" stopColor="#8f4a10" /></linearGradient>
        <filter id="bota-borrao" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22" /></filter>
        <clipPath id="bota-recorte"><path d="M62 385C62 205 190 90 342 90s280 125 280 285c0 128-82 226-192 260-58 18-98 33-145 33-80 0-130-66-130-148 0-60-93-60-93-135Z" /></clipPath>
      </defs>
      <ellipse cx="330" cy="655" rx="270" ry="26" fill="#7a4a10" opacity=".3" filter="url(#bota-borrao)" />
      <path d="M66 392C22 412 2 462 4 516c3 74 54 124 118 124 34 0 60-8 78-26l30-180Z" fill="url(#bota-lado)" />
      <path d="M62 385C62 205 190 90 342 90s280 125 280 285c0 128-82 226-192 260-58 18-98 33-145 33-80 0-130-66-130-148 0-60-93-60-93-135Z" fill="url(#bota-corpo)" />
      <g clipPath="url(#bota-recorte)">
        <path d="M150 500c4 90 60 176 140 176" fill="none" stroke="#c96a06" strokeWidth="26" opacity=".6" filter="url(#bota-borrao)" />
        <path d="M205 560c90 20 200-20 260-130 40 80-10 190-130 220-70 10-120-30-130-90Z" fill="#e98508" opacity=".55" filter="url(#bota-borrao)" />
        <ellipse cx="250" cy="450" rx="60" ry="26" fill="#fff" opacity=".6" filter="url(#bota-borrao)" />
      </g>
      <ellipse cx="128" cy="428" rx="46" ry="34" fill="#ffe462" filter="url(#bota-borrao)" />
      <ellipse cx="330" cy="135" rx="150" ry="34" fill="#fff" opacity=".65" filter="url(#bota-borrao)" />
      <ellipse cx="72" cy="432" rx="30" ry="16" fill="#fff" opacity=".6" filter="url(#bota-borrao)" />
      {feliz ? (
        <g fill="none" stroke="url(#bota-traco)" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round">
          <path d="M385 268c18-26 46-34 70-22M548 246c20-8 40 2 50 22" />
          <path d="M400 372c14-38 74-38 92 0M540 368c10-32 52-32 64 0" />
          <path d="M452 420c14 66 84 70 104 4 -30 10-74 8-104-4Z" fill="#7c2d12" />
          <ellipse cx="385" cy="420" rx="34" ry="19" fill="#fb7185" stroke="none" opacity=".5" />
        </g>
      ) : (
        <g fill="url(#bota-traco)">
          <path d="M378 278c36 0 62-18 76-54 6 36-20 66-54 64-12 0-22-4-22-10ZM546 238c12 30 34 50 60 60-26 10-58-18-60-60Z" />
          <path d="M400 344c22 22 72 26 98 4-4 36-26 56-50 56s-44-22-48-60ZM542 346c14 16 44 20 62 8-2 28-14 44-30 44s-30-20-32-52Z" />
          <path d="M478 442l60-6c12 0 12 18 0 20l-60 6c-12 0-12-18 0-20Z" />
        </g>
      )}
    </svg>
  );
}
