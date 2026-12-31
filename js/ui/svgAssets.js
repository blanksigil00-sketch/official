const SVG_LIBRARY = {
  blank_sigil: `
    <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="bs_glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/>
          <stop offset="65%" stop-color="#1e3a8a" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="bs_gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="50%" stop-color="#eab308"/>
          <stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="36" fill="url(#bs_glow)"/>
      <circle cx="40" cy="40" r="33" fill="none" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.75"/>
      <polygon points="40,6 70,23 70,57 40,74 10,57 10,23" fill="#0f172a" fill-opacity="0.65" stroke="url(#bs_gold)" stroke-width="2.4"/>
      <polygon points="40,15 61,27 61,53 40,65 19,53 19,27" fill="#1e293b" fill-opacity="0.55" stroke="#60a5fa" stroke-width="1.6"/>
      <polygon points="40,22 55,40 40,58 25,40" fill="#1e3a8a" fill-opacity="0.5" stroke="#fbbf24" stroke-width="1.4"/>
      <path d="M16 64 L36 42 L32 38 L64 16 L44 38 L48 42 Z" fill="#f8fafc" stroke="#38bdf8" stroke-width="1"/>
      <circle cx="40" cy="40" r="4" fill="#ffffff" stroke="#38bdf8" stroke-width="1.5"/>
    </svg>`,

  forge_anvil: `
    <svg viewBox="0 0 112 68" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="fg_fire" cx="35%" cy="75%" r="60%">
          <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>
          <stop offset="45%" stop-color="#f97316" stop-opacity="0.7"/>
          <stop offset="100%" stop-color="#7c2d12" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="fg_iron" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#64748b"/>
          <stop offset="45%" stop-color="#334155"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
        <linearGradient id="fg_molten" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="55%" stop-color="#fb923c"/>
          <stop offset="100%" stop-color="#dc2626"/>
        </linearGradient>
      </defs>
      <rect width="112" height="68" fill="#1c0d0a" rx="6"/>
      <circle cx="38" cy="46" r="42" fill="url(#fg_fire)"/>
      <path d="M14 54 Q18 28 32 34 Q28 16 44 10 Q42 26 56 20 Q62 34 52 52 Z" fill="#ea580c" opacity="0.85"/>
      <path d="M22 52 Q26 32 36 36 Q34 22 44 18 Q44 30 50 32 Q50 44 44 52 Z" fill="#facc15" opacity="0.9"/>
      <path d="M18 36 H76 L98 28 L82 43 H66 L72 56 H80 V62 H24 V56 H34 L39 43 H24 Z" fill="url(#fg_iron)" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="22" y1="38" x2="76" y2="38" stroke="#cbd5e1" stroke-width="1.4" opacity="0.7"/>
      <polygon points="34,33 74,31 80,35 34,36" fill="url(#fg_molten)" stroke="#fef9c3" stroke-width="0.9"/>
      <path d="M62 8 L86 15 L82 26 L58 19 Z" fill="#475569" stroke="#e2e8f0" stroke-width="1.3"/>
      <line x1="70" y1="22" x2="54" y2="42" stroke="#b45309" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="54" cy="24" r="2.2" fill="#fef08a"/>
      <circle cx="44" cy="18" r="1.7" fill="#fb923c"/>
      <circle cx="88" cy="22" r="1.8" fill="#fef08a"/>
      <circle cx="94" cy="34" r="1.5" fill="#f97316"/>
      <line x1="56" y1="29" x2="48" y2="21" stroke="#fde047" stroke-width="1.4"/>
      <line x1="64" y1="28" x2="74" y2="20" stroke="#fb923c" stroke-width="1.3"/>
    </svg>`,

  forge: `
    <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
      <rect width="48" height="48" rx="6" fill="#23120c"/>
      <path d="M12 32 Q18 12 26 10 Q25 19 34 18 Q34 29 28 34 Z" fill="#f97316"/>
      <path d="M17 31 Q20 19 25 16 Q26 22 30 23 Q28 29 24 32 Z" fill="#fde047"/>
      <path d="M8 28 H34 L42 24 L35 32 H28 L31 40 H15 L18 32 H11 Z" fill="#475569" stroke="#cbd5e1" stroke-width="1.3"/>
    </svg>`,

  paperdoll: `
    <svg viewBox="0 0 150 240" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="pd_aura" cx="50%" cy="44%" r="48%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.38"/>
          <stop offset="55%" stop-color="#1d4ed8" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="pd_steel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#334155"/>
          <stop offset="50%" stop-color="#1e293b"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
      </defs>
      <ellipse cx="75" cy="112" rx="66" ry="96" fill="url(#pd_aura)"/>
      <circle cx="75" cy="96" r="54" fill="none" stroke="#38bdf8" stroke-width="1" stroke-dasharray="4 4" opacity="0.45"/>
      <polygon points="75,46 118,96 75,146 32,96" fill="none" stroke="#60a5fa" stroke-width="0.9" opacity="0.3"/>
      <polyline points="4,36 46,36 58,36" fill="none" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 2" opacity="0.8"/>
      <polyline points="4,104 30,104 38,112" fill="none" stroke="#f97316" stroke-width="1.4" stroke-dasharray="3 2" opacity="0.8"/>
      <polyline points="4,166 42,166 56,144" fill="none" stroke="#fbbf24" stroke-width="1.4" stroke-dasharray="3 2" opacity="0.8"/>
      <polyline points="146,94 108,94 98,94" fill="none" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 2" opacity="0.8"/>
      <polyline points="146,186 106,186 94,186" fill="none" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 2" opacity="0.8"/>
      <polygon points="75,16 90,26 88,48 75,56 62,48 60,26" fill="url(#pd_steel)" stroke="#7dd3fc" stroke-width="1.6"/>
      <line x1="67" y1="35" x2="83" y2="35" stroke="#38bdf8" stroke-width="2"/>
      <rect x="69" y="55" width="12" height="10" fill="#1e293b" stroke="#60a5fa" stroke-width="1.2"/>
      <polygon points="44,65 106,65 96,136 54,136" fill="url(#pd_steel)" stroke="#7dd3fc" stroke-width="1.6"/>
      <polygon points="75,78 86,89 75,100 64,89" fill="#0ea5e9" fill-opacity="0.35" stroke="#e0f2fe" stroke-width="1.5"/>
      <line x1="66" y1="97" x2="84" y2="81" stroke="#ffffff" stroke-width="2.2"/>
      <polygon points="44,68 52,72 34,112 36,148 24,146 22,106" fill="url(#pd_steel)" stroke="#60a5fa" stroke-width="1.4"/>
      <polygon points="106,68 98,72 116,112 114,148 126,146 128,106" fill="url(#pd_steel)" stroke="#60a5fa" stroke-width="1.4"/>
      <polygon points="56,136 72,136 66,188 64,226 46,226 50,186" fill="url(#pd_steel)" stroke="#60a5fa" stroke-width="1.5"/>
      <polygon points="78,136 94,136 100,186 104,226 86,226 84,188" fill="url(#pd_steel)" stroke="#60a5fa" stroke-width="1.5"/>
    </svg>`,

  enemy_hound: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="eh_body" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#64748b"/>
          <stop offset="55%" stop-color="#475569"/>
          <stop offset="100%" stop-color="#1e293b"/>
        </linearGradient>
        <linearGradient id="eh_rust" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#9a3412"/>
          <stop offset="100%" stop-color="#c2410c"/>
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="80" rx="42" ry="6" fill="#000000" opacity="0.45"/>
      <polyline points="22,48 8,32 16,28 28,42" fill="#475569" stroke="#94a3b8" stroke-width="1.5"/>
      <polygon points="28,54 38,54 32,78 22,78" fill="#334155" stroke="#94a3b8" stroke-width="1.4"/>
      <polygon points="74,54 84,54 90,78 80,78" fill="#334155" stroke="#94a3b8" stroke-width="1.4"/>
      <polygon points="20,46 44,32 78,34 90,46 82,58 30,58" fill="url(#eh_body)" stroke="#cbd5e1" stroke-width="1.8"/>
      <polygon points="36,34 68,35 62,48 32,48" fill="url(#eh_rust)" stroke="#fdba74" stroke-width="1.2"/>
      <polygon points="38,56 48,56 46,80 36,80" fill="#475569" stroke="#cbd5e1" stroke-width="1.5"/>
      <polygon points="66,56 76,56 80,80 70,80" fill="#475569" stroke="#cbd5e1" stroke-width="1.5"/>
      <polygon points="76,34 94,18 106,24 112,34 96,42 82,42" fill="#475569" stroke="#e2e8f0" stroke-width="1.8"/>
      <polygon points="88,22 96,10 100,22" fill="#64748b" stroke="#cbd5e1" stroke-width="1.3"/>
      <polygon points="98,40 102,49 105,39" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.9"/>
      <polygon points="105,37 109,46 111,36" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.9"/>
      <polygon points="94,27 101,25 99,30" fill="#ef4444"/>
      <circle cx="98" cy="27" r="2.2" fill="#fca5a5"/>
    </svg>`,

  enemy_beetle: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="eb_shell" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#3f6212"/>
          <stop offset="50%" stop-color="#1e3a2f"/>
          <stop offset="100%" stop-color="#14532d"/>
        </linearGradient>
        <linearGradient id="eb_bronze" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#b45309"/>
          <stop offset="50%" stop-color="#d97706"/>
          <stop offset="100%" stop-color="#78350f"/>
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="80" rx="46" ry="6" fill="#000000" opacity="0.45"/>
      <polyline points="28,62 16,78 24,78" fill="none" stroke="#94a3b8" stroke-width="3"/>
      <polyline points="48,64 42,80 50,80" fill="none" stroke="#94a3b8" stroke-width="3"/>
      <polyline points="72,64 78,80 86,80" fill="none" stroke="#94a3b8" stroke-width="3"/>
      <polyline points="90,62 102,76 94,78" fill="none" stroke="#94a3b8" stroke-width="3"/>
      <path d="M16,58 C18,22 46,16 74,20 C94,24 104,40 102,60 L20,62 Z" fill="url(#eb_shell)" stroke="#86efac" stroke-width="1.8"/>
      <path d="M36,21 L32,60 M58,19 L55,60 M78,23 L76,60" stroke="url(#eb_bronze)" stroke-width="4.5"/>
      <polyline points="42,36 52,42 46,50" fill="none" stroke="#fb923c" stroke-width="2.5"/>
      <polyline points="64,34 72,44 66,52" fill="none" stroke="#facc15" stroke-width="2.2"/>
      <circle cx="52" cy="42" r="3" fill="#fef08a"/>
      <polygon points="96,44 116,28 110,48 98,54" fill="url(#eb_bronze)" stroke="#fde68a" stroke-width="1.5"/>
      <circle cx="94" cy="42" r="3.2" fill="#f97316"/>
    </svg>`,

  enemy_drone: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="ed_frame" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f1f5f9"/>
          <stop offset="50%" stop-color="#94a3b8"/>
          <stop offset="100%" stop-color="#1e293b"/>
        </linearGradient>
        <radialGradient id="ed_lens" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fecaca"/>
          <stop offset="45%" stop-color="#ef4444"/>
          <stop offset="100%" stop-color="#7f1d1d"/>
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="82" rx="28" ry="4" fill="#38bdf8" opacity="0.25"/>
      <polygon points="44,64 48,78 52,64" fill="#38bdf8" opacity="0.75"/>
      <polygon points="68,64 72,78 76,64" fill="#38bdf8" opacity="0.75"/>
      <polygon points="10,40 34,28 34,54 14,48" fill="#1e3a8a" stroke="#93c5fd" stroke-width="1.6"/>
      <polygon points="110,40 86,28 86,54 106,48" fill="#1e3a8a" stroke="#93c5fd" stroke-width="1.6"/>
      <polygon points="60,10 92,40 60,70 28,40" fill="url(#ed_frame)" stroke="#e2e8f0" stroke-width="2"/>
      <polygon points="60,20 80,40 60,60 40,40" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
      <circle cx="60" cy="40" r="12" fill="url(#ed_lens)" stroke="#fca5a5" stroke-width="1.5"/>
      <circle cx="56" cy="36" r="3" fill="#ffffff" opacity="0.85"/>
    </svg>`,

  enemy_turret: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="et_iron" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#64748b"/>
          <stop offset="100%" stop-color="#1e293b"/>
        </linearGradient>
        <linearGradient id="et_brass" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#f59e0b"/>
          <stop offset="60%" stop-color="#b45309"/>
          <stop offset="100%" stop-color="#fde68a"/>
        </linearGradient>
        <radialGradient id="et_core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="55%" stop-color="#f97316"/>
          <stop offset="100%" stop-color="#991b1b"/>
        </radialGradient>
      </defs>
      <ellipse cx="56" cy="82" rx="46" ry="5" fill="#000000" opacity="0.5"/>
      <rect x="14" y="56" width="84" height="22" rx="8" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
      <circle cx="28" cy="67" r="7" fill="#475569" stroke="#cbd5e1" stroke-width="1.5"/>
      <circle cx="56" cy="67" r="7" fill="#475569" stroke="#cbd5e1" stroke-width="1.5"/>
      <circle cx="84" cy="67" r="7" fill="#475569" stroke="#cbd5e1" stroke-width="1.5"/>
      <polygon points="22,56 30,24 80,24 88,56" fill="url(#et_iron)" stroke="#cbd5e1" stroke-width="2"/>
      <polygon points="74,28 116,20 116,30 74,36" fill="url(#et_brass)" stroke="#fef3c7" stroke-width="1.3"/>
      <polygon points="76,40 112,38 112,46 76,48" fill="url(#et_brass)" stroke="#fef3c7" stroke-width="1.2"/>
      <rect x="40" y="34" width="24" height="14" rx="3" fill="url(#et_core)" stroke="#fde047" stroke-width="1.4"/>
      <line x1="46" y1="34" x2="46" y2="48" stroke="#7c2d12" stroke-width="1.5"/>
      <line x1="58" y1="34" x2="58" y2="48" stroke="#7c2d12" stroke-width="1.5"/>
    </svg>`,

  boss_halphas: `
    <svg viewBox="0 0 132 98" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bh_cloak" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#991b1b"/>
          <stop offset="100%" stop-color="#450a0a"/>
        </linearGradient>
        <linearGradient id="bh_steel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#475569"/>
          <stop offset="50%" stop-color="#1e293b"/>
          <stop offset="100%" stop-color="#090d16"/>
        </linearGradient>
        <linearGradient id="bh_gold" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#fde047"/>
          <stop offset="50%" stop-color="#d97706"/>
          <stop offset="100%" stop-color="#fef08a"/>
        </linearGradient>
      </defs>
      <ellipse cx="66" cy="52" rx="56" ry="38" fill="#dc2626" opacity="0.16"/>
      <polygon points="34,34 98,34 114,90 88,82 66,92 44,82 18,90" fill="url(#bh_cloak)" stroke="#f87171" stroke-width="1.4"/>
      <polygon points="34,34 6,16 14,8 44,24" fill="#334155" stroke="url(#bh_gold)" stroke-width="1.8"/>
      <polygon points="98,34 126,16 118,8 88,24" fill="#334155" stroke="url(#bh_gold)" stroke-width="1.8"/>
      <circle cx="11" cy="13" r="3.5" fill="#fb923c"/>
      <circle cx="121" cy="13" r="3.5" fill="#fb923c"/>
      <polygon points="34,32 98,32 106,68 26,68" fill="url(#bh_steel)" stroke="url(#bh_gold)" stroke-width="2.2"/>
      <polygon points="66,38 82,50 66,62 50,50" fill="#7f1d1d" stroke="#fbbf24" stroke-width="1.8"/>
      <circle cx="66" cy="50" r="6" fill="#ef4444"/>
      <circle cx="66" cy="50" r="2.8" fill="#fef08a"/>
      <polygon points="66,6 82,18 78,34 54,34 50,18" fill="url(#bh_steel)" stroke="url(#bh_gold)" stroke-width="2"/>
      <polygon points="50,16 38,4 56,12" fill="url(#bh_gold)"/>
      <polygon points="82,16 94,4 76,12" fill="url(#bh_gold)"/>
      <polygon points="56,22 76,22 72,27 60,27" fill="#450a0a"/>
      <circle cx="66" cy="24.5" r="3.6" fill="#ef4444"/>
      <circle cx="66" cy="24.5" r="1.6" fill="#ffffff"/>
      <rect x="34" y="68" width="22" height="22" rx="2" fill="url(#bh_steel)" stroke="#cbd5e1" stroke-width="1.6"/>
      <rect x="76" y="68" width="22" height="22" rx="2" fill="url(#bh_steel)" stroke="#cbd5e1" stroke-width="1.6"/>
      <line x1="34" y1="78" x2="56" y2="78" stroke="#fbbf24" stroke-width="2"/>
      <line x1="76" y1="78" x2="98" y2="78" stroke="#fbbf24" stroke-width="2"/>
    </svg>`,

  enemy_sailor: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="60" cy="82" rx="34" ry="5" fill="#000" opacity="0.45"/>
      <polygon points="42,78 50,50 58,50 56,78" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/>
      <polygon points="64,78 66,50 74,50 80,78" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/>
      <polygon points="38,52 44,24 78,24 84,52" fill="#475569" stroke="#cbd5e1" stroke-width="1.8"/>
      <polygon points="44,24 78,24 74,38 48,38" fill="#9a3412" opacity="0.85"/>
      <circle cx="61" cy="42" r="5" fill="#f8fafc" opacity="0.8"/>
      <polygon points="38,28 20,44 26,50 42,40" fill="#475569" stroke="#94a3b8" stroke-width="1.5"/>
      <polygon points="82,28 100,16 106,22 86,40" fill="#475569" stroke="#94a3b8" stroke-width="1.5"/>
      <polygon points="98,18 114,4 116,10 104,24" fill="#e2e8f0" stroke="#94a3b8"/>
      <polygon points="50,24 52,8 72,8 74,24" fill="#64748b" stroke="#e2e8f0" stroke-width="1.6"/>
      <rect x="48" y="6" width="28" height="5" fill="#b45309"/>
      <circle cx="57" cy="17" r="2.4" fill="#38bdf8"/><circle cx="68" cy="17" r="2.4" fill="#38bdf8"/>
    </svg>`,
  enemy_fog_wanderer: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="60" cy="82" rx="36" ry="5" fill="#0ea5e9" opacity="0.25"/>
      <path d="M34 78 C30 44 42 18 60 14 C78 18 90 44 86 78 L74 68 L64 80 L54 68 L44 80 Z" fill="#164e63" fill-opacity="0.85" stroke="#67e8f9" stroke-width="1.8"/>
      <path d="M42 40 C50 30 70 30 78 40" fill="none" stroke="#a5f3fc" stroke-width="2" opacity="0.7"/>
      <circle cx="52" cy="34" r="3" fill="#ecfeff"/><circle cx="69" cy="34" r="3" fill="#ecfeff"/>
      <path d="M34 52 L14 62 M86 52 L106 62" stroke="#67e8f9" stroke-width="3" stroke-linecap="round"/>
      <path d="M14 62 L8 56 M14 62 L8 68 M106 62 L112 56 M106 62 L112 68" stroke="#ecfeff" stroke-width="2"/>
      <ellipse cx="60" cy="58" rx="20" ry="7" fill="#e0f2fe" opacity="0.35"/>
    </svg>`,
  enemy_cargo_crab: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="60" cy="82" rx="46" ry="5" fill="#000" opacity="0.45"/>
      <path d="M30 64 L16 78 M48 66 L42 80 M74 66 L80 80 M92 64 L104 78" stroke="#94a3b8" stroke-width="4"/>
      <polygon points="24,62 32,34 88,34 98,62" fill="#155e75" stroke="#67e8f9" stroke-width="2"/>
      <rect x="38" y="18" width="46" height="20" fill="#9a3412" stroke="#fdba74" stroke-width="1.6"/>
      <path d="M46 18 V38 M61 18 V38 M76 18 V38" stroke="#7c2d12" stroke-width="2"/>
      <circle cx="48" cy="50" r="3.4" fill="#facc15"/><circle cx="74" cy="50" r="3.4" fill="#facc15"/>
      <path d="M26 48 C8 44 6 28 20 24 C28 30 28 40 34 44" fill="#0e7490" stroke="#a5f3fc" stroke-width="1.8"/>
      <path d="M96 48 C114 44 116 28 102 24 C94 30 94 40 88 44" fill="#0e7490" stroke="#a5f3fc" stroke-width="1.8"/>
      <circle cx="42" cy="42" r="2" fill="#f8fafc"/><circle cx="84" cy="56" r="2" fill="#f8fafc"/>
    </svg>`,
  enemy_salt_dead: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="60" cy="82" rx="32" ry="5" fill="#000" opacity="0.45"/>
      <polygon points="46,80 50,52 58,52 58,80" fill="#e7e5e4" stroke="#a8a29e" stroke-width="1.5"/>
      <polygon points="64,80 64,52 72,52 78,80" fill="#d6d3d1" stroke="#a8a29e" stroke-width="1.5"/>
      <polygon points="42,54 46,26 76,26 82,54" fill="#f5f5f4" stroke="#a8a29e" stroke-width="1.8"/>
      <polygon points="52,26 60,44 68,26" fill="#a7f3d0" opacity="0.8"/>
      <path d="M44 32 L22 48 M80 32 L102 44" stroke="#e7e5e4" stroke-width="6" stroke-linecap="round"/>
      <polygon points="50,26 52,10 72,10 74,26" fill="#fafaf9" stroke="#a8a29e" stroke-width="1.6"/>
      <circle cx="57" cy="18" r="2.6" fill="#065f46"/><circle cx="68" cy="18" r="2.6" fill="#065f46"/>
      <path d="M54 42 L60 36 L66 42 L60 48 Z" fill="#ffffff" stroke="#d6d3d1"/>
    </svg>`,
  enemy_foghorn: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="56" cy="82" rx="38" ry="5" fill="#000" opacity="0.45"/>
      <polygon points="34,80 44,44 70,44 80,80" fill="#334155" stroke="#94a3b8" stroke-width="1.8"/>
      <rect x="28" y="76" width="58" height="7" fill="#1e293b" stroke="#64748b"/>
      <polygon points="44,44 46,22 68,22 70,44" fill="#475569" stroke="#cbd5e1" stroke-width="1.6"/>
      <polygon points="64,26 108,12 112,34 66,40" fill="#b45309" stroke="#fde68a" stroke-width="1.8"/>
      <ellipse cx="110" cy="23" rx="5" ry="12" fill="#451a03" stroke="#fbbf24" stroke-width="1.6"/>
      <circle cx="56" cy="33" r="5" fill="#38bdf8" stroke="#e0f2fe"/>
      <path d="M20 20 Q12 32 20 44 M30 14 Q18 32 30 50" fill="none" stroke="#7dd3fc" stroke-width="2.4" opacity="0.8"/>
    </svg>`,
  enemy_auto_gun: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="56" cy="82" rx="44" ry="5" fill="#000" opacity="0.5"/>
      <rect x="16" y="58" width="80" height="20" rx="8" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
      <circle cx="30" cy="68" r="6" fill="#475569" stroke="#cbd5e1"/><circle cx="56" cy="68" r="6" fill="#475569" stroke="#cbd5e1"/><circle cx="82" cy="68" r="6" fill="#475569" stroke="#cbd5e1"/>
      <polygon points="26,58 34,30 78,30 86,58" fill="#475569" stroke="#cbd5e1" stroke-width="2"/>
      <polygon points="72,34 116,28 116,36 72,40" fill="#b45309" stroke="#fde68a"/>
      <polygon points="72,44 112,44 112,51 72,52" fill="#92400e" stroke="#fde68a"/>
      <circle cx="52" cy="44" r="7" fill="#ef4444" stroke="#fecaca" stroke-width="1.6"/>
      <path d="M34 30 L28 16 M78 30 L86 18" stroke="#94a3b8" stroke-width="3"/>
    </svg>`,
  enemy_tentacle: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="60" cy="82" rx="42" ry="6" fill="#0ea5e9" opacity="0.3"/>
      <path d="M28 80 C20 54 34 44 30 26 M46 82 C42 58 54 50 50 34 M74 82 C78 58 66 50 72 34 M94 80 C102 54 88 44 92 26" fill="none" stroke="#0e7490" stroke-width="9" stroke-linecap="round"/>
      <path d="M28 80 C20 54 34 44 30 26 M94 80 C102 54 88 44 92 26" fill="none" stroke="#67e8f9" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="61" cy="62" rx="24" ry="16" fill="#155e75" stroke="#67e8f9" stroke-width="2"/>
      <circle cx="52" cy="58" r="3.4" fill="#facc15"/><circle cx="71" cy="58" r="3.4" fill="#facc15"/>
      <path d="M50 70 Q61 76 72 70" fill="none" stroke="#ecfeff" stroke-width="2.4"/>
    </svg>`,
  boss_forneus: `
    <svg viewBox="0 0 132 98" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="66" cy="54" rx="58" ry="40" fill="#0ea5e9" opacity="0.18"/>
      <path d="M30 92 C26 58 38 34 66 30 C94 34 106 58 102 92 L88 82 L74 94 L60 82 L46 94 Z" fill="#164e63" fill-opacity="0.92" stroke="#67e8f9" stroke-width="2"/>
      <polygon points="36,36 96,36 102,66 30,66" fill="#155e75" stroke="#a5f3fc" stroke-width="2"/>
      <polygon points="66,40 82,52 66,64 50,52" fill="#082f49" stroke="#fbbf24" stroke-width="1.8"/>
      <circle cx="66" cy="52" r="6" fill="#38bdf8"/><circle cx="66" cy="52" r="2.8" fill="#ecfeff"/>
      <polygon points="66,6 84,18 80,36 52,36 48,18" fill="#0e7490" stroke="#a5f3fc" stroke-width="2"/>
      <path d="M50 16 C38 6 28 10 24 20 M82 16 C94 6 104 10 108 20" fill="none" stroke="#fbbf24" stroke-width="3.4" stroke-linecap="round"/>
      <polygon points="56,24 76,24 72,29 60,29" fill="#082f49"/>
      <circle cx="66" cy="26.5" r="3.6" fill="#7dd3fc"/><circle cx="66" cy="26.5" r="1.6" fill="#ffffff"/>
      <polygon points="96,40 122,26 126,34 100,52" fill="#b45309" stroke="#fde68a" stroke-width="1.6"/>
      <ellipse cx="124" cy="30" rx="4" ry="8" fill="#451a03" stroke="#fbbf24"/>
      <ellipse cx="42" cy="76" rx="18" ry="6" fill="#e0f2fe" opacity="0.35"/>
      <ellipse cx="90" cy="84" rx="20" ry="6" fill="#e0f2fe" opacity="0.3"/>
    </svg>`,

  enemy_spore_beast: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="82" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M28 66 C22 40 40 26 62 28 C86 30 96 46 92 66 L80 58 L70 70 L58 58 L46 70 L36 58 Z" fill="#3f6212" stroke="#a3e635" stroke-width="2"/><circle cx="48" cy="44" r="4" fill="#fef08a"/><circle cx="72" cy="44" r="4" fill="#fef08a"/><path d="M44 60 Q60 68 76 60" fill="none" stroke="#ecfccb" stroke-width="2.4"/><circle cx="36" cy="30" r="5" fill="#84cc16" opacity="0.8"/><circle cx="84" cy="26" r="6" fill="#a855f7" opacity="0.7"/><circle cx="62" cy="20" r="4" fill="#bef264"/></svg>`,
  enemy_poison_flower: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="30" ry="5" fill="#000" opacity="0.45"/><path d="M60 84 C58 62 62 48 60 34" stroke="#65a30d" stroke-width="6" fill="none"/><path d="M60 66 C44 60 36 48 38 38 C50 42 58 52 60 66 M60 58 C76 52 84 42 82 32 C70 36 62 46 60 58" fill="#4d7c0f" stroke="#bef264"/><g fill="#c026d3" stroke="#f0abfc"><ellipse cx="60" cy="16" rx="10" ry="14"/><ellipse cx="40" cy="28" rx="14" ry="9"/><ellipse cx="80" cy="28" rx="14" ry="9"/><ellipse cx="46" cy="42" rx="12" ry="8"/><ellipse cx="74" cy="42" rx="12" ry="8"/></g><circle cx="60" cy="30" r="10" fill="#701a75" stroke="#facc15" stroke-width="2"/><circle cx="56" cy="28" r="2.4" fill="#fef08a"/><circle cx="64" cy="28" r="2.4" fill="#fef08a"/></svg>`,
  enemy_mycelium_brute: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="42" ry="5" fill="#000" opacity="0.5"/><polygon points="30,80 36,38 84,38 92,80" fill="#365314" stroke="#a3e635" stroke-width="2"/><path d="M36 46 L14 66 M86 46 L106 64" stroke="#4d7c0f" stroke-width="10" stroke-linecap="round"/><ellipse cx="60" cy="30" rx="34" ry="16" fill="#7c2d12" stroke="#fdba74" stroke-width="2"/><circle cx="44" cy="26" r="5" fill="#fef3c7"/><circle cx="72" cy="22" r="6" fill="#fef3c7"/><circle cx="52" cy="50" r="4" fill="#facc15"/><circle cx="70" cy="50" r="4" fill="#facc15"/><path d="M46 66 Q60 72 76 66" stroke="#ecfccb" stroke-width="3" fill="none"/></svg>`,
  enemy_parasite: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="82" rx="40" ry="5" fill="#000" opacity="0.45"/><path d="M32 66 L18 80 M50 68 L44 82 M72 68 L78 82 M90 66 L104 80" stroke="#78716c" stroke-width="4"/><polygon points="24,64 34,32 86,32 98,64" fill="#57534e" stroke="#d6d3d1" stroke-width="2"/><path d="M60 32 C50 16 70 8 76 22 C80 32 68 38 60 32" fill="#a3e635" stroke="#ecfccb" stroke-width="1.8"/><circle cx="46" cy="50" r="3.6" fill="#facc15"/><circle cx="76" cy="50" r="3.6" fill="#facc15"/><path d="M40 60 L52 54 L62 62 L74 54 L84 60" stroke="#a3e635" stroke-width="2.4" fill="none"/></svg>`,
  enemy_elder: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="30" ry="5" fill="#000" opacity="0.45"/><path d="M44 82 L50 40 L72 40 L78 82 Z" fill="#44403c" stroke="#a8a29e" stroke-width="1.8"/><path d="M50 48 L30 62 M72 48 L92 34" stroke="#78716c" stroke-width="6" stroke-linecap="round"/><path d="M92 34 L96 78" stroke="#92400e" stroke-width="4"/><circle cx="61" cy="30" r="13" fill="#d6d3d1" stroke="#a8a29e" stroke-width="1.6"/><path d="M48 26 C44 10 60 4 66 14 C72 4 84 14 76 26 C68 18 56 18 48 26" fill="#a3e635" opacity="0.9"/><circle cx="56" cy="31" r="2.6" fill="#365314"/><circle cx="67" cy="31" r="2.6" fill="#365314"/></svg>`,
  enemy_leech: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="82" rx="42" ry="6" fill="#365314" opacity="0.5"/><path d="M18 72 C30 44 52 34 74 40 C96 46 104 62 96 74 C84 84 34 84 18 72 Z" fill="#4a044e" stroke="#e879f9" stroke-width="2"/><path d="M34 52 Q44 66 34 78 M54 44 Q64 60 54 80 M76 46 Q86 60 76 78" stroke="#a21caf" stroke-width="3" fill="none"/><circle cx="30" cy="62" r="7" fill="#701a75" stroke="#f0abfc"/><path d="M24 58 L30 66 L36 58" stroke="#fef08a" stroke-width="2" fill="none"/><circle cx="84" cy="54" r="3" fill="#facc15"/></svg>`,
  enemy_ferryman: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="38" ry="5" fill="#000" opacity="0.5"/><path d="M14 78 L106 78 L92 62 L28 62 Z" fill="#451a03" stroke="#b45309" stroke-width="2"/><path d="M46 62 L52 30 L72 30 L78 62 Z" fill="#1c1917" stroke="#a8a29e" stroke-width="1.8"/><path d="M72 38 L102 66" stroke="#92400e" stroke-width="5" stroke-linecap="round"/><ellipse cx="62" cy="24" rx="20" ry="7" fill="#365314" stroke="#a3e635"/><circle cx="62" cy="28" r="9" fill="#d6d3d1"/><circle cx="58" cy="28" r="2.2" fill="#365314"/><circle cx="66" cy="28" r="2.2" fill="#365314"/><circle cx="96" cy="52" r="5" fill="#facc15" opacity="0.9"/></svg>`,
  enemy_wraith: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="34" ry="5" fill="#a3e635" opacity="0.25"/><path d="M36 80 C30 44 42 16 60 12 C78 16 90 44 84 80 L72 68 L62 82 L52 68 L42 82 Z" fill="#1a2e05" fill-opacity="0.9" stroke="#a3e635" stroke-width="1.8"/><circle cx="52" cy="34" r="3.4" fill="#bef264"/><circle cx="69" cy="34" r="3.4" fill="#bef264"/><path d="M48 52 Q60 44 72 52" stroke="#a3e635" stroke-width="2.4" fill="none"/><path d="M36 54 L14 64 M84 54 L106 64" stroke="#65a30d" stroke-width="3" stroke-linecap="round"/></svg>`,
  enemy_queen: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="40" ry="5" fill="#000" opacity="0.5"/><path d="M34 80 C30 52 44 34 60 34 C76 34 90 52 86 80 Z" fill="#3b0764" stroke="#d8b4fe" stroke-width="2"/><ellipse cx="60" cy="26" rx="30" ry="15" fill="#86198f" stroke="#f0abfc" stroke-width="2"/><circle cx="44" cy="22" r="4" fill="#fef3c7"/><circle cx="74" cy="20" r="5" fill="#fef3c7"/><circle cx="52" cy="50" r="3.6" fill="#facc15"/><circle cx="69" cy="50" r="3.6" fill="#facc15"/><path d="M36 58 L14 72 M84 58 L106 72 M42 70 L24 82 M78 70 L96 82" stroke="#a855f7" stroke-width="3.4" stroke-linecap="round"/></svg>`,
  enemy_root_warden: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="42" ry="5" fill="#000" opacity="0.5"/><path d="M48 84 L54 30 L68 30 L74 84 Z" fill="#451a03" stroke="#b45309" stroke-width="2"/><path d="M54 44 C34 38 22 48 16 66 M68 44 C88 38 100 48 106 66 M54 62 C38 66 30 76 28 84 M68 62 C84 66 92 76 94 84" stroke="#78350f" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="61" cy="22" r="12" fill="#365314" stroke="#a3e635" stroke-width="1.8"/><circle cx="57" cy="22" r="2.6" fill="#fef08a"/><circle cx="66" cy="22" r="2.6" fill="#fef08a"/></svg>`,
  boss_buer: `
    <svg viewBox="0 0 132 98" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="66" cy="92" rx="52" ry="6" fill="#000" opacity="0.5"/>
      <path d="M36 92 L44 40 L88 40 L96 92 Z" fill="#1a2e05" stroke="#a3e635" stroke-width="2"/>
      <path d="M44 52 C24 46 14 58 10 76 M88 52 C108 46 118 58 122 76" stroke="#4d7c0f" stroke-width="8" fill="none" stroke-linecap="round"/>
      <ellipse cx="66" cy="32" rx="44" ry="20" fill="#7c2d12" stroke="#fdba74" stroke-width="2.2"/>
      <circle cx="42" cy="26" r="6" fill="#fef3c7"/><circle cx="88" cy="24" r="7" fill="#fef3c7"/><circle cx="66" cy="18" r="5" fill="#a855f7"/>
      <polygon points="66,48 82,60 66,74 50,60" fill="#052e16" stroke="#facc15" stroke-width="1.8"/>
      <circle cx="66" cy="61" r="6" fill="#a3e635"/><circle cx="66" cy="61" r="2.6" fill="#fefce8"/>
      <circle cx="56" cy="44" r="3.4" fill="#bef264"/><circle cx="77" cy="44" r="3.4" fill="#bef264"/>
    </svg>`,


  enemy_sand_beast: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="82" rx="40" ry="5" fill="#000" opacity="0.45"/><path d="M16 78 C20 52 42 38 66 40 C92 42 106 58 104 78 L88 68 L76 80 L62 68 L48 80 L34 68 Z" fill="#b45309" stroke="#fcd34d" stroke-width="2"/><path d="M30 50 L44 34 L52 50 L66 32 L74 50 L90 36 L92 54" fill="none" stroke="#92400e" stroke-width="4"/><circle cx="46" cy="58" r="4" fill="#fef08a"/><circle cx="76" cy="58" r="4" fill="#fef08a"/><path d="M42 72 Q60 78 80 72" stroke="#451a03" stroke-width="3" fill="none"/><path d="M48 72 L52 78 L58 72 L64 78 L70 72" stroke="#fef3c7" stroke-width="2" fill="none"/></svg>`,
  enemy_heat_drone: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="32" ry="5" fill="#000" opacity="0.4"/><path d="M18 30 L44 38 M102 30 L76 38 M24 62 L46 54 M96 62 L74 54" stroke="#78716c" stroke-width="4" stroke-linecap="round"/><circle cx="16" cy="28" r="7" fill="none" stroke="#d6d3d1" stroke-width="3"/><circle cx="104" cy="28" r="7" fill="none" stroke="#d6d3d1" stroke-width="3"/><polygon points="60,14 86,38 76,70 44,70 34,38" fill="#44403c" stroke="#fbbf24" stroke-width="2"/><circle cx="60" cy="44" r="13" fill="#7f1d1d" stroke="#f97316" stroke-width="2.4"/><circle cx="60" cy="44" r="6" fill="#facc15"/><circle cx="60" cy="44" r="2.4" fill="#fff7ed"/><path d="M50 70 L44 84 M70 70 L76 84" stroke="#f97316" stroke-width="3" opacity="0.8"/></svg>`,
  enemy_dune_warden: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="44" ry="5" fill="#000" opacity="0.5"/><polygon points="28,82 38,36 82,36 94,82" fill="#92400e" stroke="#fcd34d" stroke-width="2"/><path d="M38 44 L14 66 M84 44 L108 62" stroke="#b45309" stroke-width="11" stroke-linecap="round"/><path d="M32 60 Q60 48 90 60 M36 72 Q60 62 88 72" stroke="#f59e0b" stroke-width="3" fill="none" opacity="0.8"/><ellipse cx="60" cy="28" rx="26" ry="14" fill="#78350f" stroke="#fbbf24" stroke-width="2"/><path d="M40 20 L60 8 L80 20" fill="none" stroke="#fde68a" stroke-width="3"/><circle cx="52" cy="30" r="3.6" fill="#fef08a"/><circle cx="69" cy="30" r="3.6" fill="#fef08a"/></svg>`,
  enemy_canal_serpent: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="44" ry="5" fill="#000" opacity="0.45"/><path d="M14 78 C30 62 52 80 68 64 C84 48 72 34 88 24" fill="none" stroke="#0f766e" stroke-width="13" stroke-linecap="round"/><path d="M14 78 C30 62 52 80 68 64 C84 48 72 34 88 24" fill="none" stroke="#5eead4" stroke-width="3" stroke-dasharray="6 8" opacity="0.7"/><polygon points="88,10 106,20 94,34 78,28" fill="#115e59" stroke="#99f6e4" stroke-width="2"/><circle cx="92" cy="21" r="3" fill="#facc15"/><path d="M102 24 L112 20 M102 24 L111 30" stroke="#ef4444" stroke-width="2.2"/></svg>`,
  enemy_canal_keeper: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="40" ry="5" fill="#000" opacity="0.5"/><rect x="22" y="18" width="10" height="64" fill="#57534e" stroke="#d6d3d1"/><rect x="88" y="18" width="10" height="64" fill="#57534e" stroke="#d6d3d1"/><rect x="22" y="18" width="76" height="9" fill="#44403c" stroke="#fbbf24"/><path d="M44 82 L50 40 L72 40 L78 82 Z" fill="#1c1917" stroke="#a8a29e" stroke-width="1.8"/><path d="M72 46 L98 30" stroke="#92400e" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="28" r="6" fill="#f97316" stroke="#fde68a" stroke-width="2"/><circle cx="61" cy="31" r="11" fill="#d6d3d1"/><path d="M48 26 Q61 14 74 26 L74 20 Q61 10 48 20 Z" fill="#0f766e"/><circle cx="57" cy="32" r="2.4" fill="#7f1d1d"/><circle cx="66" cy="32" r="2.4" fill="#7f1d1d"/></svg>`,
  enemy_glass_scorpion: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="58" cy="82" rx="42" ry="5" fill="#000" opacity="0.45"/><path d="M34 68 L18 80 M48 72 L40 84 M70 72 L78 84 M84 66 L100 78" stroke="#a5f3fc" stroke-width="3.4"/><ellipse cx="58" cy="62" rx="30" ry="15" fill="#164e63" fill-opacity="0.85" stroke="#a5f3fc" stroke-width="2"/><path d="M84 56 C102 48 104 28 88 16" fill="none" stroke="#67e8f9" stroke-width="6" stroke-linecap="round"/><polygon points="88,6 98,18 84,24" fill="#f97316" stroke="#fde68a" stroke-width="1.6"/><circle cx="30" cy="52" r="10" fill="#155e75" stroke="#a5f3fc" stroke-width="2"/><path d="M24 46 L14 36 M34 46 L28 34" stroke="#a5f3fc" stroke-width="3.4" stroke-linecap="round"/><circle cx="52" cy="58" r="3" fill="#fef08a"/><path d="M42 54 L58 70 M66 52 L76 68" stroke="#cffafe" stroke-width="1.6" opacity="0.8"/></svg>`,
  enemy_mirage_shade: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#f59e0b" opacity="0.3"/><path d="M40 82 C34 48 44 18 62 12 C80 18 88 48 82 82 L71 70 L62 84 L52 70 L44 84 Z" fill="#451a03" fill-opacity="0.55" stroke="#fcd34d" stroke-width="1.8" stroke-dasharray="5 3"/><path d="M48 82 C44 54 50 28 62 22 C74 28 78 54 75 82" fill="none" stroke="#fde68a" stroke-width="1.6" opacity="0.7"/><circle cx="55" cy="36" r="3.2" fill="#fef08a"/><circle cx="69" cy="36" r="3.2" fill="#fef08a"/><path d="M40 56 L16 68 M82 56 L106 66" stroke="#f59e0b" stroke-width="3" stroke-linecap="round" opacity="0.85"/></svg>`,
  enemy_glass_golem: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="44" ry="5" fill="#000" opacity="0.5"/><polygon points="34,82 40,38 80,38 88,82" fill="#164e63" fill-opacity="0.9" stroke="#a5f3fc" stroke-width="2"/><path d="M40 46 L14 68 M82 46 L108 64" stroke="#155e75" stroke-width="12" stroke-linecap="round"/><polygon points="60,8 78,24 70,40 50,40 42,24" fill="#0e7490" stroke="#cffafe" stroke-width="2"/><path d="M46 52 L74 78 M76 50 L48 80 M60 40 L60 82" stroke="#cffafe" stroke-width="1.5" opacity="0.65"/><circle cx="54" cy="27" r="3.2" fill="#facc15"/><circle cx="67" cy="27" r="3.2" fill="#facc15"/><polygon points="60,56 70,66 60,76 50,66" fill="#f97316" opacity="0.9"/></svg>`,
  enemy_market_phantom: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="38" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L48 42 L74 42 L80 82 Z" fill="#3b0764" fill-opacity="0.8" stroke="#d8b4fe" stroke-width="1.8" stroke-dasharray="6 3"/><path d="M48 50 L26 62 M74 50 L96 38" stroke="#7c3aed" stroke-width="6" stroke-linecap="round"/><circle cx="98" cy="36" r="7" fill="#facc15" stroke="#fef3c7" stroke-width="2"/><text x="98" y="40" font-size="9" text-anchor="middle" fill="#92400e">銭</text><circle cx="61" cy="31" r="12" fill="#e9d5ff" fill-opacity="0.85"/><path d="M46 26 Q61 12 76 26 L82 20 Q61 4 40 20 Z" fill="#b45309"/><circle cx="57" cy="32" r="2.4" fill="#581c87"/><circle cx="66" cy="32" r="2.4" fill="#581c87"/><path d="M54 40 Q61 44 68 40" stroke="#581c87" stroke-width="2" fill="none"/></svg>`,
  enemy_sun_guardian: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.5"/><path d="M44 82 L50 38 L72 38 L78 82 Z" fill="#78350f" stroke="#fcd34d" stroke-width="2"/><path d="M72 44 L96 18" stroke="#d6d3d1" stroke-width="4" stroke-linecap="round"/><polygon points="96,6 104,20 90,22" fill="#fde68a" stroke="#f59e0b"/><circle cx="61" cy="52" r="11" fill="#f97316" stroke="#fde68a" stroke-width="2"/><circle cx="61" cy="52" r="5" fill="#fef08a"/><g stroke="#fbbf24" stroke-width="3" stroke-linecap="round"><path d="M61 12 V4 M46 16 L40 9 M76 16 L82 9 M42 28 H33 M80 28 H89"/></g><circle cx="61" cy="27" r="12" fill="#92400e" stroke="#fcd34d" stroke-width="1.8"/><circle cx="57" cy="27" r="2.4" fill="#fef08a"/><circle cx="66" cy="27" r="2.4" fill="#fef08a"/></svg>`,
  boss_gaap: `
    <svg viewBox="0 0 132 98" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="66" cy="92" rx="52" ry="6" fill="#000" opacity="0.5"/>
      <path d="M24 92 C20 56 30 30 44 22 L50 92 Z" fill="#451a03" fill-opacity="0.4" stroke="#fcd34d" stroke-dasharray="5 4"/>
      <path d="M108 92 C112 56 102 30 88 22 L82 92 Z" fill="#451a03" fill-opacity="0.4" stroke="#fcd34d" stroke-dasharray="5 4"/>
      <path d="M44 92 L52 38 L80 38 L88 92 Z" fill="#451a03" stroke="#fbbf24" stroke-width="2.2"/>
      <path d="M52 48 L28 66 M80 48 L106 34" stroke="#b45309" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M106 34 Q122 22 118 8 Q108 20 100 26" fill="#e2e8f0" stroke="#fcd34d" stroke-width="1.6"/>
      <g stroke="#f59e0b" stroke-width="3.4" stroke-linecap="round"><path d="M66 6 V-2 M48 10 L42 2 M84 10 L90 2 M40 22 H30 M92 22 H102"/></g>
      <circle cx="66" cy="24" r="17" fill="#f97316" stroke="#fde68a" stroke-width="2.4"/>
      <circle cx="66" cy="24" r="9" fill="#fef08a"/>
      <circle cx="60" cy="24" r="2.6" fill="#7f1d1d"/><circle cx="72" cy="24" r="2.6" fill="#7f1d1d"/>
      <polygon points="66,52 82,64 66,80 50,64" fill="#7f1d1d" stroke="#facc15" stroke-width="1.8"/>
      <circle cx="66" cy="66" r="6" fill="#fbbf24"/><circle cx="66" cy="66" r="2.6" fill="#fff7ed"/>
    </svg>`,

  enemy_frost_scout: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="34" ry="5" fill="#000" opacity="0.45"/><path d="M44 82 L52 40 L70 40 L78 82 Z" fill="#164e63" stroke="#a5f3fc" stroke-width="2"/><path d="M52 48 L28 62 M70 48 L94 34" stroke="#0e7490" stroke-width="6" stroke-linecap="round"/><path d="M94 34 L108 22" stroke="#e0f2fe" stroke-width="3.4" stroke-linecap="round"/><circle cx="61" cy="29" r="12" fill="#cffafe"/><path d="M48 24 Q61 10 74 24 L74 18 Q61 6 48 18 Z" fill="#155e75"/><circle cx="57" cy="30" r="2.4" fill="#0c4a6e"/><circle cx="66" cy="30" r="2.4" fill="#0c4a6e"/><path d="M40 82 L34 70 M82 82 L88 70" stroke="#a5f3fc" stroke-width="3"/></svg>`,
  enemy_frozen_heavy: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="42" ry="5" fill="#000" opacity="0.5"/><polygon points="32,82 38,34 84,34 92,82" fill="#1e3a5f" stroke="#bae6fd" stroke-width="2.2"/><path d="M38 44 L14 64 M84 44 L106 58" stroke="#274b73" stroke-width="12" stroke-linecap="round"/><rect x="46" y="44" width="30" height="26" fill="#0c4a6e" stroke="#7dd3fc" stroke-width="1.8"/><path d="M61 48 V66 M50 57 H72" stroke="#e0f2fe" stroke-width="2.4"/><polygon points="60,8 76,20 72,36 48,36 44,20" fill="#274b73" stroke="#bae6fd" stroke-width="2"/><rect x="50" y="24" width="20" height="4" fill="#7dd3fc"/><path d="M36 82 L44 66 M86 82 L78 66" stroke="#e0f2fe" stroke-width="3" opacity="0.8"/></svg>`,
  enemy_gate_ice_statue: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="46" ry="5" fill="#000" opacity="0.5"/><rect x="14" y="14" width="12" height="68" fill="#334155" stroke="#94a3b8"/><rect x="94" y="14" width="12" height="68" fill="#334155" stroke="#94a3b8"/><rect x="14" y="14" width="92" height="10" fill="#1e293b" stroke="#7dd3fc"/><polygon points="60,22 84,44 78,82 42,82 36,44" fill="#155e75" fill-opacity="0.9" stroke="#a5f3fc" stroke-width="2.2"/><path d="M42 52 L20 68 M78 52 L100 66" stroke="#0e7490" stroke-width="10" stroke-linecap="round"/><path d="M48 40 L72 74 M74 42 L50 78" stroke="#cffafe" stroke-width="1.6" opacity="0.7"/><circle cx="53" cy="38" r="3.2" fill="#e0f2fe"/><circle cx="68" cy="38" r="3.2" fill="#e0f2fe"/><polygon points="60,56 70,66 60,76 50,66" fill="#38bdf8"/></svg>`,
  enemy_frozen_merchant: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L48 44 L74 44 L80 82 Z" fill="#3f3f46" stroke="#d4d4d8" stroke-width="1.8"/><path d="M48 52 L28 66 M74 52 L94 62" stroke="#52525b" stroke-width="6" stroke-linecap="round"/><rect x="88" y="56" width="18" height="14" fill="#78350f" stroke="#fcd34d"/><circle cx="61" cy="33" r="12" fill="#e4e4e7"/><path d="M46 28 Q61 14 76 28 L80 20 Q61 6 42 20 Z" fill="#155e75"/><circle cx="57" cy="34" r="2.4" fill="#164e63"/><circle cx="66" cy="34" r="2.4" fill="#164e63"/><path d="M44 82 L50 60 M78 82 L72 60" stroke="#a5f3fc" stroke-width="2.6" opacity="0.85"/><circle cx="61" cy="56" r="5" fill="#facc15" stroke="#fef3c7"/></svg>`,
  enemy_record_drone: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="30" ry="5" fill="#000" opacity="0.4"/><path d="M20 28 L44 38 M100 28 L76 38 M26 64 L46 54 M94 64 L74 54" stroke="#475569" stroke-width="4" stroke-linecap="round"/><circle cx="18" cy="26" r="7" fill="none" stroke="#bae6fd" stroke-width="3"/><circle cx="102" cy="26" r="7" fill="none" stroke="#bae6fd" stroke-width="3"/><polygon points="60,12 86,36 76,70 44,70 34,36" fill="#1e293b" stroke="#7dd3fc" stroke-width="2"/><rect x="48" y="34" width="24" height="18" fill="#f8fafc"/><path d="M52 40 H68 M52 46 H64" stroke="#0c4a6e" stroke-width="2.4"/><circle cx="60" cy="26" r="5" fill="#38bdf8"/><path d="M52 70 L46 84 M68 70 L74 84" stroke="#7dd3fc" stroke-width="3" opacity="0.8"/></svg>`,
  enemy_still_market_master: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="40" ry="5" fill="#000" opacity="0.5"/><path d="M40 82 L46 40 L76 40 L82 82 Z" fill="#312e81" stroke="#c7d2fe" stroke-width="2"/><path d="M46 50 L22 64 M76 50 L100 40" stroke="#4338ca" stroke-width="7" stroke-linecap="round"/><circle cx="102" cy="38" r="7" fill="#facc15" stroke="#fef3c7" stroke-width="2"/><circle cx="61" cy="29" r="13" fill="#e0e7ff"/><path d="M44 24 Q61 8 78 24 L84 16 Q61 0 38 16 Z" fill="#0e7490"/><circle cx="57" cy="30" r="2.5" fill="#1e1b4b"/><circle cx="66" cy="30" r="2.5" fill="#1e1b4b"/><path d="M48 58 H74 M50 68 H72" stroke="#a5f3fc" stroke-width="2.4"/><polygon points="61,46 68,53 61,60 54,53" fill="#38bdf8"/></svg>`,
  enemy_knowledge_remnant: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="34" ry="5" fill="#38bdf8" opacity="0.25"/><path d="M42 82 C36 50 44 20 61 14 C78 20 86 50 80 82 L70 70 L61 84 L52 70 L44 84 Z" fill="#1e3a5f" fill-opacity="0.65" stroke="#bae6fd" stroke-width="1.8" stroke-dasharray="5 3"/><rect x="48" y="40" width="26" height="20" fill="#f8fafc" opacity="0.9" transform="rotate(-6 61 50)"/><path d="M52 47 H70 M52 53 H66" stroke="#0c4a6e" stroke-width="2.2"/><circle cx="55" cy="31" r="3" fill="#e0f2fe"/><circle cx="68" cy="31" r="3" fill="#e0f2fe"/><path d="M40 58 L18 70 M82 58 L104 68" stroke="#7dd3fc" stroke-width="3" stroke-linecap="round" opacity="0.85"/></svg>`,
  enemy_librarian_golem: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="44" ry="5" fill="#000" opacity="0.5"/><polygon points="34,82 40,36 82,36 90,82" fill="#3b2f2f" stroke="#d6d3d1" stroke-width="2"/><path d="M40 46 L16 66 M82 46 L106 60" stroke="#57534e" stroke-width="11" stroke-linecap="round"/><rect x="88" y="42" width="22" height="16" fill="#7f1d1d" stroke="#fca5a5" transform="rotate(14 99 50)"/><rect x="46" y="46" width="30" height="24" fill="#f8fafc"/><path d="M51 53 H71 M51 60 H67" stroke="#44403c" stroke-width="2.4"/><polygon points="61,8 78,22 72,38 50,38 44,22" fill="#44403c" stroke="#bae6fd" stroke-width="2"/><circle cx="55" cy="26" r="3" fill="#7dd3fc"/><circle cx="68" cy="26" r="3" fill="#7dd3fc"/><path d="M38 82 L46 68 M86 82 L78 68" stroke="#a5f3fc" stroke-width="3" opacity="0.8"/></svg>`,
  enemy_burst_ice_statue: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="40" ry="5" fill="#000" opacity="0.45"/><polygon points="60,6 84,36 78,82 42,82 36,36" fill="#0e7490" fill-opacity="0.85" stroke="#cffafe" stroke-width="2"/><path d="M44 30 L26 14 M76 30 L94 12 M40 56 L16 52 M80 56 L104 50" stroke="#a5f3fc" stroke-width="4" stroke-linecap="round"/><path d="M48 24 L66 58 L54 82 M72 28 L58 52 L74 80" stroke="#e0f2fe" stroke-width="2" fill="none"/><circle cx="61" cy="48" r="11" fill="#e0f2fe"/><circle cx="61" cy="48" r="5.5" fill="#0284c7"/><circle cx="52" cy="34" r="2.8" fill="#f0f9ff"/><circle cx="70" cy="34" r="2.8" fill="#f0f9ff"/></svg>`,
  enemy_palace_knight: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="38" ry="5" fill="#000" opacity="0.5"/><path d="M42 82 L48 38 L74 38 L80 82 Z" fill="#1e3a5f" stroke="#bae6fd" stroke-width="2.2"/><path d="M74 44 L98 16" stroke="#e2e8f0" stroke-width="4.4" stroke-linecap="round"/><polygon points="98,4 106,18 92,20" fill="#e0f2fe" stroke="#7dd3fc"/><path d="M48 48 L28 62" stroke="#274b73" stroke-width="7" stroke-linecap="round"/><polygon points="20,52 36,52 34,76 22,76" fill="#0c4a6e" stroke="#7dd3fc" stroke-width="1.8"/><polygon points="61,46 70,55 61,66 52,55" fill="#facc15"/><circle cx="61" cy="27" r="13" fill="#274b73" stroke="#bae6fd" stroke-width="2"/><path d="M61 14 L61 4 M52 16 L46 8 M70 16 L76 8" stroke="#a5f3fc" stroke-width="3" stroke-linecap="round"/><rect x="51" y="25" width="20" height="4" fill="#7dd3fc"/></svg>`,
  boss_gremory: `
    <svg viewBox="0 0 132 98" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="66" cy="92" rx="52" ry="6" fill="#000" opacity="0.5"/>
      <path d="M22 92 L30 30 L44 92 Z M110 92 L102 30 L88 92 Z" fill="#0c4a6e" fill-opacity="0.55" stroke="#7dd3fc" stroke-dasharray="5 4"/>
      <path d="M44 92 L52 36 L80 36 L88 92 Z" fill="#172554" stroke="#bae6fd" stroke-width="2.2"/>
      <path d="M52 46 L28 64 M80 46 L104 32" stroke="#1d4ed8" stroke-width="8" fill="none" stroke-linecap="round"/>
      <rect x="96" y="14" width="26" height="20" fill="#f8fafc" transform="rotate(10 109 24)"/>
      <path d="M101 21 H117 M101 27 H113" stroke="#0c4a6e" stroke-width="2.4"/>
      <path d="M66 4 L74 18 L66 30 L58 18 Z" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="1.8"/>
      <circle cx="66" cy="34" r="15" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="2.2"/>
      <circle cx="60" cy="34" r="2.6" fill="#1e3a8a"/><circle cx="72" cy="34" r="2.6" fill="#1e3a8a"/>
      <path d="M59 43 Q66 47 73 43" stroke="#1e3a8a" stroke-width="2" fill="none"/>
      <polygon points="66,54 82,66 66,82 50,66" fill="#0c4a6e" stroke="#facc15" stroke-width="1.8"/>
      <circle cx="66" cy="68" r="6" fill="#38bdf8"/><circle cx="66" cy="68" r="2.6" fill="#f0f9ff"/>
    </svg>`,

  enemy_wind_sprite: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.4"/><path d="M60 12 C84 22 88 48 70 62 C86 60 92 74 78 82 C60 92 34 84 36 64 C24 58 30 38 46 38 C36 26 46 10 60 12Z" fill="#164e63" fill-opacity="0.75" stroke="#a5f3fc" stroke-width="2"/><path d="M44 34 Q60 24 76 36 M40 54 Q58 44 78 56 M48 72 Q62 64 74 72" stroke="#e0f2fe" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="54" cy="46" r="3" fill="#fef08a"/><circle cx="67" cy="46" r="3" fill="#fef08a"/></svg>`,
  enemy_steam_deck: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.4"/><polygon points="34,82 40,36 82,36 90,82" fill="#44403c" stroke="#d6d3d1" stroke-width="2"/><rect x="48" y="14" width="10" height="24" fill="#57534e" stroke="#a8a29e"/><circle cx="53" cy="10" r="6" fill="#e7e5e4" opacity="0.8"/><circle cx="66" cy="6" r="4.5" fill="#e7e5e4" opacity="0.6"/><path d="M40 46 L16 64 M82 46 L104 58" stroke="#57534e" stroke-width="11" stroke-linecap="round"/><rect x="98" y="48" width="16" height="14" fill="#78350f" stroke="#fcd34d"/><rect x="48" y="46" width="26" height="22" fill="#292524" stroke="#fb923c" stroke-width="1.8"/><circle cx="61" cy="57" r="6" fill="#f97316"/><rect x="50" y="26" width="22" height="5" fill="#7dd3fc"/></svg>`,
  enemy_lift_warden: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.4"/><rect x="16" y="8" width="10" height="74" fill="#334155" stroke="#94a3b8"/><rect x="94" y="8" width="10" height="74" fill="#334155" stroke="#94a3b8"/><path d="M21 8 L99 82 M99 8 L21 82" stroke="#64748b" stroke-width="2.4" opacity="0.7"/><polygon points="60,20 82,42 76,82 44,82 38,42" fill="#1e3a5f" stroke="#7dd3fc" stroke-width="2.2"/><path d="M44 50 L26 66 M76 50 L94 64" stroke="#274b73" stroke-width="9" stroke-linecap="round"/><circle cx="53" cy="38" r="3.2" fill="#bae6fd"/><circle cx="68" cy="38" r="3.2" fill="#bae6fd"/><polygon points="60,54 70,64 60,76 50,64" fill="#38bdf8"/><path d="M60 20 V8" stroke="#facc15" stroke-width="3"/></svg>`,
  enemy_gale_wyvern: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.4"/><path d="M58 44 C34 18 12 16 4 30 C20 34 22 48 12 58 C32 56 48 60 56 66Z" fill="#155e75" stroke="#a5f3fc" stroke-width="1.8"/><path d="M64 44 C88 18 110 16 118 30 C102 34 100 48 110 58 C90 56 74 60 66 66Z" fill="#155e75" stroke="#a5f3fc" stroke-width="1.8"/><path d="M48 82 L54 42 L68 42 L74 82 L64 72 L58 82Z" fill="#164e63" stroke="#cffafe" stroke-width="2"/><polygon points="61,14 74,30 66,44 54,44 48,28" fill="#0e7490" stroke="#cffafe" stroke-width="1.8"/><path d="M74 30 L90 36 L73 40" fill="#facc15"/><circle cx="63" cy="30" r="3" fill="#fef08a"/><path d="M50 58 L34 72 M72 58 L88 72" stroke="#a5f3fc" stroke-width="3.4" stroke-linecap="round"/></svg>`,
  enemy_tracking_drone: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.4"/><path d="M18 24 L44 36 M102 24 L76 36" stroke="#475569" stroke-width="4" stroke-linecap="round"/><circle cx="16" cy="22" r="8" fill="none" stroke="#7dd3fc" stroke-width="3"/><circle cx="104" cy="22" r="8" fill="none" stroke="#7dd3fc" stroke-width="3"/><polygon points="60,16 84,38 74,68 46,68 36,38" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><circle cx="60" cy="44" r="13" fill="none" stroke="#f87171" stroke-width="2.6"/><circle cx="60" cy="44" r="4.5" fill="#ef4444"/><path d="M60 26 V34 M60 54 V62 M42 44 H50 M70 44 H78" stroke="#f87171" stroke-width="2.6"/><path d="M50 68 L44 82 M70 68 L76 82" stroke="#7dd3fc" stroke-width="3"/></svg>`,
  enemy_deck_captain: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.4"/><path d="M40 82 L47 40 L75 40 L82 82Z" fill="#172554" stroke="#93c5fd" stroke-width="2"/><path d="M75 46 L100 24" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/><path d="M100 24 Q112 14 108 4 Q100 14 94 18" fill="#e2e8f0"/><path d="M47 50 L26 64" stroke="#1d4ed8" stroke-width="7" stroke-linecap="round"/><circle cx="61" cy="29" r="13" fill="#dbeafe"/><path d="M44 24 Q61 8 78 24 L82 16 Q61 0 40 16Z" fill="#0c4a6e"/><rect x="52" y="8" width="18" height="6" fill="#facc15"/><circle cx="57" cy="30" r="2.5" fill="#172554"/><circle cx="66" cy="30" r="2.5" fill="#172554"/><path d="M48 56 H74 M50 66 H72" stroke="#facc15" stroke-width="2.4"/></svg>`,
  enemy_cyclone_beast: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.4"/><path d="M34 82 C26 52 38 30 58 26 C80 22 94 44 88 82 L74 68 L62 84 L50 68Z" fill="#134e4a" fill-opacity="0.85" stroke="#5eead4" stroke-width="2"/><path d="M42 44 Q60 32 80 46 M40 62 Q60 50 82 64" stroke="#99f6e4" stroke-width="3.4" fill="none" stroke-linecap="round"/><polygon points="44,30 34,12 52,22" fill="#0f766e" stroke="#5eead4"/><polygon points="78,30 88,12 70,22" fill="#0f766e" stroke="#5eead4"/><circle cx="53" cy="42" r="3.2" fill="#fef08a"/><circle cx="69" cy="42" r="3.2" fill="#fef08a"/><path d="M52 56 L57 64 L62 56 L67 64 L72 56" stroke="#f0fdfa" stroke-width="2.6" fill="none"/></svg>`,
  enemy_engine_guardian: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.4"/><polygon points="32,82 38,34 84,34 92,82" fill="#3f2d20" stroke="#fdba74" stroke-width="2.2"/><rect x="46" y="10" width="12" height="26" fill="#57534e" stroke="#a8a29e"/><rect x="66" y="16" width="10" height="20" fill="#57534e" stroke="#a8a29e"/><circle cx="52" cy="7" r="6" fill="#e7e5e4" opacity="0.75"/><path d="M38 46 L14 66 M84 46 L106 60" stroke="#57534e" stroke-width="12" stroke-linecap="round"/><circle cx="61" cy="58" r="14" fill="#292524" stroke="#fb923c" stroke-width="2.2"/><circle cx="61" cy="58" r="7" fill="#f97316"/><rect x="49" y="24" width="24" height="5" fill="#fdba74"/></svg>`,
  enemy_gatling: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.4"/><polygon points="42,82 48,52 74,52 80,82" fill="#334155" stroke="#94a3b8" stroke-width="2"/><circle cx="61" cy="42" r="17" fill="#1e293b" stroke="#7dd3fc" stroke-width="2.2"/><g stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"><path d="M72 34 L102 26"/><path d="M74 42 L106 42"/><path d="M72 50 L102 58"/></g><circle cx="61" cy="42" r="6" fill="#38bdf8"/><path d="M48 62 H74" stroke="#facc15" stroke-width="3"/><path d="M46 82 L40 70 M76 82 L82 70" stroke="#94a3b8" stroke-width="3.4"/></svg>`,
  enemy_cloud_cannon: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.4"/><path d="M36 82 L44 44 L78 44 L86 82Z" fill="#1e3a5f" stroke="#93c5fd" stroke-width="2.2"/><path d="M70 40 L108 18" stroke="#475569" stroke-width="11" stroke-linecap="round"/><circle cx="110" cy="17" r="7" fill="#0f172a" stroke="#94a3b8" stroke-width="2.4"/><path d="M44 52 L24 66" stroke="#274b73" stroke-width="8" stroke-linecap="round"/><circle cx="56" cy="32" r="12" fill="#274b73" stroke="#bae6fd" stroke-width="2"/><rect x="47" y="29" width="18" height="4.4" fill="#7dd3fc"/><polygon points="61,54 70,63 61,74 52,63" fill="#facc15"/><ellipse cx="30" cy="80" rx="20" ry="6" fill="#e0f2fe" opacity="0.55"/><ellipse cx="92" cy="80" rx="20" ry="6" fill="#e0f2fe" opacity="0.55"/></svg>`,
  boss_andras: `
    <svg viewBox="0 0 132 98" xmlns="http://www.w3.org/2000/svg"><ellipse cx="66" cy="92" rx="52" ry="6" fill="#000" opacity="0.45"/><path d="M52 40 C26 10 4 8 0 26 C16 28 18 44 8 56 C28 52 44 58 52 66Z" fill="#0c4a6e" fill-opacity="0.9" stroke="#7dd3fc" stroke-width="2"/><path d="M80 40 C106 10 128 8 132 26 C116 28 114 44 124 56 C104 52 88 58 80 66Z" fill="#0c4a6e" fill-opacity="0.9" stroke="#7dd3fc" stroke-width="2"/><path d="M46 92 L53 38 L79 38 L86 92 L72 80 L66 94 L58 80Z" fill="#172554" stroke="#bae6fd" stroke-width="2.2"/><path d="M79 46 L106 24" stroke="#e0f2fe" stroke-width="4.4" stroke-linecap="round"/><path d="M106 24 Q122 12 116 0 Q106 12 98 16" fill="#e0f2fe" stroke="#7dd3fc"/><circle cx="66" cy="26" r="15" fill="#dbeafe" stroke="#7dd3fc" stroke-width="2.2"/><path d="M50 20 Q66 2 82 20 L86 10 Q66 -6 46 10Z" fill="#0c4a6e"/><circle cx="60" cy="27" r="2.6" fill="#172554"/><circle cx="72" cy="27" r="2.6" fill="#172554"/><path d="M59 36 Q66 39 73 36" stroke="#172554" stroke-width="2" fill="none"/><polygon points="66,54 80,65 66,80 52,65" fill="#0c4a6e" stroke="#facc15" stroke-width="1.8"/><circle cx="66" cy="67" r="5.5" fill="#38bdf8"/></svg>`,

  enemy_rusted_miner: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L48 40 L74 40 L80 82Z" fill="#44403c" stroke="#d6d3d1" stroke-width="2"/><path d="M74 46 L98 22" stroke="#78716c" stroke-width="5" stroke-linecap="round"/><path d="M98 22 Q112 26 108 40 Q100 32 92 30" fill="#a8a29e"/><circle cx="61" cy="29" r="13" fill="#57534e" stroke="#d6d3d1" stroke-width="2"/><path d="M46 24 Q61 10 76 24" fill="#78350f"/><circle cx="61" cy="16" r="4" fill="#fde047"/><rect x="51" y="27" width="20" height="4" fill="#fb923c"/><path d="M48 56 H74 M50 68 H72" stroke="#b45309" stroke-width="3"/></svg>`,
  enemy_lava_turtle: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M18 78 C18 44 40 26 62 26 C86 26 104 46 104 78Z" fill="#292524" stroke="#fb923c" stroke-width="2.2"/><path d="M34 44 L52 60 L44 76 M62 32 L66 54 L86 64 M40 36 L58 48" stroke="#f97316" stroke-width="3" fill="none"/><circle cx="102" cy="66" r="11" fill="#44403c" stroke="#fdba74" stroke-width="2"/><circle cx="105" cy="63" r="2.6" fill="#fde047"/><path d="M28 78 L24 84 M52 78 L50 84 M84 78 L88 84" stroke="#78716c" stroke-width="5" stroke-linecap="round"/><path d="M48 26 Q54 12 46 4 M72 26 Q80 14 74 6" stroke="#f97316" stroke-width="3" fill="none" opacity="0.8"/></svg>`,
  enemy_pit_gatekeeper: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><rect x="14" y="10" width="12" height="72" fill="#292524" stroke="#a8a29e"/><rect x="94" y="10" width="12" height="72" fill="#292524" stroke="#a8a29e"/><path d="M20 10 L100 82 M100 10 L20 82" stroke="#57534e" stroke-width="3" opacity="0.7"/><polygon points="60,18 84,40 78,82 42,82 36,40" fill="#3f2d20" stroke="#fdba74" stroke-width="2.2"/><path d="M78 48 L102 64" stroke="#78716c" stroke-width="9" stroke-linecap="round"/><rect x="96" y="56" width="18" height="16" fill="#57534e" stroke="#fcd34d"/><circle cx="53" cy="36" r="3.2" fill="#fde047"/><circle cx="68" cy="36" r="3.2" fill="#fde047"/><polygon points="60,52 71,63 60,76 49,63" fill="#f97316"/></svg>`,
  enemy_shadow_slave: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M44 82 L50 38 L72 38 L78 82 L66 70 L60 84 L52 70Z" fill="#1c1917" fill-opacity="0.9" stroke="#a8a29e" stroke-width="2"/><path d="M50 48 L26 62 M72 48 L96 34" stroke="#292524" stroke-width="7" stroke-linecap="round"/><path d="M96 34 L108 24 M92 40 L106 36" stroke="#d6d3d1" stroke-width="3" stroke-linecap="round"/><circle cx="61" cy="27" r="12" fill="#292524" stroke="#a8a29e" stroke-width="2"/><circle cx="56" cy="27" r="2.6" fill="#f87171"/><circle cx="67" cy="27" r="2.6" fill="#f87171"/><path d="M40 58 Q60 68 82 56" stroke="#78716c" stroke-width="3.4" fill="none" stroke-dasharray="5 4"/></svg>`,
  enemy_core_drone: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><circle cx="60" cy="44" r="24" fill="#292524" stroke="#fb923c" stroke-width="2.2"/><circle cx="60" cy="44" r="13" fill="#7c2d12" stroke="#f97316" stroke-width="2"/><circle cx="60" cy="44" r="6" fill="#fde047"/><path d="M38 30 L16 16 M82 30 L104 16 M38 58 L18 72 M82 58 L102 72" stroke="#57534e" stroke-width="5" stroke-linecap="round"/><path d="M60 20 V8 M52 14 H68" stroke="#a8a29e" stroke-width="3.4"/><path d="M44 80 Q60 72 76 80" stroke="#f97316" stroke-width="3" fill="none" opacity="0.8"/></svg>`,
  enemy_rail_driller: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M8 78 H112" stroke="#57534e" stroke-width="4"/><path d="M20 78 L28 70 M44 78 L52 70 M68 78 L76 70 M92 78 L100 70" stroke="#78716c" stroke-width="3"/><polygon points="30,70 38,34 76,34 84,70" fill="#44403c" stroke="#d6d3d1" stroke-width="2.2"/><polygon points="76,40 112,52 76,64" fill="#a8a29e" stroke="#e7e5e4" stroke-width="1.8"/><path d="M84 45 L98 52 L84 59" stroke="#57534e" stroke-width="3" fill="none"/><rect x="44" y="14" width="14" height="22" fill="#57534e" stroke="#a8a29e"/><circle cx="51" cy="10" r="6" fill="#e7e5e4" opacity="0.7"/><rect x="46" y="44" width="22" height="6" fill="#f97316"/><circle cx="40" cy="72" r="7" fill="#292524" stroke="#a8a29e"/><circle cx="72" cy="72" r="7" fill="#292524" stroke="#a8a29e"/></svg>`,
  enemy_lava_lizard: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M26 76 C30 52 48 40 70 42 L96 30 L92 48 C104 54 104 70 92 76 L60 82Z" fill="#7c2d12" stroke="#fdba74" stroke-width="2"/><path d="M40 52 L34 36 L50 46 M58 44 L54 28 L68 40" fill="#9a3412" stroke="#fb923c"/><circle cx="88" cy="40" r="3.2" fill="#fde047"/><path d="M96 46 L108 50 L96 54" fill="#f97316"/><path d="M42 66 Q60 58 82 66" stroke="#fde047" stroke-width="3" fill="none"/><path d="M36 78 L28 84 M78 78 L86 84" stroke="#9a3412" stroke-width="5" stroke-linecap="round"/><path d="M26 72 Q10 78 6 64" stroke="#9a3412" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`,
  enemy_gray_watcher: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 84 L50 36 L72 36 L80 84 L66 74 L60 86 L52 74Z" fill="#3f3f46" stroke="#d4d4d8" stroke-width="2"/><circle cx="61" cy="26" r="14" fill="#52525b" stroke="#e4e4e7" stroke-width="2"/><circle cx="61" cy="26" r="7" fill="none" stroke="#f87171" stroke-width="2.6"/><circle cx="61" cy="26" r="3" fill="#ef4444"/><path d="M50 48 L28 66 M72 48 L94 62" stroke="#3f3f46" stroke-width="7" stroke-linecap="round"/><rect x="88" y="52" width="18" height="14" fill="#f8fafc" transform="rotate(8 97 59)"/><path d="M92 58 H103 M92 63 H100" stroke="#3f3f46" stroke-width="2.2"/><polygon points="61,54 70,63 61,74 52,63" fill="#71717a"/></svg>`,
  enemy_lava_ferryman: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M22 78 Q60 66 100 78 L92 86 L32 86Z" fill="#44403c" stroke="#fdba74" stroke-width="2"/><path d="M46 74 L52 38 L72 38 L78 74Z" fill="#292524" stroke="#fb923c" stroke-width="2"/><path d="M72 46 L100 72" stroke="#b45309" stroke-width="5" stroke-linecap="round"/><path d="M100 72 L110 84 L96 84Z" fill="#f97316"/><circle cx="62" cy="27" r="12" fill="#44403c" stroke="#fdba74" stroke-width="2"/><path d="M46 22 Q62 8 78 22 L82 14 Q62 0 42 14Z" fill="#7c2d12"/><circle cx="57" cy="28" r="2.6" fill="#fde047"/><circle cx="67" cy="28" r="2.6" fill="#fde047"/><path d="M14 84 Q30 78 44 84 M78 84 Q94 78 110 84" stroke="#f97316" stroke-width="3" fill="none"/></svg>`,
  enemy_soot_priest: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M40 84 L48 36 L74 36 L82 84 L68 74 L61 86 L53 74Z" fill="#1c1917" stroke="#d6d3d1" stroke-width="2"/><path d="M74 44 L98 20" stroke="#78716c" stroke-width="4.4" stroke-linecap="round"/><circle cx="100" cy="16" r="8" fill="none" stroke="#f97316" stroke-width="3"/><circle cx="100" cy="16" r="3.4" fill="#fde047"/><circle cx="61" cy="25" r="13" fill="#292524" stroke="#d6d3d1" stroke-width="2"/><path d="M48 18 L61 2 L74 18Z" fill="#44403c" stroke="#a8a29e"/><circle cx="56" cy="26" r="2.6" fill="#fb923c"/><circle cx="67" cy="26" r="2.6" fill="#fb923c"/><polygon points="61,50 72,61 61,74 50,61" fill="#7c2d12" stroke="#f97316"/></svg>`,
  boss_asmodeus: `
    <svg viewBox="0 0 132 98" xmlns="http://www.w3.org/2000/svg"><ellipse cx="66" cy="92" rx="52" ry="6" fill="#000" opacity="0.5"/><path d="M44 92 L52 36 L80 36 L88 92Z" fill="#292524" stroke="#fb923c" stroke-width="2.4"/><path d="M80 44 L108 18" stroke="#d6d3d1" stroke-width="6" stroke-linecap="round"/><polygon points="108,4 118,22 100,26" fill="#f97316" stroke="#fdba74"/><path d="M52 46 L26 64" stroke="#44403c" stroke-width="9" stroke-linecap="round"/><circle cx="66" cy="24" r="15" fill="#44403c" stroke="#fdba74" stroke-width="2.2"/><path d="M52 16 Q40 2 30 8 Q42 12 48 24 M80 16 Q92 2 102 8 Q90 12 84 24" fill="#7c2d12" stroke="#fb923c"/><circle cx="60" cy="25" r="2.8" fill="#fde047"/><circle cx="72" cy="25" r="2.8" fill="#fde047"/><path d="M58 34 Q66 38 74 34" stroke="#fde047" stroke-width="2" fill="none"/><polygon points="66,52 82,64 66,82 50,64" fill="#7c2d12" stroke="#facc15" stroke-width="1.8"/><circle cx="66" cy="67" r="6" fill="#f97316"/><circle cx="66" cy="67" r="2.6" fill="#fef08a"/><path d="M30 92 Q48 82 66 92 Q84 82 102 92" stroke="#f97316" stroke-width="3.4" fill="none"/></svg>`,
  enemy_dream_soldier: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L48 40 L74 40 L80 82Z" fill="#312e81" stroke="#c7d2fe" stroke-width="2"/><path d="M74 46 L98 28" stroke="#e0e7ff" stroke-width="4" stroke-linecap="round"/><path d="M48 50 L28 64" stroke="#4338ca" stroke-width="7" stroke-linecap="round"/><circle cx="61" cy="29" r="13" fill="#e0e7ff"/><path d="M46 24 Q61 8 78 22 L72 14 Q60 4 50 14Z" fill="#312e81"/><path d="M53 30 Q57 33 60 30 M64 30 Q68 33 71 30" stroke="#312e81" stroke-width="2.2" fill="none"/><polygon points="61,52 70,61 61,72 52,61" fill="#818cf8"/><circle cx="34" cy="20" r="3" fill="#c7d2fe"/><circle cx="92" cy="14" r="2.6" fill="#c7d2fe"/></svg>`,
  enemy_mirror_blank: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><rect x="34" y="6" width="52" height="72" rx="24" fill="#1e1b4b" fill-opacity="0.55" stroke="#c7d2fe" stroke-width="2.4"/><path d="M46 78 L52 40 L70 40 L76 78Z" fill="#e0e7ff" fill-opacity="0.85" stroke="#818cf8" stroke-width="2"/><circle cx="61" cy="29" r="11" fill="#eef2ff"/><circle cx="56" cy="29" r="2.4" fill="#312e81"/><circle cx="66" cy="29" r="2.4" fill="#312e81"/><path d="M52 52 L34 64 M70 52 L90 38" stroke="#c7d2fe" stroke-width="6" stroke-linecap="round"/><path d="M42 16 L54 30 M78 12 L66 28" stroke="#e0e7ff" stroke-width="2.4" opacity="0.7"/></svg>`,
  enemy_corridor_warden: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><rect x="16" y="8" width="10" height="74" fill="#312e81" stroke="#a5b4fc"/><rect x="94" y="8" width="10" height="74" fill="#312e81" stroke="#a5b4fc"/><path d="M21 8 Q60 30 99 8" stroke="#818cf8" stroke-width="3" fill="none"/><polygon points="60,20 82,42 76,82 44,82 38,42" fill="#3730a3" stroke="#c7d2fe" stroke-width="2.2"/><path d="M76 48 L98 66" stroke="#6366f1" stroke-width="8" stroke-linecap="round"/><path d="M98 66 V30" stroke="#a5b4fc" stroke-width="4"/><circle cx="98" cy="24" r="7" fill="none" stroke="#fde047" stroke-width="3"/><circle cx="53" cy="38" r="3" fill="#e0e7ff"/><circle cx="68" cy="38" r="3" fill="#e0e7ff"/><polygon points="60,54 70,64 60,76 50,64" fill="#818cf8"/></svg>`,
  enemy_inverted_shadow: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M44 10 L50 50 L72 50 L78 10 L66 20 L60 6 L52 20Z" fill="#1e1b4b" fill-opacity="0.9" stroke="#a5b4fc" stroke-width="2"/><circle cx="61" cy="62" r="12" fill="#312e81" stroke="#c7d2fe" stroke-width="2"/><circle cx="56" cy="62" r="2.6" fill="#fde047"/><circle cx="67" cy="62" r="2.6" fill="#fde047"/><path d="M50 44 L28 30 M72 44 L94 56" stroke="#3730a3" stroke-width="7" stroke-linecap="round"/><path d="M28 30 L16 22 M94 56 L106 64" stroke="#c7d2fe" stroke-width="3" stroke-linecap="round"/><path d="M34 82 H88" stroke="#818cf8" stroke-width="2.4" stroke-dasharray="6 5"/></svg>`,
  enemy_glass_beast: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M28 78 L36 44 L58 30 L88 38 L98 66 L86 78Z" fill="#164e63" fill-opacity="0.7" stroke="#a5f3fc" stroke-width="2.2"/><path d="M44 44 L38 22 L56 34 M66 34 L66 14 L80 32" fill="#155e75" fill-opacity="0.8" stroke="#67e8f9"/><circle cx="84" cy="50" r="3.2" fill="#fef08a"/><path d="M94 58 L108 62 L94 68" fill="#e0f2fe"/><path d="M42 62 L60 52 L76 64" stroke="#cffafe" stroke-width="2.6" fill="none"/><path d="M40 78 L34 84 M80 78 L88 84" stroke="#67e8f9" stroke-width="5" stroke-linecap="round"/></svg>`,
  enemy_mirror_knight: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L48 38 L74 38 L80 82Z" fill="#3730a3" stroke="#c7d2fe" stroke-width="2.2"/><path d="M74 44 L100 18" stroke="#e0e7ff" stroke-width="4.4" stroke-linecap="round"/><polygon points="100,6 108,20 94,22" fill="#eef2ff" stroke="#a5b4fc"/><polygon points="20,48 38,42 40,74 24,78" fill="#1e1b4b" stroke="#a5b4fc" stroke-width="2"/><path d="M26 52 L34 66" stroke="#e0e7ff" stroke-width="2.6" opacity="0.8"/><circle cx="61" cy="27" r="13" fill="#4338ca" stroke="#c7d2fe" stroke-width="2"/><rect x="51" y="25" width="20" height="4" fill="#c7d2fe"/><path d="M61 14 V4 M52 16 L46 8 M70 16 L76 8" stroke="#a5b4fc" stroke-width="3" stroke-linecap="round"/><polygon points="61,50 70,59 61,70 52,59" fill="#facc15"/></svg>`,
  enemy_inverted_mayor: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 84 L48 42 L74 42 L80 84Z" fill="#4c1d95" stroke="#ddd6fe" stroke-width="2"/><path d="M48 50 L26 38 M74 50 L96 64" stroke="#5b21b6" stroke-width="7" stroke-linecap="round"/><rect x="90" y="56" width="20" height="15" fill="#f8fafc" transform="rotate(-10 100 63)"/><path d="M94 62 H106 M94 67 H103" stroke="#4c1d95" stroke-width="2.2"/><circle cx="61" cy="30" r="13" fill="#ede9fe"/><path d="M46 24 H76 L72 12 H50Z" fill="#312e81"/><rect x="50" y="20" width="22" height="4" fill="#facc15"/><circle cx="56" cy="31" r="2.5" fill="#312e81"/><circle cx="67" cy="31" r="2.5" fill="#312e81"/><path d="M55 39 Q61 36 68 39" stroke="#312e81" stroke-width="2" fill="none"/><circle cx="61" cy="60" r="7" fill="none" stroke="#facc15" stroke-width="2.6"/></svg>`,
  enemy_dream_eater: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M34 80 C28 50 40 28 60 24 C82 20 96 44 90 80 L76 66 L63 82 L50 66Z" fill="#312e81" fill-opacity="0.9" stroke="#a5b4fc" stroke-width="2"/><path d="M44 28 Q34 10 22 14 Q34 20 38 34 M78 28 Q88 10 100 14 Q88 20 84 34" fill="#4338ca" stroke="#818cf8"/><circle cx="52" cy="44" r="3.4" fill="#fde047"/><circle cx="70" cy="44" r="3.4" fill="#fde047"/><path d="M48 60 Q61 72 74 60 L68 68 L61 60 L54 68Z" fill="#e0e7ff"/><circle cx="28" cy="18" r="3" fill="#c7d2fe"/><circle cx="96" cy="24" r="2.6" fill="#c7d2fe"/></svg>`,
  enemy_void_puppet: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M60 4 V22 M34 10 L48 34 M86 10 L74 34" stroke="#a5b4fc" stroke-width="2.2"/><circle cx="61" cy="30" r="12" fill="#eef2ff" stroke="#818cf8" stroke-width="2"/><circle cx="56" cy="30" r="2.5" fill="#1e1b4b"/><circle cx="67" cy="30" r="2.5" fill="#1e1b4b"/><path d="M55 38 Q61 35 67 38" stroke="#1e1b4b" stroke-width="2" fill="none"/><path d="M46 82 L52 44 L72 44 L78 82Z" fill="#1e1b4b" stroke="#a5b4fc" stroke-width="2"/><path d="M52 52 L30 66 M72 52 L94 40" stroke="#312e81" stroke-width="7" stroke-linecap="round"/><circle cx="61" cy="62" r="7" fill="none" stroke="#818cf8" stroke-width="2.6"/></svg>`,
  enemy_theater_director: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M16 6 H34 V84 H16Z M86 6 H104 V84 H86Z" fill="#7f1d1d" opacity="0.85"/><path d="M40 84 L47 40 L75 40 L82 84Z" fill="#312e81" stroke="#c7d2fe" stroke-width="2"/><path d="M75 46 L98 28" stroke="#e0e7ff" stroke-width="4" stroke-linecap="round"/><circle cx="61" cy="29" r="13" fill="#ede9fe"/><path d="M44 22 Q61 6 78 22 L74 12 Q61 2 48 12Z" fill="#1e1b4b"/><circle cx="56" cy="30" r="2.5" fill="#312e81"/><circle cx="67" cy="30" r="2.5" fill="#312e81"/><path d="M54 38 Q61 42 68 38" stroke="#312e81" stroke-width="2" fill="none"/><polygon points="61,52 70,61 61,72 52,61" fill="#facc15"/><path d="M47 62 H75" stroke="#facc15" stroke-width="2.6"/></svg>`,
  boss_belial: `
    <svg viewBox="0 0 132 98" xmlns="http://www.w3.org/2000/svg"><ellipse cx="66" cy="92" rx="52" ry="6" fill="#000" opacity="0.5"/><rect x="18" y="8" width="96" height="82" rx="40" fill="#1e1b4b" fill-opacity="0.5" stroke="#a5b4fc" stroke-width="2.4"/><path d="M46 92 L53 38 L79 38 L86 92Z" fill="#312e81" stroke="#c7d2fe" stroke-width="2.4"/><path d="M79 46 L106 22" stroke="#e0e7ff" stroke-width="4.6" stroke-linecap="round"/><polygon points="106,8 116,24 100,28" fill="#eef2ff" stroke="#a5b4fc"/><path d="M53 46 L30 62" stroke="#4338ca" stroke-width="8" stroke-linecap="round"/><circle cx="66" cy="25" r="15" fill="#ede9fe" stroke="#a5b4fc" stroke-width="2.2"/><path d="M52 16 Q42 2 32 8 Q44 12 50 24 M80 16 Q90 2 100 8 Q88 12 82 24" fill="#4c1d95" stroke="#a78bfa"/><circle cx="60" cy="26" r="2.8" fill="#312e81"/><circle cx="72" cy="26" r="2.8" fill="#312e81"/><path d="M58 35 Q66 39 74 35" stroke="#312e81" stroke-width="2" fill="none"/><polygon points="66,52 82,64 66,82 50,64" fill="#1e1b4b" stroke="#facc15" stroke-width="1.8"/><circle cx="66" cy="67" r="5.5" fill="#818cf8"/><path d="M30 20 L46 38 M102 16 L88 34" stroke="#e0e7ff" stroke-width="2.4" opacity="0.65"/></svg>`,

  enemy_office_guard: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L48 38 L74 38 L80 82Z" fill="#334155" stroke="#cbd5e1" stroke-width="2"/><polygon points="18,40 38,34 40,76 22,80" fill="#475569" stroke="#e2e8f0" stroke-width="2"/><rect x="24" y="48" width="12" height="16" fill="#f8fafc"/><rect x="27" y="52" width="6" height="8" fill="#b91c1c"/><path d="M74 44 L96 20" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/><polygon points="96,8 104,22 90,24" fill="#f1f5f9"/><circle cx="61" cy="27" r="13" fill="#64748b" stroke="#e2e8f0" stroke-width="2"/><rect x="50" y="24" width="22" height="5" fill="#0f172a"/><path d="M61 14 V4" stroke="#b91c1c" stroke-width="4" stroke-linecap="round"/></svg>`,
  enemy_watch_drone: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M60 18 L88 34 L78 58 L42 58 L32 34Z" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/><circle cx="60" cy="40" r="14" fill="#0f172a" stroke="#f87171" stroke-width="3"/><circle cx="60" cy="40" r="6" fill="#ef4444"/><path d="M38 30 L14 16 M82 30 L106 16" stroke="#64748b" stroke-width="5" stroke-linecap="round"/><circle cx="12" cy="14" r="5" fill="#334155" stroke="#94a3b8"/><circle cx="108" cy="14" r="5" fill="#334155" stroke="#94a3b8"/><path d="M48 58 L42 76 M72 58 L78 76" stroke="#475569" stroke-width="5" stroke-linecap="round"/><rect x="52" y="64" width="16" height="10" fill="#f8fafc"/><rect x="57" y="67" width="6" height="5" fill="#b91c1c"/></svg>`,
  enemy_law_enforcer: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M40 82 L47 36 L75 36 L82 82Z" fill="#1f2937" stroke="#d1d5db" stroke-width="2.2"/><rect x="50" y="44" width="22" height="28" fill="#f9fafb"/><path d="M54 50 H68 M54 57 H68 M54 64 H64" stroke="#374151" stroke-width="2.4"/><rect x="58" y="66" width="7" height="7" fill="#b91c1c"/><path d="M75 42 L98 30" stroke="#9ca3af" stroke-width="7" stroke-linecap="round"/><rect x="92" y="16" width="18" height="14" fill="#4b5563" stroke="#e5e7eb" stroke-width="2"/><circle cx="61" cy="25" r="13" fill="#e5e7eb" stroke="#6b7280" stroke-width="2"/><path d="M50 20 Q61 8 72 20 L72 14 Q61 4 50 14Z" fill="#111827"/><circle cx="56" cy="26" r="2.4" fill="#111827"/><circle cx="66" cy="26" r="2.4" fill="#111827"/></svg>`,
  enemy_registry_drone: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><rect x="34" y="22" width="52" height="44" rx="6" fill="#f8fafc" stroke="#64748b" stroke-width="2.4"/><path d="M42 34 H78 M42 44 H78 M42 54 H66" stroke="#475569" stroke-width="3"/><rect x="66" y="50" width="12" height="12" fill="#b91c1c"/><path d="M34 30 L14 18 M86 30 L106 18 M40 66 L30 80 M80 66 L90 80" stroke="#64748b" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="40" r="4" fill="#0f172a"/><path d="M60 22 V8" stroke="#475569" stroke-width="4"/><circle cx="60" cy="6" r="4" fill="#ef4444"/></svg>`,
  enemy_peel_worker: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L48 40 L74 40 L80 82Z" fill="#57534e" stroke="#d6d3d1" stroke-width="2"/><path d="M48 52 H74" stroke="#b45309" stroke-width="6"/><path d="M74 46 L100 62" stroke="#78716c" stroke-width="8" stroke-linecap="round"/><path d="M100 62 L112 50 L104 74Z" fill="#e7e5e4" stroke="#a8a29e" stroke-width="2"/><path d="M48 48 L28 62" stroke="#57534e" stroke-width="7" stroke-linecap="round"/><circle cx="61" cy="29" r="13" fill="#d6d3d1" stroke="#78716c" stroke-width="2"/><path d="M48 24 Q61 10 74 24 L74 18 Q61 6 48 18Z" fill="#b45309"/><rect x="52" y="28" width="18" height="4" fill="#292524"/><polygon points="61,56 68,63 61,72 54,63" fill="#f59e0b"/></svg>`,
  enemy_archive_keeper: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M38 82 L46 36 L76 36 L84 82Z" fill="#292524" stroke="#e7e5e4" stroke-width="2"/><rect x="22" y="30" width="16" height="44" fill="#44403c" stroke="#d6d3d1"/><rect x="82" y="30" width="16" height="44" fill="#44403c" stroke="#d6d3d1"/><path d="M26 40 H34 M26 50 H34 M86 40 H94 M86 50 H94" stroke="#f5f5f4" stroke-width="2.4"/><rect x="52" y="46" width="18" height="24" fill="#fafaf9"/><path d="M56 52 H66 M56 59 H66" stroke="#57534e" stroke-width="2.2"/><rect x="58" y="62" width="6" height="6" fill="#b91c1c"/><circle cx="61" cy="25" r="13" fill="#e7e5e4" stroke="#a8a29e" stroke-width="2"/><circle cx="56" cy="25" r="4.4" fill="none" stroke="#292524" stroke-width="2"/><circle cx="67" cy="25" r="4.4" fill="none" stroke="#292524" stroke-width="2"/></svg>`,
  enemy_dismantle_doll: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M46 80 L52 44 L70 44 L76 80Z" fill="#7f1d1d" stroke="#fecaca" stroke-width="2"/><path d="M52 50 L26 34 M70 50 L96 34 M52 62 L30 76 M70 62 L92 76" stroke="#991b1b" stroke-width="6" stroke-linecap="round"/><path d="M26 34 L16 24 M96 34 L106 24" stroke="#e7e5e4" stroke-width="3.4" stroke-linecap="round"/><circle cx="61" cy="31" r="14" fill="#fef2f2" stroke="#b91c1c" stroke-width="2.2"/><circle cx="55" cy="29" r="2.8" fill="#7f1d1d"/><circle cx="67" cy="29" r="2.8" fill="#7f1d1d"/><path d="M52 40 Q61 34 70 40" stroke="#7f1d1d" stroke-width="2.4" fill="none"/><path d="M61 17 V6 M54 18 L48 8 M68 18 L74 8" stroke="#57534e" stroke-width="2.6"/><rect x="55" y="54" width="12" height="12" fill="#f8fafc"/><path d="M58 57 L64 63 M64 57 L58 63" stroke="#b91c1c" stroke-width="2.2"/></svg>`,
  enemy_peel_chief: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M40 82 L47 36 L75 36 L82 82Z" fill="#44403c" stroke="#e7e5e4" stroke-width="2.2"/><circle cx="61" cy="58" r="15" fill="#292524" stroke="#f59e0b" stroke-width="3"/><path d="M61 46 V70 M49 58 H73 M53 50 L69 66 M69 50 L53 66" stroke="#d6d3d1" stroke-width="3"/><path d="M75 42 L100 26" stroke="#78716c" stroke-width="8" stroke-linecap="round"/><path d="M100 26 L112 38 L94 40Z" fill="#e7e5e4" stroke="#a8a29e" stroke-width="2"/><circle cx="61" cy="25" r="13" fill="#d6d3d1" stroke="#78716c" stroke-width="2"/><path d="M48 20 Q61 6 74 20 L74 13 Q61 2 48 13Z" fill="#292524"/><rect x="51" y="24" width="20" height="5" fill="#b45309"/></svg>`,
  enemy_inquisitor: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L48 38 L74 38 L80 82Z" fill="#111827" stroke="#d1d5db" stroke-width="2"/><path d="M61 38 V82" stroke="#b91c1c" stroke-width="3"/><polygon points="61,48 70,58 61,70 52,58" fill="#f9fafb"/><circle cx="61" cy="59" r="4" fill="#b91c1c"/><path d="M74 44 L96 58" stroke="#374151" stroke-width="7" stroke-linecap="round"/><path d="M96 58 V34" stroke="#9ca3af" stroke-width="4"/><circle cx="96" cy="28" r="7" fill="none" stroke="#facc15" stroke-width="3"/><circle cx="61" cy="26" r="13" fill="#f3f4f6" stroke="#6b7280" stroke-width="2"/><path d="M48 22 L61 4 L74 22Z" fill="#111827" stroke="#d1d5db" stroke-width="1.6"/><circle cx="56" cy="27" r="2.4" fill="#111827"/><circle cx="66" cy="27" r="2.4" fill="#111827"/></svg>`,
  enemy_chief_judge: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M38 82 L46 34 L76 34 L84 82Z" fill="#1c1917" stroke="#e7e5e4" stroke-width="2.2"/><rect x="50" y="44" width="22" height="30" fill="#fafaf9"/><path d="M54 51 H68 M54 58 H68 M54 65 H62" stroke="#44403c" stroke-width="2.4"/><rect x="59" y="66" width="7" height="7" fill="#b91c1c"/><path d="M76 40 L100 24" stroke="#57534e" stroke-width="7" stroke-linecap="round"/><rect x="94" y="10" width="20" height="15" rx="3" fill="#292524" stroke="#facc15" stroke-width="2.2"/><path d="M46 42 L26 56" stroke="#44403c" stroke-width="7" stroke-linecap="round"/><circle cx="61" cy="23" r="14" fill="#e7e5e4" stroke="#a8a29e" stroke-width="2"/><path d="M47 18 Q61 4 75 18 L75 11 Q61 0 47 11Z" fill="#f5f5f4" stroke="#a8a29e"/><circle cx="55" cy="24" r="2.6" fill="#1c1917"/><circle cx="67" cy="24" r="2.6" fill="#1c1917"/><path d="M54 32 H68" stroke="#7f1d1d" stroke-width="2.4"/></svg>`,
  enemy_eligos: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L49 36 L73 36 L80 82Z" fill="#312e81" stroke="#e0e7ff" stroke-width="2.2"/><path d="M49 44 L73 62 M73 44 L49 62" stroke="#818cf8" stroke-width="3"/><path d="M73 42 L102 16" stroke="#eef2ff" stroke-width="4.4" stroke-linecap="round"/><polygon points="102,4 110,18 96,20" fill="#ffffff" stroke="#a5b4fc"/><path d="M49 46 L28 60" stroke="#4338ca" stroke-width="7" stroke-linecap="round"/><rect x="16" y="56" width="14" height="18" fill="#f8fafc" stroke="#a5b4fc"/><path d="M19 62 H27 M19 67 H25" stroke="#475569" stroke-width="2"/><circle cx="61" cy="25" r="13" fill="#eef2ff" stroke="#818cf8" stroke-width="2"/><path d="M48 20 Q61 6 74 20 L70 10 Q61 2 52 10Z" fill="#1e1b4b"/><circle cx="56" cy="26" r="2.6" fill="#312e81"/><circle cx="66" cy="26" r="2.6" fill="#312e81"/><polygon points="61,52 68,60 61,69 54,60" fill="#facc15"/></svg>`,
  boss_bael: `
    <svg viewBox="0 0 132 98" xmlns="http://www.w3.org/2000/svg"><ellipse cx="66" cy="92" rx="52" ry="6" fill="#000" opacity="0.5"/><rect x="14" y="6" width="104" height="84" rx="8" fill="#1c1917" fill-opacity="0.55" stroke="#d6d3d1" stroke-width="2.4"/><path d="M24 22 H108 M24 38 H108 M24 54 H108 M24 70 H108" stroke="#a8a29e" stroke-width="2" opacity="0.6"/><path d="M46 92 L53 36 L79 36 L86 92Z" fill="#111827" stroke="#e5e7eb" stroke-width="2.4"/><rect x="56" y="46" width="20" height="30" fill="#f9fafb"/><path d="M60 53 H72 M60 60 H72 M60 67 H68" stroke="#374151" stroke-width="2.4"/><rect x="62" y="68" width="8" height="8" fill="#b91c1c"/><path d="M79 44 L108 24" stroke="#4b5563" stroke-width="8" stroke-linecap="round"/><rect x="102" y="8" width="22" height="17" rx="3" fill="#292524" stroke="#facc15" stroke-width="2.4"/><path d="M53 46 L30 62" stroke="#1f2937" stroke-width="8" stroke-linecap="round"/><circle cx="66" cy="24" r="15" fill="#f3f4f6" stroke="#9ca3af" stroke-width="2.2"/><path d="M51 18 L66 0 L81 18Z" fill="#111827" stroke="#d1d5db" stroke-width="1.8"/><circle cx="60" cy="25" r="3" fill="#b91c1c"/><circle cx="72" cy="25" r="3" fill="#b91c1c"/><path d="M58 34 H74" stroke="#111827" stroke-width="2.6"/></svg>`,
  enemy_nameless_swarm: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><g fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.8"><path d="M18 80 L24 48 L38 48 L44 80Z"/><path d="M46 82 L52 40 L70 40 L76 82Z"/><path d="M76 80 L82 48 L96 48 L102 80Z"/></g><circle cx="31" cy="40" r="9" fill="#ffffff" stroke="#94a3b8"/><circle cx="61" cy="31" r="11" fill="#ffffff" stroke="#94a3b8" stroke-width="2"/><circle cx="89" cy="40" r="9" fill="#ffffff" stroke="#94a3b8"/><g fill="#475569"><circle cx="28" cy="40" r="2"/><circle cx="34" cy="40" r="2"/><circle cx="57" cy="31" r="2.4"/><circle cx="65" cy="31" r="2.4"/><circle cx="86" cy="40" r="2"/><circle cx="92" cy="40" r="2"/></g><path d="M52 52 L30 62 M70 52 L92 62" stroke="#e2e8f0" stroke-width="6" stroke-linecap="round"/></svg>`,
  enemy_memory_shadow: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L48 38 L74 38 L80 82Z" fill="#e2e8f0" fill-opacity="0.75" stroke="#facc15" stroke-width="2"/><path d="M74 44 L98 22" stroke="#fef9c3" stroke-width="4.4" stroke-linecap="round"/><polygon points="98,10 106,24 92,26" fill="#ffffff" stroke="#facc15"/><path d="M48 48 L28 62" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round"/><circle cx="61" cy="27" r="13" fill="#ffffff" stroke="#facc15" stroke-width="2"/><path d="M48 22 Q61 8 74 22 L74 14 Q61 3 48 14Z" fill="#fde68a"/><circle cx="56" cy="28" r="2.6" fill="#92400e"/><circle cx="66" cy="28" r="2.6" fill="#92400e"/><polygon points="61,50 70,60 61,72 52,60" fill="#facc15"/><circle cx="30" cy="18" r="3" fill="#fde68a"/><circle cx="94" cy="12" r="2.6" fill="#fde68a"/></svg>`,
  enemy_corridor_keeper: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><rect x="14" y="8" width="12" height="74" fill="#e2e8f0" stroke="#facc15" stroke-width="2"/><rect x="94" y="8" width="12" height="74" fill="#e2e8f0" stroke="#facc15" stroke-width="2"/><path d="M20 8 Q60 30 100 8" stroke="#facc15" stroke-width="3.4" fill="none"/><path d="M42 82 L48 38 L74 38 L80 82Z" fill="#f1f5f9" stroke="#d4af37" stroke-width="2.2"/><path d="M74 46 L98 62" stroke="#cbd5e1" stroke-width="8" stroke-linecap="round"/><path d="M98 62 V28" stroke="#facc15" stroke-width="4.4"/><polygon points="98,14 106,28 90,28" fill="#fef9c3" stroke="#d4af37"/><circle cx="61" cy="27" r="13" fill="#ffffff" stroke="#d4af37" stroke-width="2"/><rect x="51" y="24" width="20" height="5" fill="#92400e"/><polygon points="61,50 70,60 61,72 52,60" fill="#facc15"/></svg>`,
  enemy_accumulation_machine: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><circle cx="60" cy="44" r="26" fill="#f8fafc" stroke="#d4af37" stroke-width="2.6"/><circle cx="60" cy="44" r="15" fill="#fef9c3" stroke="#facc15" stroke-width="2.4"/><circle cx="60" cy="44" r="6" fill="#f59e0b"/><g fill="#ffffff" stroke="#d4af37" stroke-width="1.8"><polygon points="60,4 68,16 52,16"/><polygon points="60,84 68,72 52,72"/><polygon points="20,44 32,36 32,52"/><polygon points="100,44 88,36 88,52"/><polygon points="32,16 44,22 36,32"/><polygon points="88,16 76,22 84,32"/></g><path d="M44 68 L36 82 M76 68 L84 82" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/></svg>`,
  enemy_crystal_guardian: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M36 82 L42 34 L60 20 L78 34 L84 82Z" fill="#e0f2fe" fill-opacity="0.8" stroke="#7dd3fc" stroke-width="2.4"/><path d="M60 20 V82 M42 50 H78 M48 34 L60 50 L72 34" stroke="#bae6fd" stroke-width="2.6" fill="none"/><path d="M42 44 L20 58 M78 44 L100 58" stroke="#bae6fd" stroke-width="8" stroke-linecap="round"/><polygon points="14,50 26,52 20,68" fill="#e0f2fe" stroke="#7dd3fc"/><polygon points="106,50 94,52 100,68" fill="#e0f2fe" stroke="#7dd3fc"/><circle cx="54" cy="40" r="3" fill="#0369a1"/><circle cx="66" cy="40" r="3" fill="#0369a1"/><polygon points="60,58 68,67 60,77 52,67" fill="#38bdf8"/></svg>`,
  enemy_tower_keeper: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M40 82 L47 34 L75 34 L82 82Z" fill="#fefce8" stroke="#d4af37" stroke-width="2.2"/><polygon points="61,44 74,58 61,76 48,58" fill="#fef9c3" stroke="#facc15" stroke-width="2"/><circle cx="61" cy="60" r="6" fill="#f59e0b"/><path d="M75 42 L100 28" stroke="#e7e5e4" stroke-width="7" stroke-linecap="round"/><circle cx="104" cy="24" r="9" fill="#ffffff" stroke="#facc15" stroke-width="3"/><path d="M47 44 L26 58" stroke="#e7e5e4" stroke-width="7" stroke-linecap="round"/><circle cx="61" cy="23" r="14" fill="#ffffff" stroke="#d4af37" stroke-width="2"/><path d="M47 18 L54 4 L61 14 L68 4 L75 18Z" fill="#facc15" stroke="#d4af37"/><circle cx="55" cy="24" r="2.6" fill="#92400e"/><circle cx="67" cy="24" r="2.6" fill="#92400e"/></svg>`,
  enemy_return_apostle: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L48 38 L74 38 L80 82Z" fill="#fafaf9" stroke="#d6d3d1" stroke-width="2"/><rect x="52" y="46" width="18" height="24" fill="#ffffff" stroke="#d4af37" stroke-width="2"/><path d="M56 52 H66 M56 59 H66 M56 66 H62" stroke="#a8a29e" stroke-width="2.2"/><path d="M74 44 L96 34" stroke="#e7e5e4" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="30" r="7" fill="#fef9c3" stroke="#facc15" stroke-width="2.6"/><path d="M48 46 L28 58" stroke="#e7e5e4" stroke-width="7" stroke-linecap="round"/><circle cx="61" cy="27" r="13" fill="#ffffff" stroke="#d6d3d1" stroke-width="2"/><ellipse cx="61" cy="12" rx="14" ry="4.4" fill="none" stroke="#facc15" stroke-width="3"/><circle cx="56" cy="28" r="2.4" fill="#57534e"/><circle cx="66" cy="28" r="2.4" fill="#57534e"/></svg>`,
  enemy_record_keeper: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M42 82 L48 38 L74 38 L80 82Z" fill="#f5f5f4" stroke="#a8a29e" stroke-width="2"/><rect x="20" y="26" width="18" height="48" fill="#e7e5e4" stroke="#a8a29e"/><rect x="82" y="26" width="18" height="48" fill="#e7e5e4" stroke="#a8a29e"/><path d="M24 36 H34 M24 46 H34 M24 56 H34 M86 36 H96 M86 46 H96 M86 56 H96" stroke="#78716c" stroke-width="2.4"/><polygon points="61,48 70,59 61,72 52,59" fill="#d6d3d1" stroke="#78716c"/><circle cx="61" cy="27" r="13" fill="#ffffff" stroke="#a8a29e" stroke-width="2"/><circle cx="55" cy="27" r="4.2" fill="none" stroke="#44403c" stroke-width="2"/><circle cx="67" cy="27" r="4.2" fill="none" stroke="#44403c" stroke-width="2"/><path d="M54 36 H68" stroke="#78716c" stroke-width="2.2"/></svg>`,
  enemy_return_priest: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M38 82 L46 34 L76 34 L84 82Z" fill="#fffbeb" stroke="#d4af37" stroke-width="2.2"/><path d="M61 34 V82" stroke="#facc15" stroke-width="3"/><polygon points="61,46 72,58 61,74 50,58" fill="#ffffff" stroke="#d4af37" stroke-width="2"/><circle cx="61" cy="60" r="5" fill="#f59e0b"/><path d="M76 42 L100 56" stroke="#e7e5e4" stroke-width="7" stroke-linecap="round"/><path d="M100 56 V24" stroke="#d4af37" stroke-width="4.4"/><circle cx="100" cy="18" r="8" fill="none" stroke="#facc15" stroke-width="3.4"/><circle cx="61" cy="23" r="14" fill="#ffffff" stroke="#d4af37" stroke-width="2"/><ellipse cx="61" cy="7" rx="15" ry="4.6" fill="none" stroke="#facc15" stroke-width="3.2"/><circle cx="55" cy="24" r="2.6" fill="#92400e"/><circle cx="67" cy="24" r="2.6" fill="#92400e"/></svg>`,
  enemy_throne_guardian: `
    <svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="84" rx="36" ry="5" fill="#000" opacity="0.45"/><path d="M38 82 L46 32 L76 32 L84 82Z" fill="#f8fafc" stroke="#d4af37" stroke-width="2.4"/><polygon points="18,40 38,32 40,76 22,80" fill="#ffffff" stroke="#d4af37" stroke-width="2.2"/><polygon points="29,46 35,56 29,68 23,56" fill="#facc15"/><path d="M76 40 L102 16" stroke="#fef9c3" stroke-width="4.8" stroke-linecap="round"/><polygon points="102,2 111,17 95,19" fill="#ffffff" stroke="#d4af37"/><circle cx="61" cy="21" r="14" fill="#ffffff" stroke="#d4af37" stroke-width="2.2"/><path d="M47 16 L54 2 L61 12 L68 2 L75 16Z" fill="#facc15" stroke="#d4af37"/><rect x="51" y="19" width="20" height="5" fill="#92400e"/><polygon points="61,44 72,56 61,72 50,56" fill="#fef9c3" stroke="#d4af37" stroke-width="2"/></svg>`,
  boss_nameless_king: `
    <svg viewBox="0 0 132 98" xmlns="http://www.w3.org/2000/svg"><ellipse cx="66" cy="92" rx="52" ry="6" fill="#000" opacity="0.5"/><path d="M30 92 L38 34 L54 22 L78 22 L94 34 L102 92Z" fill="#f8fafc" fill-opacity="0.92" stroke="#d4af37" stroke-width="2.6"/><path d="M38 34 L24 92 M94 34 L108 92" stroke="#e2e8f0" stroke-width="4"/><rect x="52" y="42" width="28" height="38" fill="#ffffff" stroke="#d4af37" stroke-width="2.2"/><path d="M57 50 H75 M57 58 H75 M57 66 H70" stroke="#a8a29e" stroke-width="2.6"/><polygon points="66,70 72,76 66,83 60,76" fill="#facc15"/><path d="M84 40 L112 18" stroke="#fef9c3" stroke-width="5" stroke-linecap="round"/><polygon points="112,2 121,19 104,21" fill="#ffffff" stroke="#d4af37" stroke-width="2"/><path d="M48 42 L24 60" stroke="#e2e8f0" stroke-width="8" stroke-linecap="round"/><circle cx="66" cy="20" r="16" fill="#ffffff" stroke="#d4af37" stroke-width="2.4"/><path d="M50 14 L58 -2 L66 10 L74 -2 L82 14Z" fill="#facc15" stroke="#d4af37" stroke-width="2"/><circle cx="60" cy="21" r="3" fill="#92400e"/><circle cx="72" cy="21" r="3" fill="#92400e"/><path d="M59 30 Q66 34 73 30" stroke="#92400e" stroke-width="2.4" fill="none"/><g fill="#fde68a"><circle cx="22" cy="20" r="3.4"/><circle cx="110" cy="34" r="3"/><circle cx="16" cy="52" r="2.6"/><circle cx="118" cy="64" r="2.6"/></g></svg>`,
  slot_weapon: `
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 26 L12 20" stroke="#b45309" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M9 17 L15 23" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round"/>
      <polygon points="12,18 25,5 27,7 14,20" fill="#e2e8f0" stroke="#38bdf8" stroke-width="1.2"/>
    </svg>`,
  slot_head: `
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <path d="M7 22 C7 11 11 7 16 7 C21 7 25 11 25 22 L21 25 H11 Z" fill="#475569" stroke="#93c5fd" stroke-width="1.5"/>
      <rect x="11" y="15" width="10" height="3" fill="#38bdf8"/>
      <path d="M16 4 L19 9 H13 Z" fill="#fbbf24"/>
    </svg>`,
  slot_body: `
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <polygon points="8,7 12,7 16,10 20,7 24,7 27,13 23,16 22,26 10,26 9,16 5,13" fill="#334155" stroke="#fb923c" stroke-width="1.5"/>
      <polygon points="16,12 20,17 16,22 12,17" fill="#f97316" opacity="0.85"/>
    </svg>`,
  slot_legs: `
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <polygon points="8,6 15,6 14,24 6,24" fill="#475569" stroke="#38bdf8" stroke-width="1.4"/>
      <polygon points="17,6 24,6 26,24 18,24" fill="#475569" stroke="#38bdf8" stroke-width="1.4"/>
      <line x1="8" y1="15" x2="15" y2="15" stroke="#fbbf24" stroke-width="1.6"/>
      <line x1="17" y1="15" x2="24" y2="15" stroke="#fbbf24" stroke-width="1.6"/>
    </svg>`,
  slot_accessory: `
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="18" r="8" fill="none" stroke="#fbbf24" stroke-width="2.6"/>
      <polygon points="16,4 21,10 16,15 11,10" fill="#c084fc" stroke="#f5d0fe" stroke-width="1.2"/>
    </svg>`,

  con_potion: `
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <rect x="13" y="4" width="6" height="4" fill="#d97706"/>
      <path d="M13 8 H19 L25 18 C26 23 23 27 16 27 C9 27 6 23 7 18 Z" fill="#14532d" stroke="#86efac" stroke-width="1.5"/>
      <path d="M9 19 H23 C23 23 21 25 16 25 C11 25 9 23 9 19 Z" fill="#22c55e"/>
      <circle cx="13" cy="21" r="1.5" fill="#dcfce7"/>
    </svg>`,
  con_mana_potion: `
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <rect x="13" y="4" width="6" height="4" fill="#94a3b8"/>
      <polygon points="13,8 19,8 25,18 16,28 7,18" fill="#1e3a8a" stroke="#93c5fd" stroke-width="1.5"/>
      <polygon points="10,18 22,18 16,26" fill="#38bdf8"/>
      <circle cx="16" cy="16" r="2" fill="#e0f2fe"/>
    </svg>`,
  con_antidote: `
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="10" width="16" height="16" rx="4" fill="#065f46" stroke="#6ee7b7" stroke-width="1.5"/>
      <rect x="10" y="6" width="12" height="5" rx="1" fill="#f59e0b"/>
      <path d="M16 14 V22 M12 18 H20" stroke="#a7f3d0" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`,
  con_flash_bomb: `
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="17" r="9" fill="#334155" stroke="#fde047" stroke-width="1.8"/>
      <polygon points="16,10 18,15 23,17 18,19 16,24 14,19 9,17 14,15" fill="#facc15"/>
      <path d="M16 8 L20 4" stroke="#fb923c" stroke-width="2" stroke-linecap="round"/>
      <circle cx="21" cy="4" r="2" fill="#fef08a"/>
    </svg>`,
  con_armor_acid: `
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <rect x="13" y="4" width="6" height="4" fill="#64748b"/>
      <path d="M13 8 H19 L24 17 V25 H8 V17 Z" fill="#4c1d95" stroke="#d8b4fe" stroke-width="1.5"/>
      <rect x="10" y="18" width="12" height="6" fill="#a855f7"/>
      <circle cx="14" cy="21" r="1.5" fill="#bef264"/>
      <circle cx="19" cy="20" r="1.2" fill="#bef264"/>
    </svg>`,
  con_power_dust: `
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <path d="M10 11 L16 6 L22 11 L25 25 H7 Z" fill="#7f1d1d" stroke="#fca5a5" stroke-width="1.5"/>
      <polygon points="16,12 20,20 12,20" fill="#f97316"/>
      <circle cx="11" cy="8" r="1.5" fill="#fde047"/>
      <circle cx="23" cy="9" r="1.5" fill="#f87171"/>
    </svg>`,
};

