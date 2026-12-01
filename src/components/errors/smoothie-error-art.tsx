interface SmoothieCupArtProps {
  liquidFill?: string;
  cupMotionClass?: string;
  cupTransform?: string;
  showStraw?: boolean;
}

/**
 * Reusable La Douceur signature smoothie cup vector drawn directly in the
 * official logo's geometric line-art proportions: domed lid, rounded collar,
 * tapered cup body, three diagonal reflection slashes, citrus liquid fill,
 * and angled bent straw.
 */
export function SmoothieCupSvgGroup({
  liquidFill = "#D6DF9A",
  cupMotionClass = "ld-anim-cup-float",
  cupTransform,
  showStraw = true,
}: SmoothieCupArtProps) {
  return (
    <g className={cupMotionClass}>
      <g transform={cupTransform}>
        {showStraw && (
          <g className="ld-anim-straw">
            <path
              d="M158 118 L153 60 C152.5 55 155.5 51 160 49 L204 30"
              fill="none"
              stroke="#262626"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        <path
          d="M116 118 C116 90 135 72 160 72 C185 72 204 90 204 118"
          fill="#FFFFFF"
          stroke="#262626"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d="M113 136 L124 234 C124.8 240.5 129.5 245 136 245 L184 245 C190.5 245 195.2 240.5 196 234 L207 136 Z"
          fill="#FFFFFF"
          stroke="#262626"
          strokeWidth="6"
          strokeLinejoin="round"
        />

        <g className="ld-anim-liquid">
          <path
            d="M127 187 L193 187 L188.5 232 C188 236 185 238 181 238 L139 238 C135 238 132 236 131.5 232 Z"
            fill={liquidFill}
          />
          <path
            d="M128 187 Q144 182 160 187 T192 187"
            fill="none"
            stroke="#262626"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.35"
          />
        </g>

        <line
          x1="126"
          y1="147"
          x2="133.5"
          y2="233"
          stroke="#262626"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <line
          x1="194"
          y1="147"
          x2="186.5"
          y2="233"
          stroke="#262626"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        <line
          x1="138"
          y1="164"
          x2="152"
          y2="150"
          stroke="#262626"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <line
          x1="146"
          y1="176"
          x2="173"
          y2="149"
          stroke="#262626"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <line
          x1="167"
          y1="176"
          x2="180"
          y2="163"
          stroke="#262626"
          strokeWidth="5"
          strokeLinecap="round"
        />

        <rect
          x="104"
          y="117"
          width="112"
          height="20"
          rx="6"
          fill="#FFFFFF"
          stroke="#262626"
          strokeWidth="6"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}

/** Subtle floating citrus slices and minimalist brand accents shared across scenes. */
export function CitrusAccentsLayer() {
  return (
    <g aria-hidden="true">
      <g className="ld-anim-citrus-a">
        <circle cx="64" cy="96" r="18" fill="#D6DF9A" opacity="0.65" />
        <circle cx="64" cy="96" r="12" fill="none" stroke="#262626" strokeWidth="1.75" opacity="0.55" />
        <line x1="64" y1="84" x2="64" y2="108" stroke="#262626" strokeWidth="1.25" opacity="0.45" />
        <line x1="52" y1="96" x2="76" y2="96" stroke="#262626" strokeWidth="1.25" opacity="0.45" />
      </g>

      <circle cx="256" cy="214" r="9" fill="#D6DF9A" className="ld-anim-citrus-b" />

      <circle cx="248" cy="84" r="5" fill="#E5E5E5" className="ld-anim-citrus-a" />
      <circle cx="72" cy="218" r="5.5" fill="#E5E5E5" className="ld-anim-citrus-b" />
    </g>
  );
}
