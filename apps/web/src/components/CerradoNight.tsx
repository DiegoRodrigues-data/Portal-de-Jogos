// Fundo animado da área das crianças: noite no Cerrado. Céu com estrelas piscando, lua,
// estrela cadente, vaga-lumes e três camadas de morros com árvores tortas, cupinzeiros e um
// ipê-amarelo soltando flores. No computador as camadas acompanham o mouse (paralaxe).
// Tudo em CSS/SVG, sem imagens; com "reduzir movimento" fica parado.
import { useEffect, useMemo, useRef, type CSSProperties } from 'react';

/** Números pseudoaleatórios estáveis (o céu é o mesmo a cada visita). */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Vars = CSSProperties & Record<`--${string}`, string | number>;

export function CerradoNight() {
  const root = useRef<HTMLDivElement>(null);

  const { stars, sparkles, flies, petals } = useMemo(() => {
    const r = rng(7);
    return {
      stars: Array.from({ length: 70 }, () => ({
        x: r() * 100,
        y: r() * 62,
        s: 1 + r() * 2.2,
        t: 2 + r() * 4,
        d: -r() * 6,
      })),
      sparkles: Array.from({ length: 6 }, () => ({
        x: 4 + r() * 92,
        y: 4 + r() * 40,
        s: 10 + r() * 8,
        t: 3 + r() * 3,
        d: -r() * 5,
      })),
      flies: Array.from({ length: 14 }, () => ({
        x: r() * 100,
        y: 45 + r() * 45,
        dx: (r() - 0.5) * 120,
        dy: -20 - r() * 60,
        t: 7 + r() * 7,
        d: -r() * 12,
      })),
      petals: Array.from({ length: 7 }, () => ({
        x: 600 + r() * 90,
        y: 95 + r() * 45,
        dx: 30 + r() * 90,
        t: 7 + r() * 6,
        d: -r() * 12,
      })),
    };
  }, []);

  // Paralaxe só com mouse (no celular o dedo está ocupado jogando).
  useEffect(() => {
    const el = root.current;
    if (
      !el ||
      !matchMedia('(pointer: fine)').matches ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--mx', ((e.clientX / innerWidth - 0.5) * 2).toFixed(3));
        el.style.setProperty('--my', ((e.clientY / innerHeight - 0.5) * 2).toFixed(3));
      });
    };
    addEventListener('pointermove', move);
    return () => {
      removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={root}
      aria-hidden
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #050818 0%, #0b1026 38%, #16205a 78%, #24306a 100%)' }}
    >
      {/* brilho do horizonte */}
      <div
        className="absolute inset-x-0 bottom-0 h-[55%]"
        style={{
          background: 'radial-gradient(70% 60% at 50% 100%, rgb(155 123 255 / 0.22), transparent 70%)',
        }}
      />

      {/* estrelas */}
      <div className="parallax absolute inset-0" style={{ '--depth': -4 } as Vars}>
        {stars.map((s, i) => (
          <span
            key={i}
            className="twinkle absolute rounded-full bg-white"
            style={
              {
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: s.s,
                height: s.s,
                '--t': `${s.t}s`,
                '--d': `${s.d}s`,
              } as Vars
            }
          />
        ))}
        {sparkles.map((s, i) => (
          <span
            key={`b${i}`}
            className="twinkle absolute bg-[#fff6d6]"
            style={
              {
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: s.s,
                height: s.s,
                clipPath: 'polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%)',
                filter: 'drop-shadow(0 0 4px #ffe9a8)',
                '--t': `${s.t}s`,
                '--d': `${s.d}s`,
              } as Vars
            }
          />
        ))}
        <span
          className="shooting-star absolute top-[9%] left-[82%] h-[2px] w-32 rounded-full"
          style={{ background: 'linear-gradient(90deg, #fff, rgb(255 255 255 / 0))' }}
        />
      </div>

      {/* lua */}
      <div className="parallax absolute top-[6%] right-[8%] sm:right-[12%]" style={{ '--depth': -8 } as Vars}>
        <div
          className="moon-glow absolute -inset-24 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgb(255 233 168 / 0.45) 0%, rgb(255 204 0 / 0.12) 40%, transparent 70%)',
          }}
        />
        <div
          className="relative h-16 w-16 rounded-full sm:h-20 sm:w-20"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #fffbe8, #fff3cf 55%, #f3dc9c)',
            boxShadow: '0 0 30px 6px rgb(255 233 168 / 0.5)',
          }}
        >
          <span className="absolute top-[28%] left-[52%] h-[18%] w-[18%] rounded-full bg-[#ecd593]/70" />
          <span className="absolute top-[58%] left-[30%] h-[12%] w-[12%] rounded-full bg-[#ecd593]/60" />
          <span className="absolute top-[62%] left-[62%] h-[9%] w-[9%] rounded-full bg-[#ecd593]/50" />
        </div>
      </div>

      {/* morros do fundo: árvores tortas e cupinzeiros */}
      <svg
        className="parallax absolute inset-x-[-40px] bottom-0 h-[max(46vh,24vw)] w-[calc(100%+80px)]"
        style={{ '--depth': -10 } as Vars}
        viewBox="0 0 1600 360"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="cn-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a3880" />
            <stop offset=".25" stopColor="#1b2550" />
          </linearGradient>
        </defs>
        <path d="M0 170 Q200 110 420 150 T820 130 T1240 150 T1600 120 V360 H0Z" fill="url(#cn-far)" />
        <g stroke="#141c45" strokeWidth="7" strokeLinecap="round" fill="none">
          <path d="M200 160 q-8 -40 14 -70 q14 -22 -6 -46" />
          <path d="M214 92 q28 -12 40 -40" />
          <path d="M1420 140 q10 -46 -10 -78 q-14 -24 6 -52" />
          <path d="M1412 66 q-32 -10 -48 -34" />
        </g>
        <g fill="#141c45">
          <ellipse cx="206" cy="42" rx="52" ry="24" />
          <ellipse cx="256" cy="54" rx="32" ry="16" />
          <ellipse cx="1422" cy="18" rx="54" ry="24" />
          <ellipse cx="1364" cy="34" rx="34" ry="16" />
          <path d="M330 152 q8 -44 20 -50 q12 6 18 50z" />
          <path d="M1060 148 q6 -34 15 -38 q10 4 14 38z" />
          <path d="M1180 150 q8 -46 20 -52 q12 6 18 52z" />
        </g>
      </svg>

      {/* morros do meio: ipê-amarelo e uma árvore torta perto do centro (aparecem no celular) */}
      <svg
        className="parallax absolute inset-x-[-40px] bottom-0 h-[max(34vh,23vw)] w-[calc(100%+80px)]"
        style={{ '--depth': -18 } as Vars}
        viewBox="0 0 1600 360"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="cn-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#22306e" />
            <stop offset=".3" stopColor="#151d42" />
          </linearGradient>
          <radialGradient id="cn-ipe">
            <stop offset="0" stopColor="#ffd23f" />
            <stop offset="1" stopColor="#e0a100" />
          </radialGradient>
        </defs>
        <path d="M0 230 Q300 180 640 215 T1200 205 T1600 190 V360 H0Z" fill="url(#cn-mid)" />
        {/* ipê (só em telas largas: no celular em pé ficaria atrás dos botões) */}
        <g className="max-sm:hidden" stroke="#0f1636" strokeWidth="9" strokeLinecap="round" fill="none">
          <path d="M640 222 q-6 -40 6 -66 q10 -22 0 -44" />
          <path d="M646 160 q24 -10 36 -34" />
          <path d="M644 136 q-22 -8 -30 -26" />
        </g>
        <g className="max-sm:hidden" fill="url(#cn-ipe)" opacity=".9">
          <circle cx="612" cy="104" r="26" />
          <circle cx="646" cy="86" r="32" />
          <circle cx="684" cy="112" r="26" />
          <circle cx="664" cy="124" r="20" />
          <circle cx="628" cy="128" r="18" />
          <circle cx="590" cy="122" r="14" />
        </g>
        <g className="max-sm:hidden" fill="#fff3b0" opacity=".55">
          <circle cx="636" cy="76" r="5" />
          <circle cx="660" cy="80" r="4" />
          <circle cx="604" cy="96" r="4" />
          <circle cx="690" cy="102" r="4" />
        </g>
        {petals.map((p, i) => (
          <ellipse
            key={i}
            className="petal max-sm:hidden"
            cx={p.x}
            cy={p.y}
            rx="4"
            ry="2.6"
            fill="#ffd23f"
            style={
              {
                transformBox: 'fill-box',
                transformOrigin: 'center',
                '--dx': `${p.dx}px`,
                '--t': `${p.t}s`,
                '--d': `${p.d}s`,
                '--fall': '150px',
              } as Vars
            }
          />
        ))}
        {/* árvore torta e cupinzeiro */}
        <g stroke="#0f1636" strokeWidth="8" strokeLinecap="round" fill="none">
          <path d="M1010 212 q10 -40 -8 -64 q-12 -20 4 -42" />
          <path d="M1004 140 q-30 -8 -44 -30" />
        </g>
        <g fill="#0f1636">
          <ellipse cx="1012" cy="96" rx="44" ry="20" />
          <ellipse cx="958" cy="106" rx="28" ry="13" />
          <path d="M880 214 q8 -48 22 -56 q14 8 20 56z" />
          <path d="M110 214 q10 -56 26 -64 q16 10 22 64z" />
          <path d="M1500 200 q8 -44 20 -50 q14 8 18 50z" />
        </g>
      </svg>

      {/* vaga-lumes */}
      {flies.map((f, i) => (
        <span
          key={i}
          className="firefly absolute h-1.5 w-1.5 rounded-full bg-[#fff59a]"
          style={
            {
              left: `${f.x}%`,
              top: `${f.y}%`,
              boxShadow: '0 0 8px 3px rgb(255 230 90 / 0.7)',
              '--dx': `${f.dx}px`,
              '--dy': `${f.dy}px`,
              '--t': `${f.t}s`,
              '--d': `${f.d}s`,
            } as Vars
          }
        />
      ))}

      {/* chão da frente com capim */}
      <svg
        className="parallax absolute inset-x-[-40px] bottom-0 h-[max(18vh,13vw)] w-[calc(100%+80px)]"
        style={{ '--depth': -28 } as Vars}
        viewBox="0 0 1600 200"
        preserveAspectRatio="xMidYMax slice"
      >
        <path d="M0 110 Q400 70 800 98 T1600 86 V200 H0Z" fill="#0d1331" />
        <g stroke="#0d1331" strokeWidth="5" strokeLinecap="round">
          {[90, 260, 470, 610, 760, 905, 1040, 1190, 1330, 1500].map((x, i) => (
            <g key={x} transform={`translate(${x} ${i % 2 ? 98 : 92})`}>
              <path d="M0 6 l-10 -24" />
              <path d="M4 6 l2 -30" />
              <path d="M8 6 l12 -22" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