// D-04：属性へ埋め込む値はすべてエスケープする（セーブ由来の値が混ざっても壊れないように）。
function escAttr(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderVisualSlot(assetKey, extraClass = "") {
  const svg = SVG_LIBRARY[assetKey] || SVG_LIBRARY.blank_sigil;
  return `<div class="visual-slot ${escAttr(extraClass)}" data-asset="${escAttr(assetKey)}">${svg}</div>`;
}

// アイテム絵（WebPスプライト）。読み込めない場合は下のSVG表示がそのまま残る。
// 画像がある間はフォールバックSVGを隠す。隠さないと透明部分から旧アイコンが透けて見える。
export function renderItemSprite(iconPath, fallbackKey = "blank_sigil", extraClass = "vs-icon", alt = "") {
  if (!iconPath) return renderVisualSlot(fallbackKey, extraClass);
  return `<span class="item-sprite ${escAttr(extraClass)}">${renderVisualSlot(fallbackKey, "item-sprite-fallback")}<img src="${escAttr(iconPath)}" alt="${escAttr(alt)}" loading="lazy" onload="this.previousElementSibling.style.display='none'" onerror="this.remove()"></span>`;
}

// ============================================================================
// 戦闘フィールド背景（多層SVG風景）
// 敵が大地に立っていることが分かるよう、空・遠景・中景・地面を重ねる。
// ============================================================================

export function battleBackgroundIdFor(mapId, enemy = null) {
  if (mapId === "exp_halphas_citadel" || enemy?.asset === "boss_halphas") {
    return "bg_halphas_citadel";
  }
  if (["exp_salt_wharf","exp_sunken_ship","exp_salt_tower","exp_fog_breakwater","exp_undersea_engine"].includes(mapId) || enemy?.asset === "boss_forneus") return "bg_rain_battlefield";
  if (["exp_spore_path","exp_fallen_village","exp_poison_swamp","exp_mycelium_corridor","exp_great_tree_heart"].includes(mapId) || enemy?.asset === "boss_buer") return "bg_poison_forest";
  if (["exp_caravan_road","exp_buried_canal","exp_glass_dunes","exp_mirage_market","exp_solar_temple"].includes(mapId) || enemy?.asset === "boss_gaap") return "bg_crimson_arena";
  if (["exp_frozen_gate","exp_still_market","exp_frozen_library","exp_palace_corridor","exp_frozen_throne"].includes(mapId) || enemy?.asset === "boss_gremory") return "bg_silver_forge";
  if (["exp_lift_tower","exp_wind_deck","exp_engine_wing","exp_cloud_battery","exp_command_dome"].includes(mapId) || enemy?.asset === "boss_andras") return "bg_frozen_capital";
  if (["exp_pit_village","exp_mining_rail","exp_lava_ferry","exp_deep_altar","exp_earth_core"].includes(mapId) || enemy?.asset === "boss_asmodeus") return "bg_hero_tomb";
  if (["exp_sleep_corridor","exp_mirror_hall","exp_inverted_town","exp_dream_theater","exp_blank_bedroom"].includes(mapId) || enemy?.asset === "boss_belial") return "bg_golden_court";
  if (["exp_office_plaza","exp_registry_archive","exp_peel_workshop","exp_judgment_hall","exp_director_office"].includes(mapId) || enemy?.asset === "boss_bael") return "bg_geometry_gate";
  if (["exp_name_corridor","exp_accumulation_tower","exp_return_hall","exp_throne_stairs","exp_blank_throne"].includes(mapId) || enemy?.asset === "boss_nameless_king") return "bg_blank_throne";
  if (mapId === "exp_fortress_outer" || mapId === "exp_supply_road") return "bg_fortress_outer";
  return "bg_wasteland";
}

function gearGroup(cx, cy, r, teeth, cls, fill, opacity) {
  const toothRects = Array.from({ length: teeth }, (_, i) => {
    const a = (360 / teeth) * i;
    return `<rect x="${cx - r * 0.14}" y="${cy - r * 1.18}" width="${r * 0.28}" height="${r * 0.34}" fill="${fill}" transform="rotate(${a} ${cx} ${cy})"/>`;
  }).join("");
  return `<g class="${cls}" opacity="${opacity}">${toothRects}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.62}" fill="#17100d"/><circle cx="${cx}" cy="${cy}" r="${r * 0.2}" fill="${fill}"/></g>`;
}

const BATTLE_BACKGROUNDS = {
  bg_wasteland: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgw_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3b1d24"/><stop offset="0.45" stop-color="#8a3b26"/>
          <stop offset="0.72" stop-color="#c96a35"/><stop offset="1" stop-color="#5c2d1e"/>
        </linearGradient>
        <linearGradient id="bgw_ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7a4a2c"/><stop offset="0.35" stop-color="#5b3822"/><stop offset="1" stop-color="#2c1c12"/>
        </linearGradient>
        <radialGradient id="bgw_sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stop-color="#ffe9b0"/><stop offset="0.55" stop-color="#f5a742"/><stop offset="1" stop-color="#f5a742" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgw_sky)"/>
      <circle cx="880" cy="215" r="150" fill="url(#bgw_sun)" opacity="0.8"/>
      <circle cx="880" cy="215" r="52" fill="#ffd98a" opacity="0.9"/>
      <g fill="#4a2326" opacity="0.75">
        <ellipse cx="180" cy="92" rx="190" ry="24"/><ellipse cx="330" cy="70" rx="140" ry="18"/>
        <ellipse cx="700" cy="60" rx="220" ry="20"/><ellipse cx="1060" cy="110" rx="180" ry="22"/>
      </g>
      <g fill="#2e1a20">
        <path d="M0 330 L150 250 L300 318 L430 262 L600 330 L760 275 L930 330 L1200 285 L1200 380 L0 380 Z" opacity="0.55"/>
      </g>
      <g fill="#241419">
        <rect x="500" y="150" width="54" height="190"/><rect x="560" y="110" width="70" height="230"/>
        <rect x="636" y="170" width="46" height="170"/><rect x="545" y="88" width="14" height="42"/>
        <polygon points="560,110 630,110 612,78 578,78"/>
        <rect x="452" y="250" width="280" height="92"/>
        <rect x="470" y="225" width="34" height="60"/><rect x="688" y="225" width="34" height="60"/>
      </g>
      <g fill="#ffb35c">
        <rect x="578" y="150" width="8" height="12"/><rect x="598" y="190" width="8" height="12"/>
        <rect x="516" y="205" width="7" height="10"/><rect x="652" y="230" width="7" height="10"/>
        <rect x="585" y="270" width="26" height="8" opacity="0.85"/>
      </g>
      <g stroke="#1d1216" stroke-width="10" stroke-linecap="round">
        <path d="M90 380 L210 255"/><path d="M210 255 L300 380"/><path d="M130 330 L265 330"/>
        <path d="M1010 382 L1085 268"/><path d="M1085 268 L1155 382"/><path d="M1035 332 L1135 332"/>
      </g>
      <g fill="#382016">
        <polygon points="0,392 120,340 245,392"/><polygon points="930,392 1060,335 1200,392"/>
        <polygon points="250,398 345,362 430,398"/><polygon points="760,398 850,360 945,398"/>
      </g>
      <polygon points="0,382 1200,382 1200,520 0,520" fill="url(#bgw_ground)"/>
      <g stroke="#2a1a10" stroke-width="3" opacity="0.65">
        <path d="M600 386 L-80 520"/><path d="M600 386 L210 520"/><path d="M600 386 L470 520"/>
        <path d="M600 386 L730 520"/><path d="M600 386 L990 520"/><path d="M600 386 L1280 520"/>
        <path d="M0 414 H1200"/><path d="M0 452 H1200"/><path d="M0 492 H1200"/>
      </g>
      <g fill="#c98d54">
        <circle class="bg-dust" cx="220" cy="420" r="4" opacity="0.55"/>
        <circle class="bg-dust bg-dust-b" cx="520" cy="452" r="5" opacity="0.45"/>
        <circle class="bg-dust bg-dust-c" cx="860" cy="428" r="4" opacity="0.5"/>
        <circle class="bg-dust bg-dust-b" cx="1040" cy="468" r="6" opacity="0.4"/>
      </g>
    </svg>`,

  bg_fortress_outer: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgf_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#141a24"/><stop offset="0.6" stop-color="#2b3038"/><stop offset="1" stop-color="#3a332b"/>
        </linearGradient>
        <linearGradient id="bgf_deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4b4a45"/><stop offset="0.4" stop-color="#35342f"/><stop offset="1" stop-color="#191917"/>
        </linearGradient>
        <linearGradient id="bgf_wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3d4149"/><stop offset="1" stop-color="#20232a"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgf_sky)"/>
      <g fill="#0f131b" opacity="0.8">
        <ellipse cx="240" cy="70" rx="280" ry="34"/><ellipse cx="820" cy="48" rx="330" ry="30"/>
        <ellipse cx="1120" cy="105" rx="220" ry="26"/>
      </g>
      <polygon class="bg-searchlight" points="150,205 760,60 820,96 210,238" fill="#ffe9a8" opacity="0.16"/>
      <polygon class="bg-searchlight bg-searchlight-b" points="1050,190 430,52 372,88 990,224" fill="#ffe9a8" opacity="0.13"/>
      <g fill="url(#bgf_wall)">
        <rect x="0" y="252" width="1200" height="138"/>
        <rect x="70" y="170" width="110" height="220"/><rect x="1020" y="170" width="110" height="220"/>
        <rect x="520" y="205" width="160" height="185"/>
      </g>
      <g fill="#171a20">
        ${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 100 + 18}" y="252" width="42" height="26"/>`).join("")}
        <rect x="92" y="196" width="66" height="18"/><rect x="1042" y="196" width="66" height="18"/>
        <rect x="560" y="238" width="80" height="20"/>
      </g>
      <g fill="#111318">
        <polygon points="150,205 330,168 338,184 168,228"/>
        <polygon points="1050,205 870,168 862,184 1032,228"/>
        <polygon points="600,225 760,196 766,214 612,246"/>
      </g>
      <g fill="#ffd27a">
        <circle cx="125" cy="205" r="7"/><circle cx="1075" cy="205" r="7"/>
        <rect x="300" y="300" width="10" height="14"/><rect x="880" y="300" width="10" height="14"/>
        <rect x="592" y="300" width="16" height="10"/>
      </g>
      <g stroke="#14161b" stroke-width="5" opacity="0.8">
        <path d="M0 322 H1200"/><path d="M0 356 H1200"/>
        ${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 100} 278 V390"/>`).join("")}
      </g>
      <polygon points="0,388 1200,388 1200,520 0,520" fill="url(#bgf_deck)"/>
      <g stroke="#171713" stroke-width="4">
        <path d="M600 392 L-60 520"/><path d="M600 392 L240 520"/><path d="M600 392 L480 520"/>
        <path d="M600 392 L720 520"/><path d="M600 392 L960 520"/><path d="M600 392 L1260 520"/>
        <path d="M0 420 H1200"/><path d="M0 458 H1200"/><path d="M0 496 H1200"/>
      </g>
      <g fill="#8f8a7c">
        ${Array.from({ length: 24 }, (_, i) => `<circle cx="${40 + i * 49}" cy="438" r="3.4"/><circle cx="${64 + i * 49}" cy="478" r="3.8"/>`).join("")}
      </g>
      <rect x="0" y="384" width="1200" height="7" fill="#0f0f0e"/>
    </svg>`,

  bg_halphas_citadel: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <radialGradient id="bgh_core" cx="0.5" cy="0.42" r="0.62">
          <stop offset="0" stop-color="#7c2418"/><stop offset="0.45" stop-color="#3d1712"/><stop offset="1" stop-color="#120d0e"/>
        </radialGradient>
        <linearGradient id="bgh_floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4a3325"/><stop offset="0.4" stop-color="#2e211a"/><stop offset="1" stop-color="#140f0d"/>
        </linearGradient>
        <radialGradient id="bgh_furnace" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stop-color="#ffe08a"/><stop offset="0.35" stop-color="#f06423"/>
          <stop offset="0.75" stop-color="#8f1d12" stop-opacity="0.75"/><stop offset="1" stop-color="#8f1d12" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgh_core)"/>
      ${gearGroup(215, 165, 118, 12, "bg-gear", "#2c211b", 0.95)}
      ${gearGroup(985, 150, 138, 14, "bg-gear bg-gear-rev", "#2a1d18", 0.95)}
      ${gearGroup(600, 105, 82, 10, "bg-gear bg-gear-slow", "#241913", 0.9)}
      ${gearGroup(420, 250, 58, 10, "bg-gear bg-gear-rev", "#201612", 0.85)}
      ${gearGroup(800, 258, 64, 10, "bg-gear", "#201612", 0.85)}
      <circle cx="600" cy="245" r="190" fill="url(#bgh_furnace)" opacity="0.72"/>
      <g fill="#1c1210">
        <rect x="548" y="150" width="104" height="240"/>
        <polygon points="520,150 680,150 640,104 560,104"/>
        <rect x="80" y="290" width="1040" height="102"/>
      </g>
      <g fill="#ff9a3c">
        <rect x="578" y="205" width="44" height="92" opacity="0.9"/>
        <rect x="588" y="188" width="24" height="18"/>
      </g>
      <g stroke="#0f0a09" stroke-width="12" stroke-linecap="round">
        <path d="M40 392 L240 210"/><path d="M240 210 L360 392"/>
        <path d="M1160 392 L960 210"/><path d="M960 210 L840 392"/>
        <path d="M110 318 H330"/><path d="M870 318 H1090"/>
      </g>
      <polygon points="0,388 1200,388 1200,520 0,520" fill="url(#bgh_floor)"/>
      <g stroke="#120c0a" stroke-width="5">
        <path d="M600 392 L40 520"/><path d="M600 392 L320 520"/><path d="M600 392 L520 520"/>
        <path d="M600 392 L680 520"/><path d="M600 392 L880 520"/><path d="M600 392 L1160 520"/>
        <path d="M0 424 H1200"/><path d="M0 464 H1200"/><path d="M0 500 H1200"/>
      </g>
      <g stroke="#c2542a" stroke-width="3" opacity="0.75">
        <path d="M250 452 L420 440 L520 458"/><path d="M700 446 L860 434 L980 454"/>
      </g>
      <rect x="0" y="384" width="1200" height="8" fill="#0d0908"/>
    </svg>`,
  bg_salt_port: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgp_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#0b2536"/><stop offset="0.55" stop-color="#164e63"/><stop offset="1" stop-color="#3f6212" stop-opacity="0.55"/>
        </linearGradient>
        <linearGradient id="bgp_sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#155e75"/><stop offset="1" stop-color="#082f49"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgp_sky)"/>
      <circle cx="985" cy="88" r="42" fill="#e0f2fe" opacity="0.75"/>
      <g fill="#0f2a3a">
        <polygon points="60,392 150,210 210,392"/><rect x="132" y="150" width="34" height="90"/>
        <polygon points="880,392 960,190 1040,392"/><rect x="942" y="128" width="36" height="84"/>
        <rect x="300" y="300" width="180" height="92"/><rect x="720" y="316" width="160" height="76"/>
      </g>
      <g stroke="#67e8f9" stroke-width="3" opacity="0.55">
        <path d="M149 150 L330 210 M960 128 L760 200"/>
      </g>
      <g fill="#facc15"><circle cx="149" cy="146" r="7"/><circle cx="960" cy="124" r="7"/></g>
      <rect x="0" y="392" width="1200" height="128" fill="url(#bgp_sea)"/>
      <g stroke="#a5f3fc" stroke-width="3" opacity="0.5" fill="none">
        <path d="M40 428 Q140 414 240 428 T440 428 T640 428 T840 428 T1040 428"/>
        <path d="M0 466 Q120 452 240 466 T480 466 T720 466 T960 466 T1200 466"/>
        <path d="M60 498 Q180 486 300 498 T540 498 T780 498 T1020 498"/>
      </g>
      <g fill="#e0f2fe" opacity="0.28">
        <ellipse cx="260" cy="350" rx="280" ry="34"/><ellipse cx="900" cy="322" rx="320" ry="38"/>
        <ellipse cx="600" cy="386" rx="420" ry="30"/>
      </g>
      <rect x="0" y="384" width="1200" height="8" fill="#082f49"/>
    </svg>`,
  bg_poison_forest: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgf_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#0c1a08"/><stop offset="0.55" stop-color="#1a2e05"/><stop offset="1" stop-color="#365314"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgf_sky)"/>
      <circle cx="600" cy="120" r="90" fill="#bef264" opacity="0.14"/>
      <g fill="#111c07">
        <polygon points="80,392 130,120 180,392"/><polygon points="300,392 350,80 400,392"/>
        <polygon points="800,392 850,90 900,392"/><polygon points="1020,392 1070,130 1120,392"/>
      </g>
      <g fill="#1e3a0a">
        <ellipse cx="130" cy="110" rx="120" ry="52"/><ellipse cx="350" cy="70" rx="140" ry="56"/>
        <ellipse cx="850" cy="80" rx="140" ry="56"/><ellipse cx="1070" cy="120" rx="120" ry="52"/>
        <ellipse cx="600" cy="50" rx="220" ry="60"/>
      </g>
      <g fill="#a855f7" opacity="0.55"><circle cx="220" cy="300" r="7"/><circle cx="980" cy="280" r="8"/><circle cx="520" cy="330" r="6"/><circle cx="720" cy="310" r="6"/></g>
      <g fill="#bef264" opacity="0.7"><circle cx="180" cy="200" r="4"/><circle cx="420" cy="170" r="4"/><circle cx="780" cy="190" r="4"/><circle cx="1040" cy="220" r="4"/><circle cx="600" cy="240" r="4"/></g>
      <rect x="0" y="392" width="1200" height="128" fill="#16240a"/>
      <g stroke="#365314" stroke-width="4" fill="none" opacity="0.8">
        <path d="M0 430 Q300 414 600 430 T1200 430"/><path d="M0 472 Q300 456 600 472 T1200 472"/>
      </g>
      <rect x="0" y="384" width="1200" height="8" fill="#0c1a08"/>
    </svg>`,
  bg_mirage_desert: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgd_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7c2d12"/><stop offset="0.5" stop-color="#c2410c"/><stop offset="1" stop-color="#f59e0b"/>
        </linearGradient>
        <radialGradient id="bgd_sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stop-color="#fff7ed"/><stop offset="0.4" stop-color="#fde68a"/><stop offset="1" stop-color="#f97316" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="bgd_sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#d97706"/><stop offset="1" stop-color="#78350f"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgd_sky)"/>
      <circle cx="600" cy="170" r="190" fill="url(#bgd_sun)" opacity="0.9"/>
      <circle cx="600" cy="170" r="64" fill="#fef3c7"/>
      <g fill="#451a03" opacity="0.55">
        <polygon points="120,392 190,250 260,392"/><rect x="168" y="210" width="44" height="70"/>
        <polygon points="930,392 1000,240 1070,392"/><rect x="978" y="200" width="44" height="70"/>
        <rect x="470" y="300" width="260" height="92"/><polygon points="470,300 730,300 660,250 540,250"/>
      </g>
      <g fill="#e0f2fe" opacity="0.22">
        <ellipse cx="300" cy="368" rx="300" ry="26"/><ellipse cx="920" cy="352" rx="280" ry="24"/>
      </g>
      <path d="M0 392 Q300 340 600 386 T1200 380 L1200 520 L0 520 Z" fill="url(#bgd_sand)"/>
      <g stroke="#92400e" stroke-width="4" fill="none" opacity="0.75">
        <path d="M0 436 Q300 414 600 436 T1200 436"/><path d="M0 476 Q300 456 600 476 T1200 476"/>
      </g>
      <g fill="#fef3c7" opacity="0.8"><circle cx="180" cy="452" r="3"/><circle cx="480" cy="486" r="3.4"/><circle cx="820" cy="458" r="3"/><circle cx="1060" cy="492" r="3.4"/></g>
      <rect x="0" y="384" width="1200" height="8" fill="#451a03"/>
    </svg>`,
  bg_frozen_capital: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgc_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#0b1e3a"/><stop offset="0.55" stop-color="#1d4e6e"/><stop offset="1" stop-color="#7fb6c9"/>
        </linearGradient>
        <linearGradient id="bgc_snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#dbeafe"/><stop offset="1" stop-color="#7c9db8"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgc_sky)"/>
      <circle cx="950" cy="110" r="46" fill="#e0f2fe" opacity="0.85"/>
      <g fill="#e0f2fe" opacity="0.7"><circle cx="150" cy="80" r="3"/><circle cx="340" cy="130" r="2.6"/><circle cx="560" cy="70" r="3"/><circle cx="760" cy="150" r="2.6"/><circle cx="1080" cy="200" r="3"/><circle cx="240" cy="210" r="2.4"/><circle cx="660" cy="190" r="2.4"/></g>
      <g fill="#16324f">
        <polygon points="80,392 150,210 220,392"/><rect x="132" y="160" width="36" height="80"/>
        <polygon points="980,392 1050,200 1120,392"/><rect x="1032" y="150" width="36" height="80"/>
        <rect x="430" y="250" width="340" height="142"/><polygon points="430,250 770,250 690,180 510,180"/>
        <rect x="575" y="120" width="50" height="90"/><polygon points="565,120 635,120 600,70"/>
      </g>
      <g fill="#bae6fd" opacity="0.85"><rect x="592" y="150" width="16" height="24"/><rect x="500" y="290" width="14" height="20"/><rect x="686" y="290" width="14" height="20"/><rect x="140" y="280" width="12" height="18"/><rect x="1040" y="275" width="12" height="18"/></g>
      <g stroke="#a5f3fc" stroke-width="4" opacity="0.6" fill="none"><path d="M220 392 L330 300 M980 392 L870 300 M430 250 L340 330 M770 250 L860 330"/></g>
      <path d="M0 392 Q300 360 600 388 T1200 384 L1200 520 L0 520 Z" fill="url(#bgc_snow)"/>
      <g stroke="#93b8cc" stroke-width="4" fill="none" opacity="0.8"><path d="M0 438 Q300 416 600 438 T1200 438"/><path d="M0 478 Q300 458 600 478 T1200 478"/></g>
      <rect x="0" y="384" width="1200" height="8" fill="#0b1e3a"/>
    </svg>`,
  bg_sky_fortress: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgs_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#0b2440"/><stop offset="0.5" stop-color="#2b5a7d"/><stop offset="1" stop-color="#9fc6d8"/>
        </linearGradient>
        <linearGradient id="bgs_deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#5b6b7a"/><stop offset="1" stop-color="#26313d"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgs_sky)"/>
      <circle cx="180" cy="100" r="42" fill="#fef9c3" opacity="0.85"/>
      <g fill="#e0f2fe" opacity="0.75">
        <ellipse cx="300" cy="150" rx="130" ry="26"/><ellipse cx="860" cy="120" rx="160" ry="30"/>
        <ellipse cx="620" cy="200" rx="110" ry="22"/><ellipse cx="1080" cy="230" rx="120" ry="24"/>
      </g>
      <g fill="#16324f">
        <rect x="520" y="120" width="160" height="272"/><polygon points="520,120 680,120 600,52"/>
        <rect x="592" y="20" width="16" height="52"/><circle cx="600" cy="16" r="9" fill="#f87171"/>
        <rect x="150" y="250" width="90" height="142"/><polygon points="150,250 240,250 195,196"/>
        <rect x="960" y="250" width="90" height="142"/><polygon points="960,250 1050,250 1005,196"/>
      </g>
      <g fill="#bae6fd" opacity="0.9"><rect x="586" y="170" width="28" height="40"/><rect x="556" y="250" width="18" height="26"/><rect x="626" y="250" width="18" height="26"/><rect x="186" y="300" width="16" height="22"/><rect x="996" y="300" width="16" height="22"/></g>
      <g stroke="#a5f3fc" stroke-width="4" fill="none" opacity="0.55"><path d="M60 300 Q300 268 520 296 M680 280 Q920 250 1140 282 M120 350 Q420 322 700 348"/></g>
      <path d="M0 392 L1200 392 L1200 520 L0 520 Z" fill="url(#bgs_deck)"/>
      <g stroke="#93b8cc" stroke-width="4" opacity="0.7"><path d="M0 436 H1200 M0 478 H1200"/></g>
      <g fill="#e0f2fe" opacity="0.8"><ellipse cx="140" cy="398" rx="150" ry="20"/><ellipse cx="1060" cy="398" rx="150" ry="20"/></g>
      <rect x="0" y="384" width="1200" height="8" fill="#0b2440"/>
    </svg>`,
  bg_abyss_pit: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgp_cave" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#120a08"/><stop offset="0.55" stop-color="#2b1610"/><stop offset="1" stop-color="#571f0e"/>
        </linearGradient>
        <linearGradient id="bgp_ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4a2c1c"/><stop offset="1" stop-color="#1c100a"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgp_cave)"/>
      <g fill="#1c100a"><polygon points="0,0 180,0 90,190"/><polygon points="300,0 460,0 380,150"/><polygon points="720,0 900,0 800,200"/><polygon points="1020,0 1200,0 1120,170"/></g>
      <g fill="#241419"><rect x="120" y="180" width="34" height="212"/><rect x="1046" y="180" width="34" height="212"/><rect x="120" y="180" width="960" height="26"/></g>
      <g fill="#fde047" opacity="0.9"><circle cx="300" cy="250" r="7"/><circle cx="600" cy="230" r="8"/><circle cx="900" cy="250" r="7"/></g>
      <g stroke="#f97316" stroke-width="5" fill="none" opacity="0.75"><path d="M0 360 Q300 330 600 358 T1200 352"/><path d="M120 392 Q420 366 760 390 T1200 384"/></g>
      <path d="M0 392 L1200 392 L1200 520 L0 520 Z" fill="url(#bgp_ground)"/>
      <g stroke="#f97316" stroke-width="4" fill="none" opacity="0.85"><path d="M60 452 Q320 430 620 450 T1160 446"/><path d="M180 492 Q520 472 900 490"/></g>
      <g fill="#fb923c" opacity="0.8"><circle cx="240" cy="330" r="4"/><circle cx="520" cy="310" r="3.4"/><circle cx="820" cy="326" r="4"/><circle cx="1020" cy="300" r="3.2"/></g>
      <rect x="0" y="384" width="1200" height="8" fill="#120a08"/>
    </svg>`,
  bg_mirror_dream: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgm_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#171233"/><stop offset="0.55" stop-color="#312e6e"/><stop offset="1" stop-color="#6d6bb0"/>
        </linearGradient>
        <linearGradient id="bgm_floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4b478a"/><stop offset="1" stop-color="#221d4d"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgm_sky)"/>
      <circle cx="960" cy="104" r="44" fill="#e0e7ff" opacity="0.9"/>
      <g fill="#e0e7ff" opacity="0.75"><circle cx="140" cy="80" r="3"/><circle cx="360" cy="130" r="2.6"/><circle cx="580" cy="70" r="3"/><circle cx="760" cy="160" r="2.6"/><circle cx="240" cy="210" r="2.4"/><circle cx="1080" cy="220" r="3"/></g>
      <g fill="#221d4d" stroke="#a5b4fc" stroke-width="3">
        <rect x="120" y="150" width="110" height="242" rx="52"/><rect x="970" y="150" width="110" height="242" rx="52"/>
        <rect x="500" y="110" width="200" height="282" rx="96"/>
      </g>
      <g stroke="#e0e7ff" stroke-width="4" opacity="0.55"><path d="M150 190 L205 270 M1000 190 L1055 270 M545 160 L640 280"/></g>
      <g fill="#312e6e"><polygon points="330,392 380,250 430,392"/><polygon points="770,392 820,250 870,392"/></g>
      <path d="M0 392 L1200 392 L1200 520 L0 520 Z" fill="url(#bgm_floor)"/>
      <g stroke="#a5b4fc" stroke-width="4" opacity="0.6"><path d="M0 438 H1200 M0 478 H1200 M300 392 L180 520 M900 392 L1020 520"/></g>
      <rect x="0" y="384" width="1200" height="8" fill="#171233"/>
    </svg>`,
  bg_registry_office: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="bgr_sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#292524"/><stop offset="0.55" stop-color="#57534e"/><stop offset="1" stop-color="#a8a29e"/></linearGradient><linearGradient id="bgr_floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#78716c"/><stop offset="1" stop-color="#292524"/></linearGradient></defs><rect width="1200" height="520" fill="url(#bgr_sky)"/><g fill="#44403c" stroke="#d6d3d1" stroke-width="3"><rect x="90" y="120" width="150" height="272"/><rect x="960" y="120" width="150" height="272"/><rect x="430" y="70" width="340" height="322"/></g><g fill="#f5f5f4"><rect x="115" y="150" width="100" height="16"/><rect x="115" y="190" width="100" height="16"/><rect x="115" y="230" width="100" height="16"/><rect x="985" y="150" width="100" height="16"/><rect x="985" y="190" width="100" height="16"/><rect x="985" y="230" width="100" height="16"/><rect x="480" y="110" width="240" height="20"/><rect x="480" y="160" width="240" height="20"/><rect x="480" y="210" width="180" height="20"/></g><rect x="580" y="260" width="40" height="40" fill="#b91c1c"/><g fill="#e7e5e4" opacity="0.8"><circle cx="300" cy="110" r="3"/><circle cx="880" cy="90" r="2.6"/><circle cx="360" cy="220" r="2.4"/><circle cx="840" cy="240" r="2.8"/></g><path d="M0 392 L1200 392 L1200 520 L0 520 Z" fill="url(#bgr_floor)"/><g stroke="#d6d3d1" stroke-width="4" opacity="0.55"><path d="M0 438 H1200 M0 478 H1200 M300 392 L180 520 M900 392 L1020 520"/></g><rect x="0" y="384" width="1200" height="8" fill="#1c1917"/></svg>`,
  bg_blank_throne: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="bgt_sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8fafc"/><stop offset="0.55" stop-color="#e2e8f0"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient><linearGradient id="bgt_floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset="1" stop-color="#94a3b8"/></linearGradient></defs><rect width="1200" height="520" fill="url(#bgt_sky)"/><circle cx="600" cy="120" r="64" fill="#ffffff" opacity="0.95"/><circle cx="600" cy="120" r="88" fill="none" stroke="#facc15" stroke-width="5" opacity="0.8"/><g fill="#ffffff" stroke="#d4af37" stroke-width="3"><rect x="130" y="170" width="90" height="222"/><rect x="980" y="170" width="90" height="222"/><polygon points="470,392 530,190 670,190 730,392"/></g><polygon points="600,120 650,190 550,190" fill="#fef9c3" stroke="#d4af37" stroke-width="3"/><g fill="#facc15"><circle cx="300" cy="120" r="4"/><circle cx="900" cy="100" r="3.4"/><circle cx="380" cy="240" r="3"/><circle cx="830" cy="260" r="3.2"/><circle cx="200" cy="300" r="2.6"/><circle cx="1020" cy="320" r="2.6"/></g><path d="M0 392 L1200 392 L1200 520 L0 520 Z" fill="url(#bgt_floor)"/><g stroke="#d4af37" stroke-width="4" opacity="0.6"><path d="M0 438 H1200 M0 478 H1200 M300 392 L180 520 M900 392 L1020 520"/></g><rect x="0" y="384" width="1200" height="8" fill="#cbd5e1"/></svg>`,
  bg_rain_battlefield: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgrb_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#1e293b"/><stop offset="0.55" stop-color="#3f4c5c"/><stop offset="1" stop-color="#6b7a89"/>
        </linearGradient>
        <linearGradient id="bgrb_ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4a4238"/><stop offset="1" stop-color="#211c16"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgrb_sky)"/>
      <circle cx="960" cy="96" r="40" fill="#e2e8f0" opacity="0.55"/>
      <g fill="#2b3442">
        <polygon points="60,392 170,300 280,392"/><polygon points="860,392 980,290 1100,392"/>
        <rect x="430" y="322" width="340" height="70"/>
      </g>
      <g stroke="#111827" stroke-width="7"><path d="M240 392 L262 238 M950 392 L928 228 M600 392 L600 262"/></g>
      <g fill="#7f1d1d" opacity="0.85"><polygon points="262,238 352,258 262,286"/><polygon points="928,228 848,250 928,276"/></g>
      <g fill="#334155"><rect x="120" y="356" width="960" height="14"/><rect x="120" y="356" width="14" height="36"/><rect x="1066" y="356" width="14" height="36"/></g>
      <g stroke="#cbd5e1" stroke-width="2.4" opacity="0.5">
        <path d="M120 60 L96 150 M300 30 L276 120 M480 70 L456 160 M660 26 L636 116 M840 66 L816 156 M1040 36 L1016 126 M200 180 L176 270 M560 190 L536 280 M900 180 L876 270"/>
      </g>
      <g fill="#e2e8f0" opacity="0.22"><ellipse cx="300" cy="360" rx="320" ry="32"/><ellipse cx="900" cy="338" rx="340" ry="36"/><ellipse cx="600" cy="390" rx="460" ry="28"/></g>
      <path d="M0 392 L1200 392 L1200 520 L0 520 Z" fill="url(#bgrb_ground)"/>
      <g stroke="#6b5d4f" stroke-width="4" fill="none" opacity="0.8"><path d="M0 436 Q300 418 600 436 T1200 436"/><path d="M0 478 Q300 460 600 478 T1200 478"/></g>
      <g fill="#94a3b8" opacity="0.5"><ellipse cx="280" cy="452" rx="90" ry="10"/><ellipse cx="820" cy="482" rx="120" ry="12"/></g>
      <rect x="0" y="384" width="1200" height="8" fill="#111827"/>
    </svg>`,
  bg_crimson_arena: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgca_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#2a0a0a"/><stop offset="0.55" stop-color="#5c1410"/><stop offset="1" stop-color="#8a2a16"/>
        </linearGradient>
        <linearGradient id="bgca_floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#6e3a24"/><stop offset="1" stop-color="#2c160c"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgca_sky)"/>
      <circle cx="600" cy="150" r="150" fill="#f97316" opacity="0.22"/>
      <circle cx="600" cy="150" r="58" fill="#fca5a5" opacity="0.8"/>
      <g fill="#1f0d0a">
        <rect x="60" y="220" width="1080" height="172"/>
        <rect x="60" y="196" width="1080" height="26"/>
      </g>
      <g fill="#f59e0b" opacity="0.75">
        <rect x="110" y="252" width="26" height="34"/><rect x="210" y="252" width="26" height="34"/><rect x="310" y="252" width="26" height="34"/>
        <rect x="864" y="252" width="26" height="34"/><rect x="964" y="252" width="26" height="34"/><rect x="1064" y="252" width="26" height="34"/>
        <rect x="110" y="318" width="26" height="34"/><rect x="1064" y="318" width="26" height="34"/>
      </g>
      <g fill="#0f0705"><polygon points="470,392 500,250 700,250 730,392"/><rect x="572" y="150" width="56" height="104"/></g>
      <g stroke="#78716c" stroke-width="5" fill="none" opacity="0.8"><path d="M180 196 Q300 300 240 392 M1020 196 Q900 300 960 392 M600 150 Q520 260 560 392"/></g>
      <g fill="#fb923c" opacity="0.9"><circle cx="240" cy="330" r="5"/><circle cx="960" cy="330" r="5"/><circle cx="420" cy="300" r="4"/><circle cx="790" cy="300" r="4"/></g>
      <path d="M0 392 L1200 392 L1200 520 L0 520 Z" fill="url(#bgca_floor)"/>
      <g stroke="#92400e" stroke-width="4" fill="none" opacity="0.8"><path d="M0 436 Q300 418 600 436 T1200 436"/><path d="M0 478 Q300 460 600 478 T1200 478"/></g>
      <rect x="0" y="384" width="1200" height="8" fill="#1f0d0a"/>
    </svg>`,
  bg_silver_forge: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bgsf_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#17130f"/><stop offset="0.55" stop-color="#3a2c20"/><stop offset="1" stop-color="#6e4526"/>
        </linearGradient>
        <radialGradient id="bgsf_core" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stop-color="#fff7ed"/><stop offset="0.4" stop-color="#fdba74"/><stop offset="0.75" stop-color="#ea580c"/><stop offset="1" stop-color="#ea580c" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="bgsf_floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4a3a2c"/><stop offset="1" stop-color="#1c130c"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bgsf_sky)"/>
      <circle cx="600" cy="230" r="210" fill="url(#bgsf_core)" opacity="0.95"/>
      ${gearGroup(190, 150, 104, 12, "bg-gear", "#241a12", 0.95)}
      ${gearGroup(1010, 140, 122, 14, "bg-gear bg-gear-rev", "#221812", 0.95)}
      <g fill="#1c130c">
        <rect x="430" y="180" width="340" height="212"/>
        <polygon points="430,180 770,180 690,110 510,110"/>
        <rect x="130" y="270" width="110" height="122"/><rect x="960" y="270" width="110" height="122"/>
      </g>
      <g fill="#e7e5e4" opacity="0.9"><rect x="446" y="196" width="308" height="10"/><rect x="446" y="368" width="308" height="10"/></g>
      <circle cx="600" cy="286" r="74" fill="#fff7ed"/>
      <circle cx="600" cy="286" r="74" fill="none" stroke="#d6d3d1" stroke-width="8"/>
      <g stroke="#f97316" stroke-width="7" fill="none" opacity="0.9"><path d="M600 360 L600 392 M470 392 Q540 366 600 388 T730 392"/></g>
      <g fill="#fbbf24" opacity="0.9"><circle cx="330" cy="330" r="4"/><circle cx="880" cy="320" r="4.4"/><circle cx="480" cy="150" r="3.4"/><circle cx="740" cy="140" r="3.4"/></g>
      <path d="M0 392 L1200 392 L1200 520 L0 520 Z" fill="url(#bgsf_floor)"/>
      <g stroke="#f97316" stroke-width="5" fill="none" opacity="0.85"><path d="M60 448 Q360 426 640 446 T1160 442"/><path d="M220 490 Q560 470 980 488"/></g>
      <rect x="0" y="384" width="1200" height="8" fill="#17130f"/>
    </svg>`,
  bg_hero_tomb: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bght_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#14100e"/><stop offset="0.55" stop-color="#2e2620"/><stop offset="1" stop-color="#57493a"/>
        </linearGradient>
        <linearGradient id="bght_ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#40362c"/><stop offset="1" stop-color="#191310"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bght_sky)"/>
      <circle cx="600" cy="110" r="48" fill="#e7e5e4" opacity="0.7"/>
      <g fill="#0f0c0a">
        <rect x="470" y="170" width="260" height="222"/><polygon points="450,170 750,170 600,96"/>
        <rect x="140" y="250" width="90" height="142"/><rect x="970" y="250" width="90" height="142"/>
      </g>
      <g stroke="#78716c" stroke-width="6"><path d="M250 392 L286 196 M330 392 L352 226 M950 392 L914 196 M870 392 L848 226"/></g>
      <g fill="#d6d3d1"><polygon points="286,176 298,206 274,206"/><polygon points="352,208 362,234 342,234"/><polygon points="914,176 926,206 902,206"/><polygon points="848,208 858,234 838,234"/></g>
      <g fill="#241d17">
        <rect x="90" y="318" width="52" height="74" rx="24"/><rect x="380" y="330" width="44" height="62" rx="20"/>
        <rect x="776" y="330" width="44" height="62" rx="20"/><rect x="1058" y="318" width="52" height="74" rx="24"/>
      </g>
      <g fill="#f59e0b" opacity="0.9"><circle cx="300" cy="300" r="6"/><circle cx="900" cy="300" r="6"/><circle cx="600" cy="250" r="7"/></g>
      <g fill="#e7e5e4" opacity="0.18"><ellipse cx="320" cy="372" rx="300" ry="28"/><ellipse cx="900" cy="356" rx="320" ry="30"/></g>
      <path d="M0 392 L1200 392 L1200 520 L0 520 Z" fill="url(#bght_ground)"/>
      <g stroke="#6b5d4f" stroke-width="4" fill="none" opacity="0.8"><path d="M0 436 Q300 418 600 436 T1200 436"/><path d="M0 478 Q300 460 600 478 T1200 478"/></g>
      <rect x="0" y="384" width="1200" height="8" fill="#14100e"/>
    </svg>`,
  bg_golden_court: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bggc_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f5efe0"/><stop offset="0.55" stop-color="#e8dcc0"/><stop offset="1" stop-color="#cbb98d"/>
        </linearGradient>
        <linearGradient id="bggc_floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#e6d9b8"/><stop offset="1" stop-color="#9a855c"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bggc_sky)"/>
      <circle cx="600" cy="120" r="56" fill="#fffbeb" opacity="0.95"/>
      <g fill="#f8f4e8" stroke="#c9a84c" stroke-width="3">
        <rect x="110" y="170" width="72" height="222"/><rect x="290" y="170" width="72" height="222"/>
        <rect x="838" y="170" width="72" height="222"/><rect x="1018" y="170" width="72" height="222"/>
        <rect x="80" y="140" width="1040" height="32"/><polygon points="80,140 1120,140 600,64"/>
      </g>
      <g stroke="#a8842c" stroke-width="7" fill="none">
        <path d="M600 172 L600 330 M440 216 L760 216"/>
        <path d="M440 216 L396 292 M440 216 L484 292 M760 216 L716 292 M760 216 L804 292"/>
      </g>
      <g fill="#d4af37"><polygon points="380,292 500,292 440,326"/><polygon points="700,292 820,292 760,326"/><circle cx="600" cy="172" r="13"/></g>
      <rect x="556" y="330" width="88" height="62" fill="#f8f4e8" stroke="#c9a84c" stroke-width="3"/>
      <path d="M0 392 L1200 392 L1200 520 L0 520 Z" fill="url(#bggc_floor)"/>
      <g stroke="#a8842c" stroke-width="4" opacity="0.6"><path d="M0 438 H1200 M0 478 H1200 M300 392 L180 520 M900 392 L1020 520"/></g>
      <rect x="0" y="384" width="1200" height="8" fill="#cbb98d"/>
    </svg>`,
  bg_geometry_gate: `
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bggg_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#101418"/><stop offset="0.55" stop-color="#232a31"/><stop offset="1" stop-color="#3d4750"/>
        </linearGradient>
        <linearGradient id="bggg_floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#39424b"/><stop offset="1" stop-color="#14181d"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bggg_sky)"/>
      <g fill="none" stroke="#d6d3d1" stroke-width="4" opacity="0.85">
        <polygon points="600,54 748,140 748,312 600,398 452,312 452,140"/>
        <polygon points="600,116 694,170 694,282 600,336 506,282 506,170" opacity="0.6"/>
        <polygon points="196,120 286,172 286,276 196,328 106,276 106,172" opacity="0.5"/>
        <polygon points="1004,120 1094,172 1094,276 1004,328 914,276 914,172" opacity="0.5"/>
      </g>
      <circle cx="600" cy="226" r="34" fill="#f5f5f4" opacity="0.92"/>
      <g stroke="#b91c1c" stroke-width="5" opacity="0.85"><path d="M600 54 L600 116 M452 312 L506 282 M748 312 L694 282"/></g>
      <g fill="#161c21"><rect x="330" y="300" width="70" height="92"/><rect x="800" y="300" width="70" height="92"/></g>
      <g fill="#e7e5e4" opacity="0.8"><circle cx="300" cy="110" r="3"/><circle cx="900" cy="90" r="2.6"/><circle cx="380" cy="230" r="2.4"/><circle cx="830" cy="240" r="2.8"/></g>
      <path d="M0 392 L1200 392 L1200 520 L0 520 Z" fill="url(#bggg_floor)"/>
      <g stroke="#d6d3d1" stroke-width="4" opacity="0.45"><path d="M0 438 H1200 M0 478 H1200 M300 392 L180 520 M900 392 L1020 520"/></g>
      <rect x="0" y="384" width="1200" height="8" fill="#101418"/>
    </svg>`,

};

// ============================================================================
// 背景WebP（v1.0.02 ステージ別50枚＋タイトル/訓練場）
// 3段階フォールバック: stage.bgImage → stage.chapterBgImage（章代表）
// → 既存SVG背景（BATTLE_BACKGROUNDS、上記は削除せず残置）。
// トーン調整は下の定数テーブル1行で明るさ等を変えられる。
// brightness: 1=原画 / tint: 上に重ねる色（rgba） / vignette: 四隅の暗さ 0〜1
// ============================================================================
export const CHAPTER_BG_GRADE = {
  1: { brightness: 0.94, saturate: 0.95, tint: "rgba(30,34,44,0.10)", vignette: 0.28 },
  2: { brightness: 0.96, saturate: 0.92, tint: "rgba(24,36,52,0.10)", vignette: 0.30 },
  3: { brightness: 0.94, saturate: 0.95, tint: "rgba(18,36,28,0.12)", vignette: 0.32 },
  4: { brightness: 0.96, saturate: 1.00, tint: "rgba(44,14,14,0.10)", vignette: 0.32 },
  5: { brightness: 1.02, saturate: 0.98, tint: "rgba(20,22,30,0.08)", vignette: 0.30 },
  6: { brightness: 1.02, saturate: 0.95, tint: "rgba(16,28,48,0.08)", vignette: 0.30 },
  7: { brightness: 0.98, saturate: 0.92, tint: "rgba(22,28,40,0.12)", vignette: 0.34 },
  8: { brightness: 0.94, saturate: 0.96, tint: "rgba(44,34,16,0.10)", vignette: 0.30 },
  9: { brightness: 1.02, saturate: 0.98, tint: "rgba(12,18,44,0.08)", vignette: 0.30 },
  10: { brightness: 0.98, saturate: 0.92, tint: "rgba(28,32,42,0.08)", vignette: 0.28 },
};
// ステージ別オーバーライド（storyNoキー）。10-5は明るい灰白のため
// 暗転・tintをほぼ外し、文字側は .is-bright-stage の暗縁取りで受ける。
export const STAGE_BG_GRADE = {
  "10-5": { brightness: 1.00, saturate: 0.90, tint: "rgba(0,0,0,0)", vignette: 0.10 },
  training: { brightness: 0.98, saturate: 0.96, tint: "rgba(36,28,18,0.08)", vignette: 0.26 },
};

const _bgPreloaded = new Set();
const _bgDecoded = new Set();
let _bgRequestId = 0;
export function preloadBattleBackground(src) {
  if (!src || _bgPreloaded.has(src) || typeof Image === "undefined") return;
  _bgPreloaded.add(src);
  const img = new Image();
  img.src = src;
  img.decode?.().then(() => _bgDecoded.add(src)).catch(() => {});
}

export function renderBattleBackground(mapId, enemy = null, opts = {}) {
  const id = battleBackgroundIdFor(mapId, enemy);
  const stage = opts.stage || null;
  const isTraining = Boolean(opts.isTraining);
  const src = isTraining
    ? "assets/backgrounds/bg_training.webp"
    : stage?.bgImage || stage?.chapterBgImage || opts.chapter?.bgImage || null;
  const fallbackSrc = !isTraining && stage?.bgImage && stage?.chapterBgImage && stage.bgImage !== stage.chapterBgImage
    ? stage.chapterBgImage
    : null;
  preloadBattleBackground(src);
  preloadBattleBackground(fallbackSrc);
  const grade = {
    ...(CHAPTER_BG_GRADE[stage?.act] || {}),
    ...(STAGE_BG_GRADE[isTraining ? "training" : stage?.storyNo] || {}),
  };
  const brightness = grade.brightness ?? 1;
  const saturate = grade.saturate ?? 1;
  const tint = grade.tint || "rgba(0,0,0,0)";
  const vignette = grade.vignette ?? 0.3;
  // ボス/中ボス（isBoss）戦は薄い暗転＋深紅ビネット。
  // 10-5等 bossGrade:'none' のステージでは無効化する。
  const bossOverlay = enemy?.isBoss && stage?.bossGrade !== "none" && !isTraining
    ? `<div class="battle-bg-boss-grade"></div>`
    : "";
  // v1.0.12 ちらつき対策：不透明な暗幕の上で、decode完了後にのみ
  // フェードイン。リクエストIDで古い切替の完了通知を無効化する。
  // v1.0.21: 全再描画のたびに img が作り直され、同じ背景でも
  // opacity:0 からフェードし直してちらついていた。表示済みの
  // 背景と同じ src なら最初から不透明で即時描画する。
  const reqId = ++_bgRequestId;
  if (typeof window !== "undefined") window.__bsBgReq = reqId;
  const alreadyShown = Boolean(src && (_bgDecoded.has(src) || (typeof window !== "undefined" && window.__bsBgShownSrc === src)));
  const img = src
    ? `<img class="battle-bg-img${alreadyShown ? " is-shown" : ""}" src="${src}" alt="" decoding="${alreadyShown ? "sync" : "async"}" data-req="${reqId}" data-src-key="${src}" style="opacity:${alreadyShown ? 1 : 0};filter:brightness(${brightness}) saturate(${saturate})"${fallbackSrc ? ` data-fb="${fallbackSrc}"` : ""} onload="const show=()=>{if(+this.dataset.req===window.__bsBgReq){window.__bsBgShownSrc=this.dataset.srcKey;this.style.opacity=1}};(this.decode?this.decode().catch(()=>{}):Promise.resolve()).finally(show)" onerror="if(this.dataset.fb){this.dataset.srcKey=this.dataset.fb;this.src=this.dataset.fb;this.removeAttribute('data-fb')}else{if(this.previousElementSibling)this.previousElementSibling.style.visibility='visible';this.remove()}">`
    : "";
  return `<div class="battle-bg" data-asset="${id}" aria-hidden="true">`
    + `<div class="battle-bg-svg"${src ? ' style="visibility:hidden"' : ""}>${BATTLE_BACKGROUNDS[id]}</div>`
    + img
    + `<div class="battle-bg-grade" style="background:radial-gradient(ellipse at 50% 42%, transparent 52%, rgba(4,6,12,${vignette}) 100%), linear-gradient(180deg, ${tint}, ${tint})"></div>`
    + bossOverlay
    + `</div>`;
}
