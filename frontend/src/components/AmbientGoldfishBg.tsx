interface KoiSvgProps {
    width: number;
    height: number;
    gradId: string;
    tailGradId: string;
    primary?: string;
    secondary?: string;
    accent?: string;
}

function KoiSvg({
    width,
    height,
    gradId,
    tailGradId,
    primary = "#f59e0b",
    secondary = "#fbbf24",
    accent = "#ea580c",
}: KoiSvgProps) {
    return (
        <svg
            width={width}
            height={height}
            viewBox="0 0 380 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="blur-[0.5px]"
        >
            {/* Soft concentric water ripples */}
            <ellipse
                cx="225"
                cy="100"
                rx="125"
                ry="62"
                stroke={primary}
                strokeWidth="1.2"
                strokeOpacity="0.28"
            />
            <ellipse
                cx="225"
                cy="100"
                rx="158"
                ry="80"
                stroke={primary}
                strokeWidth="0.9"
                strokeOpacity="0.16"
            />

            {/* Flowing veil-tail */}
            <g className="animate-ambient-tail">
                <path
                    d="M126 100 C88 60, 30 34, 10 66 C40 86, 44 96, 16 114 C46 114, 40 128, 12 148 C40 168, 92 136, 126 100 Z"
                    fill={`url(#${tailGradId})`}
                />
            </g>

            {/* Pectoral fins */}
            <path
                d="M210 68 C190 28, 148 20, 140 44 C164 56, 178 66, 192 78 Z"
                fill={secondary}
                fillOpacity="0.72"
            />
            <path
                d="M210 132 C190 172, 148 180, 140 156 C164 144, 178 134, 192 122 Z"
                fill={secondary}
                fillOpacity="0.72"
            />

            {/* Graceful top-down goldfish body */}
            <path
                d="M116 100 C145 54, 232 48, 290 74 C324 89, 332 111, 290 126 C232 152, 145 146, 116 100 Z"
                fill={`url(#${gradId})`}
            />

            {/* Dorsal highlight */}
            <path
                d="M148 100 C186 91, 244 91, 288 100 C244 109, 186 109, 148 100 Z"
                fill="#fef3c7"
                fillOpacity="0.6"
            />

            {/* Subtle koi markings */}
            <ellipse cx="242" cy="94" rx="18" ry="11" fill={accent} fillOpacity="0.45" />
            <ellipse cx="188" cy="108" rx="14" ry="8" fill={accent} fillOpacity="0.35" />

            {/* Soft top-down eyes */}
            <circle cx="295" cy="83" r="4.2" fill="#78350f" fillOpacity="0.55" />
            <circle cx="295" cy="117" r="4.2" fill="#78350f" fillOpacity="0.55" />

            <defs>
                <linearGradient
                    id={gradId}
                    x1="116"
                    y1="100"
                    x2="326"
                    y2="100"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor={secondary} />
                    <stop offset="55%" stopColor={primary} />
                    <stop offset="100%" stopColor={accent} />
                </linearGradient>
                <linearGradient
                    id={tailGradId}
                    x1="10"
                    y1="100"
                    x2="126"
                    y2="100"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#fde68a" stopOpacity="0.4" />
                    <stop offset="100%" stopColor={primary} stopOpacity="0.95" />
                </linearGradient>
            </defs>
        </svg>
    );
}

