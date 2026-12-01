import { CitrusAccentsLayer, SmoothieCupSvgGroup } from "./smoothie-error-art";
import type { ErrorIllustrationType } from "./types";

interface ErrorIllustrationProps {
  type: ErrorIllustrationType;
  code?: string;
}

export function ErrorIllustration({ type, code }: ErrorIllustrationProps) {
  return (
    <div
      className="relative mx-auto flex w-full max-w-[300px] items-center justify-center select-none sm:max-w-[340px] lg:max-w-[380px]"
      aria-hidden="true"
    >
      <div className="relative flex aspect-square w-full items-center justify-center">
        <svg viewBox="0 0 320 320" className="h-full w-full overflow-visible" role="presentation">
          <circle cx="160" cy="160" r="126" fill="#FFFFFF" stroke="#E5E5E5" strokeWidth="1.5" />
          <circle
            cx="160"
            cy="160"
            r="142"
            fill="none"
            stroke="#E5E5E5"
            strokeWidth="1"
            strokeDasharray="4 8"
            className="ld-anim-orbit"
          />

          <circle cx="168" cy="158" r="82" fill="#D6DF9A" opacity="0.22" />

          {type === "missing-smoothie" && (
            <>
              <CitrusAccentsLayer />

              <ellipse cx="160" cy="266" rx="46" ry="8" fill="#262626" className="ld-anim-shadow" />

              <SmoothieCupSvgGroup liquidFill="#D6DF9A" cupMotionClass="ld-anim-cup-float" />

              <g className="ld-anim-citrus-b">
                <circle cx="236" cy="132" r="22" fill="#FFFFFF" stroke="#262626" strokeWidth="3" />
                <text
                  x="236"
                  y="140"
                  textAnchor="middle"
                  fill="#262626"
                  fontSize="24"
                  fontWeight="500"
                  fontFamily="Playfair Display, Georgia, serif"
                >
                  ?
                </text>
              </g>

              <path
                d="M78 164 C84 148 96 144 106 148"
                fill="none"
                stroke="#737373"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="3 5"
              />
            </>
          )}

          {type === "server-trouble" && (
            <>
              <CitrusAccentsLayer />

              <path
                d="M112 72 C106 62 116 54 110 44"
                fill="none"
                stroke="#737373"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="ld-anim-steam-1"
              />
              <path
                d="M214 82 C220 72 210 64 216 54"
                fill="none"
                stroke="#737373"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="ld-anim-steam-2"
              />

              <ellipse cx="160" cy="264" rx="48" ry="8" fill="#262626" className="ld-anim-shadow" />

              <SmoothieCupSvgGroup liquidFill="#D6DF9A" cupMotionClass="ld-anim-cup-wobble" />

              <circle cx="234" cy="166" r="6" fill="#D6DF9A" stroke="#262626" strokeWidth="2" className="ld-anim-citrus-a" />
              <circle cx="88" cy="144" r="5" fill="#FFFFFF" stroke="#262626" strokeWidth="2" className="ld-anim-citrus-b" />
            </>
          )}

          {type === "access-lock" && (
            <>
              <CitrusAccentsLayer />

              <ellipse cx="160" cy="256" rx="48" ry="8" fill="#262626" className="ld-anim-shadow" />

              <g className="ld-anim-lock">
                <path
                  d="M124 146 L124 114 C124 91 140 76 160 76 C180 76 196 91 196 114 L196 146"
                  fill="none"
                  stroke="#262626"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path
                  d="M134 146 L134 116 C134 99 145 88 160 88 C175 88 186 99 186 116 L186 146"
                  fill="none"
                  stroke="#737373"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <rect x="104" y="142" width="112" height="96" rx="18" fill="#FFFFFF" stroke="#262626" strokeWidth="6.5" />
                <rect x="116" y="186" width="88" height="40" rx="10" fill="#D6DF9A" opacity="0.72" />
                <circle cx="160" cy="181" r="10.5" fill="#262626" />
                <path
                  d="M155 186 L152 208 C151.7 210.5 153.5 212 156 212 L164 212 C166.5 212 168.3 210.5 168 208 L165 186 Z"
                  fill="#262626"
                />
              </g>
            </>
          )}

          {type === "auth-welcome" && (
            <>
              <CitrusAccentsLayer />

              <ellipse cx="144" cy="264" rx="44" ry="8" fill="#262626" className="ld-anim-shadow" />

              <SmoothieCupSvgGroup
                liquidFill="#D6DF9A"
                cupMotionClass="ld-anim-cup-float"
                cupTransform="translate(-14, 0) scale(0.95)"
              />

              <g className="ld-anim-key">
                <circle cx="228" cy="118" r="24" fill="#D6DF9A" opacity="0.85" />
                <circle cx="228" cy="118" r="14" fill="#FFFFFF" stroke="#262626" strokeWidth="4.5" />
                <circle cx="228" cy="118" r="4" fill="#262626" />
                <path
                  d="M228 132 L228 182 M228 164 L240 164 M228 176 L237 176"
                  fill="none"
                  stroke="#262626"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </>
          )}

          {type === "kitchen-break" && (
            <>
              <CitrusAccentsLayer />

              <path
                d="M126 68 C122 58 130 50 126 40"
                fill="none"
                stroke="#737373"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="ld-anim-steam-1"
              />
              <path
                d="M148 56 C144 46 152 38 148 28"
                fill="none"
                stroke="#737373"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="ld-anim-steam-2"
              />

              <ellipse cx="146" cy="264" rx="44" ry="8" fill="#262626" className="ld-anim-shadow" />

              <SmoothieCupSvgGroup
                liquidFill="#D6DF9A"
                cupMotionClass="ld-anim-cup-float"
                cupTransform="translate(-12, 2) scale(0.94)"
              />

              <g>
                <circle cx="222" cy="112" r="28" fill="#FFFFFF" stroke="#262626" strokeWidth="4.5" />
                <circle cx="222" cy="112" r="20" fill="#D6DF9A" opacity="0.4" />
                <line x1="222" y1="112" x2="233" y2="112" stroke="#262626" strokeWidth="3.5" strokeLinecap="round" />
                <line
                  x1="222"
                  y1="112"
                  x2="222"
                  y2="96"
                  stroke="#262626"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="ld-anim-clock"
                />
                <circle cx="222" cy="112" r="3.5" fill="#262626" />
              </g>
            </>
          )}

          {type === "network-offline" && (
            <>
              <CitrusAccentsLayer />

              <g>
                <path
                  d="M116 86 C138 64 182 64 204 86"
                  fill="none"
                  stroke="#737373"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="6 6"
                  className="ld-anim-signal-3"
                />
                <path
                  d="M130 102 C146 86 174 86 190 102"
                  fill="none"
                  stroke="#262626"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  className="ld-anim-signal-2"
                />
                <circle cx="160" cy="116" r="4.5" fill="#262626" className="ld-anim-signal-1" />
              </g>

              <ellipse cx="160" cy="268" rx="42" ry="7" fill="#262626" className="ld-anim-shadow" />

              <SmoothieCupSvgGroup
                liquidFill="#D6DF9A"
                cupMotionClass="ld-anim-cup-float"
                cupTransform="translate(24, 52) scale(0.85)"
                showStraw={false}
              />
            </>
          )}

          {type === "unexpected-generic" && (
            <>
              <CitrusAccentsLayer />

              <ellipse cx="160" cy="242" rx="66" ry="16" fill="#D6DF9A" opacity="0.55" className="ld-anim-ripple" />
              <ellipse cx="160" cy="242" rx="44" ry="9" fill="#FFFFFF" opacity="0.5" />

              <SmoothieCupSvgGroup
                liquidFill="#D6DF9A"
                cupMotionClass="ld-anim-cup-wobble"
                cupTransform="translate(10, -8) rotate(-8 160 170) scale(0.95)"
              />
            </>
          )}
        </svg>

        {code && type === "missing-smoothie" && <span className="sr-only">Error code {code}</span>}
      </div>
    </div>
  );
}
