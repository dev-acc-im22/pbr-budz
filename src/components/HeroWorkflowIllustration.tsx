import React from "react";

const HeroWorkflowIllustration: React.FC = () => {
  return (
    <div className="relative w-full max-w-[575px] mx-auto lg:mx-0 lg:ml-auto select-none" aria-hidden="true">
      {/* Subtle Ambient Aura Behind Illustration */}
      <div className="absolute inset-4 rounded-3xl bg-gradient-to-tr from-[#5A54F9]/12 via-[#65499C]/8 to-sky-400/10 dark:from-[#5A54F9]/20 dark:via-[#65499C]/12 dark:to-sky-500/10 blur-2xl pointer-events-none" />

      <svg
        viewBox="0 0 600 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative w-full h-auto drop-shadow-[0_18px_42px_rgba(15,23,42,0.08)] dark:drop-shadow-[0_22px_48px_rgba(0,0,0,0.45)]"
      >
        <defs>
          {/* Canvas & Surface Gradients */}
          <linearGradient id="hero-board-bg" x1="0" y1="0" x2="600" y2="500" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#F8FAFC" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="hero-board-bg-dark" x1="0" y1="0" x2="600" y2="500" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#111827" stopOpacity="0.95" />
          </linearGradient>

          {/* Brand Accent Gradient */}
          <linearGradient id="hero-flow-grad" x1="160" y1="250" x2="355" y2="250" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#65499C" />
            <stop offset="50%" stopColor="#5A54F9" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>

          <linearGradient id="hero-hub-grad" x1="210" y1="190" x2="290" y2="270" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4E3582" />
            <stop offset="55%" stopColor="#5A54F9" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>

          {/* Instagram Brand Gradient */}
          <radialGradient id="hero-ig-grad" cx="30%" cy="107%" r="150%">
            <stop offset="0%" stopColor="#FDF497" />
            <stop offset="45%" stopColor="#FD5949" />
            <stop offset="70%" stopColor="#D6249F" />
            <stop offset="100%" stopColor="#285AEB" />
          </radialGradient>

          <filter id="hero-card-shadow" x="-10%" y="-10%" width="120%" height="125%">
            <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#0F172A" floodOpacity="0.06" />
          </filter>
        </defs>

        {/* Outer Illustration Frame */}
        <rect
          x="12"
          y="12"
          width="576"
          height="476"
          rx="24"
          className="fill-white/95 dark:fill-slate-900/90 stroke-slate-200/90 dark:stroke-slate-800"
          strokeWidth="1.5"
        />

        {/* Subtle Inner Dot Matrix */}
        <pattern id="hero-dots" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" className="fill-slate-300/45 dark:fill-slate-700/40" />
        </pattern>
        <rect x="24" y="24" width="552" height="452" rx="18" fill="url(#hero-dots)" />

        {/* Top Header Strip Inside Frame */}
        <g>
          <text
            x="40"
            y="52"
            fontFamily="Montserrat, sans-serif"
            fontSize="11"
            fontWeight="700"
            letterSpacing="0.06em"
            className="fill-slate-400 dark:fill-slate-500"
          >
            1 TOPIC TO 7 DAYS OF POSTS
          </text>
          <rect
            x="442"
            y="36"
            width="118"
            height="24"
            rx="12"
            className="fill-emerald-50 dark:fill-emerald-950/60 stroke-emerald-200 dark:stroke-emerald-800/70"
            strokeWidth="1"
          />
          <path
            d="M454 48l3 3 6-6"
            className="stroke-emerald-600 dark:stroke-emerald-400"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="468"
            y="51.5"
            fontFamily="Montserrat, sans-serif"
            fontSize="10.5"
            fontWeight="600"
            className="fill-emerald-700 dark:fill-emerald-300"
          >
            30 min batch
          </text>
        </g>

        {/* ==================== */}
        {/* STAGE 1: 1 RAW IDEA  */}
        {/* ==================== */}
        <g filter="url(#hero-card-shadow)">
          <rect
            x="36"
            y="148"
            width="148"
            height="168"
            rx="16"
            className="fill-white dark:fill-slate-800/95 stroke-slate-200 dark:stroke-slate-700"
            strokeWidth="1.5"
          />
          {/* Card Header */}
          <rect
            x="50"
            y="164"
            width="28"
            height="28"
            rx="8"
            className="fill-[#5A54F9]/12 dark:fill-[#5A54F9]/25"
          />
          {/* Mic / Idea Vector Glyph */}
          <rect x="61" y="170" width="6" height="10" rx="3" fill="#5A54F9" />
          <path
            d="M58 178c0 3.3 2.7 6 6 6s6-2.7 6-6M64 184v3"
            stroke="#5A54F9"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <text
            x="86"
            y="177"
            fontFamily="Montserrat, sans-serif"
            fontSize="11.5"
            fontWeight="700"
            className="fill-slate-900 dark:fill-white"
          >
            1 Idea
          </text>
          <text
            x="86"
            y="190"
            fontFamily="Montserrat, sans-serif"
            fontSize="9.5"
            fontWeight="500"
            className="fill-slate-500 dark:fill-slate-400"
          >
            Voice or URL
          </text>

          {/* Voice Waveform Bars */}
          <g className="fill-[#5A54F9]/75 dark:fill-[#818CF8]">
            <rect x="50" y="213" width="4" height="12" rx="2" />
            <rect x="58" y="207" width="4" height="24" rx="2" />
            <rect x="66" y="211" width="4" height="16" rx="2" />
            <rect x="74" y="204" width="4" height="30" rx="2" />
            <rect x="82" y="209" width="4" height="20" rx="2" />
            <rect x="90" y="213" width="4" height="12" rx="2" />
            <rect x="98" y="206" width="4" height="26" rx="2" />
            <rect x="106" y="210" width="4" height="18" rx="2" />
            <rect x="114" y="214" width="4" height="10" rx="2" />
            <rect x="122" y="208" width="4" height="22" rx="2" />
            <rect x="130" y="212" width="4" height="14" rx="2" />
            <rect x="138" y="209" width="4" height="20" rx="2" />
            <rect x="146" y="214" width="4" height="10" rx="2" />
            <rect x="154" y="211" width="4" height="16" rx="2" />
            <rect x="162" y="215" width="4" height="8" rx="2" />
          </g>

          {/* Text Draft Lines */}
          <rect x="50" y="248" width="118" height="7" rx="3.5" className="fill-slate-200 dark:fill-slate-700" />
          <rect x="50" y="262" width="96" height="7" rx="3.5" className="fill-slate-200/80 dark:fill-slate-700/80" />
          <rect x="50" y="276" width="76" height="7" rx="3.5" className="fill-slate-200/60 dark:fill-slate-700/60" />

          {/* Bottom Label */}
          <text
            x="50"
            y="302"
            fontFamily="Montserrat, sans-serif"
            fontSize="9.5"
            fontWeight="600"
            className="fill-[#4E3582] dark:fill-[#A594F9]"
          >
            Your authentic voice
          </text>
        </g>

        {/* ========================================= */}
        {/* FLOW CONNECTOR PATHS (IDEA -> HUB -> 5)   */}
        {/* ========================================= */}
        <path
          d="M184 232 C 205 232, 205 232, 226 232"
          stroke="url(#hero-flow-grad)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="184" cy="232" r="3.5" fill="#5A54F9" />

        {/* Fan-out curved paths from Hub (290, 232) to the 5 platform cards */}
        <g strokeWidth="2" strokeLinecap="round" fill="none" className="stroke-slate-300 dark:stroke-slate-700">
          <path d="M290 232 C 324 232, 326 104, 356 104" />
          <path d="M290 232 C 324 232, 326 168, 356 168" />
          <path d="M290 232 C 324 232, 326 232, 356 232" stroke="#5A54F9" strokeOpacity="0.65" />
          <path d="M290 232 C 324 232, 326 296, 356 296" />
          <path d="M290 232 C 324 232, 326 360, 356 360" />
        </g>

        {/* Highlight dashed flow overlay */}
        <g strokeWidth="2" strokeLinecap="round" strokeDasharray="4 6" fill="none" stroke="#5A54F9" strokeOpacity="0.45">
          <path d="M290 232 C 324 232, 326 104, 356 104" />
          <path d="M290 232 C 324 232, 326 168, 356 168" />
          <path d="M290 232 C 324 232, 326 296, 356 296" />
          <path d="M290 232 C 324 232, 326 360, 356 360" />
        </g>

        {/* ============================= */}
        {/* STAGE 2: CENTRAL AI ENGINE    */}
        {/* ============================= */}
        <g>
          {/* Outer Halo */}
          <circle
            cx="258"
            cy="232"
            r="42"
            className="fill-[#5A54F9]/10 dark:fill-[#5A54F9]/20 stroke-[#5A54F9]/25 dark:stroke-[#5A54F9]/40"
            strokeWidth="1.2"
          />
          {/* Core Hub */}
          <circle cx="258" cy="232" r="32" fill="url(#hero-hub-grad)" filter="url(#hero-card-shadow)" />
          {/* BrandPilot Spark / Plane Vector Mark */}
          <path
            d="M258 214l3.8 11.2L273 229l-11.2 3.8L258 244l-3.8-11.2L243 229l11.2-3.8L258 214z"
            fill="#FFFFFF"
          />
          <circle cx="270" cy="218" r="2.2" fill="#FFFFFF" fillOpacity="0.85" />
          <text
            x="258"
            y="289"
            textAnchor="middle"
            fontFamily="Montserrat, sans-serif"
            fontSize="10.5"
            fontWeight="700"
            className="fill-slate-800 dark:fill-slate-200"
          >
            BrandPilot
          </text>
          <text
            x="258"
            y="302"
            textAnchor="middle"
            fontFamily="Montserrat, sans-serif"
            fontSize="9"
            fontWeight="500"
            className="fill-slate-500 dark:fill-slate-400"
          >
            Tailors format
          </text>
        </g>

        {/* ========================================= */}
        {/* STAGE 3: 5 PLATFORM CONTENT CARDS         */}
        {/* ========================================= */}

        {/* 1. YouTube Card */}
        <g filter="url(#hero-card-shadow)">
          <rect
            x="356"
            y="78"
            width="208"
            height="52"
            rx="12"
            className="fill-white dark:fill-slate-800/95 stroke-slate-200 dark:stroke-slate-700"
            strokeWidth="1.2"
          />
          <circle cx="382" cy="104" r="14" className="fill-red-50 dark:fill-red-950/60" />
          <g transform="translate(373 95) scale(0.75)">
            <path
              fill="#FF0000"
              d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
            />
          </g>
          <text
            x="402"
            y="100"
            fontFamily="Montserrat, sans-serif"
            fontSize="10.2"
            fontWeight="700"
            className="fill-slate-900 dark:fill-white"
          >
            YouTube Script &amp; Hooks
          </text>
          <text
            x="402"
            y="115"
            fontFamily="Montserrat, sans-serif"
            fontSize="9.2"
            fontWeight="500"
            className="fill-slate-500 dark:fill-slate-400"
          >
            Mon · 4:00 PM · Ready
          </text>
          <circle cx="546" cy="104" r="8" className="fill-emerald-500/15" />
          <path d="M542.5 104l2.3 2.3 4.7-4.7" stroke="#10B981" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* 2. X (Twitter) Card */}
        <g filter="url(#hero-card-shadow)">
          <rect
            x="356"
            y="142"
            width="208"
            height="52"
            rx="12"
            className="fill-white dark:fill-slate-800/95 stroke-slate-200 dark:stroke-slate-700"
            strokeWidth="1.2"
          />
          <circle cx="382" cy="168" r="14" fill="#0F172A" />
          <g transform="translate(375 161) scale(0.58)">
            <path
              fill="#FFFFFF"
              d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"
            />
          </g>
          <text
            x="404"
            y="164"
            fontFamily="Montserrat, sans-serif"
            fontSize="11"
            fontWeight="700"
            className="fill-slate-900 dark:fill-white"
          >
            X 6-Part Viral Thread
          </text>
          <text
            x="404"
            y="179"
            fontFamily="Montserrat, sans-serif"
            fontSize="9.5"
            fontWeight="500"
            className="fill-slate-500 dark:fill-slate-400"
          >
            Tue · 11:30 AM · Queued
          </text>
          <circle cx="544" cy="168" r="8" className="fill-emerald-500/15" />
          <path d="M540.5 168l2.3 2.3 4.7-4.7" stroke="#10B981" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* 3. LinkedIn Card (Featured Center Card) */}
        <g filter="url(#hero-card-shadow)">
          <rect
            x="356"
            y="206"
            width="208"
            height="52"
            rx="12"
            className="fill-white dark:fill-slate-800 stroke-[#5A54F9]/45 dark:stroke-[#5A54F9]/60"
            strokeWidth="1.5"
          />
          <circle cx="382" cy="232" r="14" fill="#0A66C2" />
          <g transform="translate(373.5 223.5) scale(0.7)">
            <path
              fill="#FFFFFF"
              d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452z"
            />
          </g>
          <text
            x="402"
            y="228"
            fontFamily="Montserrat, sans-serif"
            fontSize="10.2"
            fontWeight="700"
            className="fill-slate-900 dark:fill-white"
          >
            LinkedIn Authority Post
          </text>
          <text
            x="402"
            y="243"
            fontFamily="Montserrat, sans-serif"
            fontSize="9.2"
            fontWeight="500"
            className="fill-slate-500 dark:fill-slate-400"
          >
            Wed · 8:15 AM · Peak slot
          </text>
          <circle cx="546" cy="232" r="8" className="fill-emerald-500/15" />
          <path d="M542.5 232l2.3 2.3 4.7-4.7" stroke="#10B981" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* 4. Instagram Card */}
        <g filter="url(#hero-card-shadow)">
          <rect
            x="356"
            y="270"
            width="208"
            height="52"
            rx="12"
            className="fill-white dark:fill-slate-800/95 stroke-slate-200 dark:stroke-slate-700"
            strokeWidth="1.2"
          />
          <circle cx="382" cy="296" r="14" fill="url(#hero-ig-grad)" />
          <g transform="translate(374.5 288.5) scale(0.62)">
            <path
              fill="#FFFFFF"
              d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"
            />
          </g>
          <text
            x="404"
            y="292"
            fontFamily="Montserrat, sans-serif"
            fontSize="11"
            fontWeight="700"
            className="fill-slate-900 dark:fill-white"
          >
            Instagram Carousel
          </text>
          <text
            x="404"
            y="307"
            fontFamily="Montserrat, sans-serif"
            fontSize="9.5"
            fontWeight="500"
            className="fill-slate-500 dark:fill-slate-400"
          >
            Thu · 6:00 PM · 7 slides
          </text>
          <circle cx="544" cy="296" r="8" className="fill-emerald-500/15" />
          <path d="M540.5 296l2.3 2.3 4.7-4.7" stroke="#10B981" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* 5. Pinterest Card */}
        <g filter="url(#hero-card-shadow)">
          <rect
            x="356"
            y="334"
            width="208"
            height="52"
            rx="12"
            className="fill-white dark:fill-slate-800/95 stroke-slate-200 dark:stroke-slate-700"
            strokeWidth="1.2"
          />
          <circle cx="382" cy="360" r="13.5" fill="#FFFFFF" />
          <g transform="translate(368 346) scale(1.167)">
            <path
              fill="#E60023"
              d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z"
            />
          </g>
          <text
            x="404"
            y="356"
            fontFamily="Montserrat, sans-serif"
            fontSize="11"
            fontWeight="700"
            className="fill-slate-900 dark:fill-white"
          >
            Pinterest SEO Pin
          </text>
          <text
            x="404"
            y="371"
            fontFamily="Montserrat, sans-serif"
            fontSize="9.5"
            fontWeight="500"
            className="fill-slate-500 dark:fill-slate-400"
          >
            Fri · 9:00 AM · Indexed
          </text>
          <circle cx="544" cy="360" r="8" className="fill-emerald-500/15" />
          <path d="M540.5 360l2.3 2.3 4.7-4.7" stroke="#10B981" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* ========================================= */}
        {/* BOTTOM BAR: 7-DAY SCHEDULE STRIP          */}
        {/* ========================================= */}
        <g>
          <rect
            x="36"
            y="412"
            width="528"
            height="48"
            rx="14"
            className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200/90 dark:stroke-slate-700/80"
            strokeWidth="1.2"
          />
          <text
            x="54"
            y="440"
            fontFamily="Montserrat, sans-serif"
            fontSize="10.5"
            fontWeight="700"
            className="fill-slate-700 dark:fill-slate-200"
          >
            Full Week Scheduled
          </text>

          {[
            { day: "Mon", x: 204, color: "#FF0000" },
            { day: "Tue", x: 254, color: "#0F172A" },
            { day: "Wed", x: 304, color: "#0A66C2" },
            { day: "Thu", x: 354, color: "#D6249F" },
            { day: "Fri", x: 404, color: "#E60023" },
            { day: "Sat", x: 454, color: "#5A54F9" },
            { day: "Sun", x: 504, color: "#10B981" },
          ].map((item) => (
            <g key={item.day}>
              <rect
                x={item.x}
                y="421"
                width="42"
                height="30"
                rx="8"
                className="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700"
                strokeWidth="1"
              />
              <rect x={item.x + 11} y="426" width="20" height="2.5" rx="1.25" fill={item.color} />
              <text
                x={item.x + 21}
                y="443"
                textAnchor="middle"
                fontFamily="Montserrat, sans-serif"
                fontSize="9.5"
                fontWeight="600"
                className="fill-slate-700 dark:fill-slate-300"
              >
                {item.day}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
};

export default HeroWorkflowIllustration;