export function AmbientGoldfishBg() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-y-0 left-60 right-0 z-0 overflow-hidden select-none"
        >
            {/* 1. Giant hero goldfish */}
            <div className="absolute top-0 left-0 animate-koi-hero opacity-[0.13] dark:opacity-[0.16]">
                <KoiSvg
                    width={620}
                    height={326}
                    gradId="koiHeroBody"
                    tailGradId="koiHeroTail"
                    primary="#f59e0b"
                    secondary="#fbbf24"
                    accent="#ea580c"
                />
            </div>

            {/* 2. Large companion goldfish (warm coral-gold) */}
            <div className="absolute top-0 left-0 animate-koi-companion-1 opacity-[0.10] dark:opacity-[0.13]">
                <KoiSvg
                    width={440}
                    height={232}
                    gradId="koiComp1Body"
                    tailGradId="koiComp1Tail"
                    primary="#fb923c"
                    secondary="#fdba74"
                    accent="#f43f5e"
                />
            </div>

            {/* 3. Medium companion goldfish (soft honey gold) */}
            <div className="absolute top-0 left-0 animate-koi-companion-2 opacity-[0.09] dark:opacity-[0.12]">
                <KoiSvg
                    width={360}
                    height={190}
                    gradId="koiComp2Body"
                    tailGradId="koiComp2Tail"
                    primary="#eab308"
                    secondary="#fde047"
                    accent="#d97706"
                />
            </div>

            {/* 4. Nimble small goldfish */}
            <div className="absolute top-0 left-0 animate-koi-small opacity-[0.11] dark:opacity-[0.14]">
                <KoiSvg
                    width={240}
                    height={126}
                    gradId="koiSmallBody"
                    tailGradId="koiSmallTail"
                    primary="#f59e0b"
                    secondary="#fde68a"
                    accent="#ea580c"
                />
            </div>

            {/* 5. Cute floating jellyfish (top-right area) */}
            <div className="absolute top-[16%] right-[12%] animate-jelly-float opacity-[0.15] dark:opacity-[0.22]">
                <svg
                    width="96"
                    height="120"
                    viewBox="0 0 96 120"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    {/* Bell dome */}
                    <path
                        d="M16 54 C16 24, 30 12, 48 12 C66 12, 80 24, 80 54 C72 60, 62 54, 48 58 C34 54, 24 60, 16 54 Z"
                        fill="#f472b6"
                    />
                    <path
                        d="M28 42 C28 28, 36 20, 48 20 C56 20, 62 24, 66 32"
                        stroke="#fbcfe8"
                        strokeWidth="4"
                        strokeLinecap="round"
                        opacity="0.7"
                    />
                    {/* Cute eyes & tiny smile */}
                    <circle cx="38" cy="40" r="2.6" fill="#831843" />
                    <circle cx="58" cy="40" r="2.6" fill="#831843" />
                    <circle cx="38.8" cy="39.2" r="0.9" fill="#ffffff" />
                    <circle cx="58.8" cy="39.2" r="0.9" fill="#ffffff" />
                    <path
                        d="M44 45 Q48 49 52 45"
                        stroke="#831843"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                    />
                    {/* Flowing tentacles */}
                    <path d="M28 58 C24 74, 32 86, 26 104" stroke="#f472b6" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
                    <path d="M41 59 C45 78, 37 90, 42 110" stroke="#ec4899" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
                    <path d="M55 59 C51 78, 59 92, 54 108" stroke="#ec4899" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
                    <path d="M68 58 C72 74, 64 86, 70 102" stroke="#f472b6" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
                </svg>
            </div>

            {/* 6. Cute baby sea turtle gliding gently */}
            <div className="absolute top-0 left-0 animate-turtle-glide opacity-[0.13] dark:opacity-[0.18]">
                <svg
                    width="150"
                    height="110"
                    viewBox="0 0 150 110"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    {/* Flippers */}
                    <path d="M78 32 C84 10, 102 8, 104 22 C100 32, 92 38, 84 40 Z" fill="#34d399" />
                    <path d="M78 78 C84 100, 102 102, 104 88 C100 78, 92 72, 84 70 Z" fill="#34d399" />
                    <path d="M36 38 C24 28, 16 32, 22 42 C26 46, 32 46, 38 45 Z" fill="#10b981" />
                    <path d="M36 72 C24 82, 16 78, 22 68 C26 64, 32 64, 38 65 Z" fill="#10b981" />
                    {/* Head */}
                    <ellipse cx="118" cy="55" rx="18" ry="13" fill="#34d399" />
                    <circle cx="124" cy="49" r="2.5" fill="#064e3b" />
                    <circle cx="124" cy="61" r="2.5" fill="#064e3b" />
                    {/* Shell */}
                    <ellipse cx="66" cy="55" rx="34" ry="25" fill="#059669" />
                    <polygon points="56,42 76,42 84,55 76,68 56,68 48,55" fill="#10b981" stroke="#a7f3d0" strokeWidth="1.5" />
                </svg>
            </div>

            {/* 7. Cute starfish resting on bottom-left rocks */}
            <div className="absolute bottom-3 left-[215px] animate-starfish-wiggle opacity-[0.20] dark:opacity-[0.25]">
                <svg width="56" height="56" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                        d="M30 6 L36.5 21 L53 22.5 L40.5 33.5 L44.5 50 L30 41 L15.5 50 L19.5 33.5 L7 22.5 L23.5 21 Z"
                        fill="#fb7185"
                        stroke="#fda4af"
                        strokeWidth="2"
                        strokeLinejoin="round"
                    />
                    <circle cx="25" cy="29" r="2" fill="#881337" />
                    <circle cx="35" cy="29" r="2" fill="#881337" />
                    <path d="M27.5 34 Q30 36.5 32.5 34" stroke="#881337" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
            </div>

            {/* 8. Cute tiny crab scuttling along the bottom-right seabed */}
            <div className="absolute bottom-2 right-[150px] animate-crab-scuttle opacity-[0.19] dark:opacity-[0.24]">
                <svg width="68" height="48" viewBox="0 0 68 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                    {/* Claws */}
                    <path d="M16 24 C8 16, 6 8, 14 8 C18 8, 18 14, 15 16 C18 15, 22 18, 22 24 Z" fill="#f97316" />
                    <path d="M52 24 C60 16, 62 8, 54 8 C50 8, 50 14, 53 16 C50 15, 46 18, 46 24 Z" fill="#f97316" />
                    {/* Legs */}
                    <path d="M18 32 L10 40 M22 36 L15 44 M50 32 L58 40 M46 36 L53 44" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" />
                    {/* Round body */}
                    <ellipse cx="34" cy="30" rx="18" ry="12" fill="#fb923c" />
                    {/* Cute eyes on stalks */}
                    <line x1="27" y1="20" x2="25" y2="14" stroke="#ea580c" strokeWidth="2" />
                    <line x1="41" y1="20" x2="43" y2="14" stroke="#ea580c" strokeWidth="2" />
                    <circle cx="25" cy="13" r="3" fill="#ffffff" />
                    <circle cx="43" cy="13" r="3" fill="#ffffff" />
                    <circle cx="25" cy="13" r="1.5" fill="#18181b" />
                    <circle cx="43" cy="13" r="1.5" fill="#18181b" />
                    <path d="M30 32 Q34 35.5 38 32" stroke="#7c2d12" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
            </div>

            {/* Bottom-left aquatic flora: swaying kelp, moss, coral & pebbles */}
            <svg
                viewBox="0 0 360 220"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute bottom-0 left-0 w-[320px] sm:w-[380px] h-auto opacity-[0.16] dark:opacity-[0.20]"
            >
                {/* Rising ambient bubbles from sea plants */}
                <circle cx="96" cy="92" r="4" stroke="#38bdf8" strokeWidth="1.5" className="animate-goldie-bubble-1" />
                <circle cx="110" cy="70" r="2.8" stroke="#38bdf8" strokeWidth="1.3" className="animate-goldie-bubble-2" />

                {/* Tall swaying kelp stalks */}
                <g className="animate-kelp-1">
                    <path
                        d="M52 220 C44 172, 68 135, 50 86 C40 60, 52 38, 60 22 C66 44, 58 68, 68 94 C84 138, 64 176, 68 220 Z"
                        fill="#10b981"
                    />
                    <path
                        d="M54 148 C34 138, 22 124, 20 112 C34 118, 46 128, 56 140 Z"
                        fill="#34d399"
                    />
                    <path
                        d="M64 112 C84 98, 96 86, 98 74 C84 82, 72 92, 62 104 Z"
                        fill="#34d399"
                    />
                </g>

                <g className="animate-kelp-2">
                    <path
                        d="M108 220 C118 178, 96 146, 114 102 C122 82, 114 60, 108 46 C100 66, 104 88, 98 110 C84 152, 102 182, 94 220 Z"
                        fill="#059669"
                    />
                    <path
                        d="M106 164 C126 154, 138 140, 142 128 C126 136, 114 146, 104 156 Z"
                        fill="#10b981"
                    />
                </g>

                {/* Branching warm coral */}
                <path
                    d="M168 220 C166 192, 162 174, 150 156 C144 146, 152 138, 160 148 C166 156, 170 166, 174 176 C176 158, 182 140, 192 128 C198 120, 208 128, 200 138 C192 148, 188 162, 186 176 C196 166, 208 158, 218 156 C226 154, 228 166, 218 170 C206 174, 194 184, 188 198 L186 220 Z"
                    fill="#fb7185"
                />

                {/* Soft moss & smooth river pebbles */}
                <ellipse cx="42" cy="216" rx="48" ry="18" fill="#047857" />
                <ellipse cx="145" cy="218" rx="58" ry="15" fill="#52525b" />
                <ellipse cx="228" cy="220" rx="42" ry="12" fill="#71717a" />
                <ellipse cx="95" cy="218" rx="34" ry="11" fill="#065f46" />
            </svg>

            {/* Bottom-right aquatic flora: coral fan, sea grass & moss */}
            <svg
                viewBox="0 0 380 230"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute bottom-0 right-0 w-[340px] sm:w-[420px] h-auto opacity-[0.16] dark:opacity-[0.20]"
            >
                {/* Rising ambient bubbles */}
                <circle cx="272" cy="86" r="3.6" stroke="#38bdf8" strokeWidth="1.4" className="animate-goldie-bubble-2" />
                <circle cx="256" cy="112" r="2.5" stroke="#38bdf8" strokeWidth="1.2" className="animate-goldie-bubble-1" />

                {/* Tall right kelp cluster */}
                <g className="animate-kelp-3">
                    <path
                        d="M312 230 C324 182, 298 140, 316 86 C324 58, 314 34, 304 16 C296 42, 304 68, 296 98 C280 148, 302 188, 296 230 Z"
                        fill="#0d9488"
                    />
                    <path
                        d="M306 144 C328 130, 342 114, 346 100 C330 108, 316 120, 304 134 Z"
                        fill="#2dd4bf"
                    />
                    <path
                        d="M298 106 C276 92, 264 78, 260 64 C276 74, 290 86, 300 98 Z"
                        fill="#2dd4bf"
                    />
                </g>

                <g className="animate-kelp-1">
                    <path
                        d="M254 230 C246 194, 264 164, 250 124 C244 106, 252 86, 260 72 C264 92, 258 112, 266 132 C278 168, 264 198, 268 230 Z"
                        fill="#10b981"
                    />
                </g>

                {/* Amber-coral branch */}
                <path
                    d="M198 230 C200 202, 196 184, 182 164 C176 154, 186 146, 194 156 C200 164, 204 176, 208 186 C210 166, 218 146, 230 134 C238 126, 248 134, 240 146 C230 158, 224 174, 222 190 C234 180, 246 174, 256 174 C264 174, 264 186, 254 190 C240 194, 228 204, 222 216 L220 230 Z"
                    fill="#fb923c"
                />

                {/* Pebbles & mossy base */}
                <ellipse cx="330" cy="226" rx="56" ry="18" fill="#0f766e" />
                <ellipse cx="235" cy="228" rx="64" ry="15" fill="#52525b" />
                <ellipse cx="148" cy="228" rx="40" ry="12" fill="#71717a" />
            </svg>
        </div>
    );
}
