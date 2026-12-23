// 星語塔羅 Starlight Tarot — 神秘星空燙金 SVG 塔羅牌面與牌背插畫引擎（支援全 78 張獨立牌面）
window.TarotCardArt = (function () {
  const ELEMENT_SIGILS = {
    '火': '△',
    '水': '▽',
    '風': '🜁',
    '土': '◇'
  };

  const SUIT_THEMES = {
    major: {
      bg1: '#151236',
      bg2: '#070616',
      accent: '#f0cc75',
      accentSoft: '#b88b3a',
      glow: '#8e6bff'
    },
    wands: {
      bg1: '#26131c',
      bg2: '#0c0610',
      accent: '#f4b966',
      accentSoft: '#c96e38',
      glow: '#ff7847'
    },
    cups: {
      bg1: '#0e1e38',
      bg2: '#050b18',
      accent: '#8cd8ff',
      accentSoft: '#d9c07c',
      glow: '#3ea8ff'
    },
    swords: {
      bg1: '#181b34',
      bg2: '#080914',
      accent: '#d9e2ff',
      accentSoft: '#9aa7d6',
      glow: '#9c8cff'
    },
    pentacles: {
      bg1: '#102421',
      bg2: '#060f0e',
      accent: '#e8cb74',
      accentSoft: '#5db88a',
      glow: '#4cd695'
    }
  };

  // 牌背：神聖幾何星盤與雙月燙金雕花
  function renderCardBackSVG() {
    return `
    <svg viewBox="0 0 240 400" xmlns="http://www.w3.org/2000/svg" class="tarot-svg tarot-back-svg" aria-hidden="true">
      <defs>
        <radialGradient id="backBg" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stop-color="#1e194a"/>
          <stop offset="55%" stop-color="#0d0b26"/>
          <stop offset="100%" stop-color="#050411"/>
        </radialGradient>
        <linearGradient id="goldFoil" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f8e3a3"/>
          <stop offset="45%" stop-color="#d9ab52"/>
          <stop offset="75%" stop-color="#fbe9b7"/>
          <stop offset="100%" stop-color="#9e7124"/>
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="236" height="396" rx="16" fill="url(#backBg)" stroke="url(#goldFoil)" stroke-width="2.5"/>
      <rect x="12" y="12" width="216" height="376" rx="11" fill="none" stroke="url(#goldFoil)" stroke-width="1" stroke-opacity="0.75"/>
      <rect x="18" y="18" width="204" height="364" rx="8" fill="none" stroke="url(#goldFoil)" stroke-width="0.6" stroke-dasharray="3 3" stroke-opacity="0.55"/>

      <!-- 四角星月雕花 -->
      <g stroke="url(#goldFoil)" fill="none" stroke-width="1.1" opacity="0.85">
        <path d="M18 42 Q32 42 42 18"/>
        <path d="M222 42 Q208 42 198 18"/>
        <path d="M18 358 Q32 358 42 382"/>
        <path d="M222 358 Q208 358 198 382"/>
        <circle cx="30" cy="30" r="3" fill="url(#goldFoil)"/>
        <circle cx="210" cy="30" r="3" fill="url(#goldFoil)"/>
        <circle cx="30" cy="370" r="3" fill="url(#goldFoil)"/>
        <circle cx="210" cy="370" r="3" fill="url(#goldFoil)"/>
      </g>

      <!-- 上下新月 -->
      <path d="M104 64 A18 18 0 1 0 136 64 A14 14 0 1 1 104 64 Z" fill="url(#goldFoil)" opacity="0.88"/>
      <path d="M104 336 A18 18 0 1 1 136 336 A14 14 0 1 0 104 336 Z" fill="url(#goldFoil)" opacity="0.88"/>

      <!-- 中央神聖幾何星盤 -->
      <g transform="translate(120, 200)">
        <circle r="76" fill="none" stroke="url(#goldFoil)" stroke-width="1.2" opacity="0.7"/>
        <circle r="66" fill="none" stroke="url(#goldFoil)" stroke-width="0.7" stroke-dasharray="2 4" opacity="0.65"/>
        <circle r="46" fill="none" stroke="url(#goldFoil)" stroke-width="1" opacity="0.8"/>
        <!-- 六芒星幾何 -->
        <polygon points="0,-62 53,31 -53,31" fill="none" stroke="url(#goldFoil)" stroke-width="0.9" opacity="0.6"/>
        <polygon points="0,62 53,-31 -53,-31" fill="none" stroke="url(#goldFoil)" stroke-width="0.9" opacity="0.6"/>
        <!-- 八芒北極星 -->
        <polygon points="0,-42 9,-9 42,0 9,9 0,42 -9,9 -42,0 -9,-9" fill="url(#goldFoil)" opacity="0.92"/>
        <polygon points="0,-26 5,-5 26,0 5,5 0,26 -5,5 -26,0 -5,-5" fill="#120e31" opacity="0.75"/>
        <circle r="6" fill="url(#goldFoil)"/>
      </g>

      <!-- 點綴星塵 -->
      <g fill="#fbe9b7" opacity="0.75">
        <circle cx="56" cy="96" r="1.4"/><circle cx="184" cy="96" r="1.4"/>
        <circle cx="44" cy="200" r="1.8"/><circle cx="196" cy="200" r="1.8"/>
        <circle cx="56" cy="304" r="1.4"/><circle cx="184" cy="304" r="1.4"/>
        <circle cx="120" cy="98" r="2"/><circle cx="120" cy="302" r="2"/>
      </g>
    </svg>`;
  }

  // 22 張大阿爾克那專屬象徵圖騰
  function renderMajorIllustration(num, stroke, fillGold) {
    switch (num) {
      case 0: // 愚者：朝陽、懸崖星徑、白玫瑰與飛羽
        return `
          <circle cx="168" cy="108" r="22" fill="${fillGold}" opacity="0.9"/>
          <g stroke="${stroke}" stroke-width="1.4" fill="none">
            <path d="M168 76 V66 M168 150 V140 M136 108 H126 M210 108 H200 M145 85 L138 78 M191 131 L198 138 M191 85 L198 78 M145 131 L138 138"/>
            <path d="M46 286 L108 228 L138 242 L194 290" stroke-width="1.8"/>
            <path d="M120 198 C108 172, 134 148, 122 122" stroke-dasharray="3 3"/>
            <!-- 綻放白玫瑰/八瓣花 -->
            <circle cx="114" cy="178" r="20" fill="rgba(248,227,163,0.1)"/>
            <path d="M114 156 Q126 168 114 180 Q102 168 114 156 Z" fill="${fillGold}" opacity="0.85"/>
            <path d="M114 200 Q126 188 114 176 Q102 188 114 200 Z" fill="${fillGold}" opacity="0.65"/>
            <path d="M92 178 Q104 166 116 178 Q104 190 92 178 Z" fill="${fillGold}" opacity="0.75"/>
            <path d="M136 178 Q124 166 112 178 Q124 190 136 178 Z" fill="${fillGold}" opacity="0.75"/>
            <path d="M74 134 Q96 112 122 126 Q98 134 74 134 Z" fill="${fillGold}" opacity="0.5"/>
          </g>`;
      case 1: // 魔術師：無限符號與四元素聖物祭壇
        return `
          <g stroke="${stroke}" stroke-width="1.6" fill="none">
            <path d="M95 112 C75 112, 75 138, 95 138 C112 138, 128 112, 145 112 C165 112, 165 138, 145 138 C128 138, 112 112, 95 112 Z" stroke-width="2.2"/>
            <!-- 中央魔杖 -->
            <line x1="120" y1="150" x2="120" y2="232" stroke-width="2.5"/>
            <polygon points="120,140 125,152 120,158 115,152" fill="${fillGold}"/>
            <!-- 四元素環繞：權杖火、聖杯水、寶劍風、星幣土 -->
            <polygon points="74,174 82,190 66,190" stroke-width="1.4"/>
            <path d="M158 174 H174 C174 186 158 186 158 174 Z M166 184 V194 M160 194 H172"/>
            <line x1="74" y1="224" x2="74" y2="252"/><line x1="67" y1="232" x2="81" y2="232"/>
            <circle cx="166" cy="238" r="11"/><polygon points="166,229 172,245 158,235 174,235 160,245" stroke-width="0.9"/>
            <line x1="56" y1="272" x2="184" y2="272" stroke-width="1.8"/>
          </g>`;
      case 2: // 女祭司：雙柱 B/J、三重月冠與智慧卷軸
        return `
          <g stroke="${stroke}" stroke-width="1.5" fill="none">
            <rect x="54" y="114" width="22" height="164" rx="3" fill="rgba(255,255,255,0.03)"/>
            <rect x="164" y="114" width="22" height="164" rx="3" fill="rgba(248,227,163,0.08)"/>
            <text x="65" y="198" fill="${stroke}" font-size="13" text-anchor="middle" font-family="serif">B</text>
            <text x="175" y="198" fill="${stroke}" font-size="13" text-anchor="middle" font-family="serif">J</text>
            <!-- 三重月相冠 -->
            <circle cx="120" cy="134" r="16" fill="${fillGold}" opacity="0.88"/>
            <path d="M96 122 A14 14 0 0 0 96 146" stroke-width="2"/>
            <path d="M144 122 A14 14 0 0 1 144 146" stroke-width="2"/>
            <!-- 帷幕與卷軸 -->
            <rect x="96" y="182" width="48" height="66" rx="6" fill="rgba(140,216,255,0.08)"/>
            <line x1="106" y1="202" x2="134" y2="202"/><line x1="106" y1="216" x2="134" y2="216"/><line x1="106" y1="230" x2="126" y2="230"/>
            <path d="M100 274 A22 22 0 0 0 140 274" stroke-width="2"/>
          </g>`;
      case 3: // 皇后：十二星冠、金星印記與豐饒麥穗
        return `
          <g stroke="${stroke}" stroke-width="1.6" fill="none">
            <!-- 十二星拱冠 -->
            <path d="M76 132 A48 48 0 0 1 164 132" stroke-dasharray="2 7" stroke-width="3"/>
            <!-- 金星符號與愛心盾 -->
            <path d="M120 242 C82 214, 78 168, 104 156 C114 152, 120 162, 120 162 C120 162, 126 152, 136 156 C162 168, 158 214, 120 242 Z" fill="rgba(248,227,163,0.12)"/>
            <circle cx="120" cy="188" r="14"/>
            <line x1="120" y1="202" x2="120" y2="224"/><line x1="110" y1="213" x2="130" y2="213"/>
            <!-- 麥穗 -->
            <path d="M74 274 Q88 232 104 252 M166 274 Q152 232 136 252"/>
            <ellipse cx="84" cy="242" rx="4" ry="8" transform="rotate(-25 84 242)" fill="${fillGold}"/>
            <ellipse cx="156" cy="242" rx="4" ry="8" transform="rotate(25 156 242)" fill="${fillGold}"/>
          </g>`;
      case 4: // 皇帝：皇冠寶座、生命之符權杖與金球
        return `
          <g stroke="${stroke}" stroke-width="1.7" fill="none">
            <polygon points="74,142 90,110 108,132 120,102 132,132 150,110 166,142" fill="rgba(248,227,163,0.18)"/>
            <line x1="72" y1="146" x2="168" y2="146" stroke-width="2.2"/>
            <!-- 安卡權杖 Ankh -->
            <ellipse cx="104" cy="190" rx="11" ry="15"/>
            <line x1="104" y1="205" x2="104" y2="262" stroke-width="2.2"/>
            <line x1="88" y1="218" x2="120" y2="218" stroke-width="2.2"/>
            <!-- 統治寶球 -->
            <circle cx="148" cy="224" r="18" fill="rgba(248,227,163,0.15)"/>
            <line x1="130" y1="224" x2="166" y2="224"/>
            <line x1="148" y1="196" x2="148" y2="206"/><line x1="142" y1="200" x2="154" y2="200"/>
          </g>`;
      case 5: // 教皇：交叉黃金鑰匙與三重聖冠
        return `
          <g stroke="${stroke}" stroke-width="1.6" fill="none">
            <path d="M90 144 Q120 96 150 144 Z" fill="rgba(248,227,163,0.15)"/>
            <line x1="120" y1="92" x2="120" y2="162"/>
            <line x1="106" y1="106" x2="134" y2="106"/><line x1="100" y1="120" x2="140" y2="120"/>
            <!-- 交叉雙鑰 -->
            <g transform="translate(120,218)">
              <g transform="rotate(-38)">
                <circle cx="0" cy="-34" r="12"/><line x1="0" y1="-22" x2="0" y2="42" stroke-width="2.2"/>
                <path d="M0 28 H12 V38 H0" fill="${fillGold}"/>
              </g>
              <g transform="rotate(38)">
                <circle cx="0" cy="-34" r="12"/><line x1="0" y1="-22" x2="0" y2="42" stroke-width="2.2"/>
                <path d="M0 28 H-12 V38 H0" fill="${fillGold}"/>
              </g>
            </g>
          </g>`;
      case 6: // 戀人：太陽羽翼祝福與交織雙星環
        return `
          <g stroke="${stroke}" stroke-width="1.5" fill="none">
            <circle cx="120" cy="120" r="16" fill="${fillGold}" opacity="0.9"/>
            <path d="M62 138 Q92 114 106 132 M178 138 Q148 114 134 132" stroke-width="1.8"/>
            <path d="M54 152 Q86 128 104 142 M186 152 Q154 128 136 142"/>
            <!-- 交織雙環與中央心芒 -->
            <circle cx="98" cy="216" r="32" fill="rgba(248,227,163,0.07)"/>
            <circle cx="142" cy="216" r="32" fill="rgba(248,227,163,0.07)"/>
            <polygon points="120,196 125,211 140,216 125,221 120,236 115,221 100,216 115,211" fill="${fillGold}"/>
          </g>`;
      case 7: // 戰車：星空華蓋、飛翼太陽輪與黑白雙星盾
        return `
          <g stroke="${stroke}" stroke-width="1.6" fill="none">
            <path d="M66 118 H174 L162 218 L120 246 L78 218 Z" fill="rgba(248,227,163,0.08)"/>
            <!-- 飛翼太陽 -->
            <circle cx="120" cy="168" r="13" fill="${fillGold}"/>
            <path d="M78 168 Q98 152 107 168 Q98 176 78 168 Z" fill="${fillGold}" opacity="0.7"/>
            <path d="M162 168 Q142 152 133 168 Q142 176 162 168 Z" fill="${fillGold}" opacity="0.7"/>
            <!-- 左右雙輪與黑白雙月 -->
            <circle cx="66" cy="252" r="18"/><circle cx="66" cy="252" r="5" fill="#070616"/>
            <circle cx="174" cy="252" r="18"/><circle cx="174" cy="252" r="5" fill="${fillGold}"/>
            <polygon points="120,124 124,134 134,134 126,140 129,150 120,144 111,150 114,140 106,134 116,134" fill="${fillGold}"/>
          </g>`;
      case 8: // 力量：無限光環與王者金獅徽章
        return `
          <g stroke="${stroke}" stroke-width="1.6" fill="none">
            <path d="M98 112 C82 112, 82 132, 98 132 C112 132, 128 112, 142 112 C158 112, 158 132, 142 132 C128 132, 112 112, 98 112 Z" stroke-width="2"/>
            <!-- 太陽鬃毛與溫柔之心 -->
            <circle cx="120" cy="208" r="46" stroke-dasharray="6 5" stroke-width="2.2"/>
            <circle cx="120" cy="208" r="32" fill="rgba(248,227,163,0.12)"/>
            <path d="M104 198 Q112 190 120 198 Q128 190 136 198"/>
            <polygon points="120,214 113,206 127,206" fill="${fillGold}"/>
            <path d="M120 214 V226 Q112 232 106 226 M120 226 Q128 232 134 226"/>
          </g>`;
      case 9: // 隱者：雪峰之巔與六芒星智慧提燈
        return `
          <g stroke="${stroke}" stroke-width="1.5" fill="none">
            <!-- 提燈 -->
            <line x1="120" y1="96" x2="120" y2="120"/>
            <polygon points="98,120 142,120 134,192 106,192" fill="rgba(248,227,163,0.14)"/>
            <line x1="92" y1="120" x2="148" y2="120" stroke-width="2"/>
            <line x1="100" y1="192" x2="140" y2="192" stroke-width="2"/>
            <!-- 燈中發光六芒星 -->
            <polygon points="120,136 134,164 106,164" fill="${fillGold}" opacity="0.85"/>
            <polygon points="120,174 134,146 106,146" fill="${fillGold}" opacity="0.85"/>
            <!-- 遠山雪峰 -->
            <path d="M46 286 L92 228 L120 254 L156 212 L194 286" stroke-width="1.8"/>
          </g>`;
      case 10: // 命運之輪：八輻星辰巨輪與煉金圓環
        return `
          <g transform="translate(120,196)" stroke="${stroke}" stroke-width="1.6" fill="none">
            <circle r="62" stroke-width="2.2"/>
            <circle r="46" fill="rgba(248,227,163,0.08)"/>
            <circle r="16" fill="${fillGold}" opacity="0.85"/>
            <line x1="0" y1="-62" x2="0" y2="62"/>
            <line x1="-62" y1="0" x2="62" y2="0"/>
            <line x1="-44" y1="-44" x2="44" y2="44"/>
            <line x1="-44" y1="44" x2="44" y2="-44"/>
            <circle cx="0" cy="-54" r="3" fill="${fillGold}"/>
            <circle cx="54" cy="0" r="3" fill="${fillGold}"/>
            <circle cx="0" cy="54" r="3" fill="${fillGold}"/>
            <circle cx="-54" cy="0" r="3" fill="${fillGold}"/>
          </g>`;
      case 11: // 正義：直立真理之劍與黃金天秤
        return `
          <g stroke="${stroke}" stroke-width="1.7" fill="none">
            <!-- 中央直劍 -->
            <polygon points="120,96 126,114 124,254 116,254 114,114" fill="rgba(248,227,163,0.2)"/>
            <line x1="96" y1="254" x2="144" y2="254" stroke-width="2.4"/>
            <line x1="120" y1="254" x2="120" y2="282" stroke-width="3"/>
            <!-- 平衡天秤 -->
            <line x1="64" y1="158" x2="176" y2="158" stroke-width="2"/>
            <path d="M64 158 L50 202 H78 Z"/><path d="M48 202 A16 10 0 0 0 80 202 Z" fill="${fillGold}" opacity="0.8"/>
            <path d="M176 158 L162 202 H190 Z"/><path d="M160 202 A16 10 0 0 0 192 202 Z" fill="${fillGold}" opacity="0.8"/>
          </g>`;
      case 12: // 倒吊人：生命T字枝幹與底部開悟光環
        return `
          <g stroke="${stroke}" stroke-width="1.7" fill="none">
            <line x1="64" y1="112" x2="176" y2="112" stroke-width="3"/>
            <line x1="120" y1="112" x2="120" y2="196" stroke-dasharray="4 3"/>
            <!-- 倒懸星芒與底部金色光環 -->
            <polygon points="120,236 102,188 138,188" fill="rgba(248,227,163,0.16)"/>
            <circle cx="120" cy="252" r="18" fill="${fillGold}" opacity="0.9"/>
            <circle cx="120" cy="252" r="28" stroke-dasharray="3 4"/>
            <circle cx="120" cy="252" r="37" opacity="0.45"/>
          </g>`;
      case 13: // 死神：破曉雙塔日出與神秘五瓣玫瑰新月鐮
        return `
          <g stroke="${stroke}" stroke-width="1.6" fill="none">
            <!-- 黎明日出與雙柱地平線 -->
            <path d="M48 266 H192" stroke-width="1.8"/>
            <rect x="62" y="226" width="18" height="40"/><rect x="160" y="226" width="18" height="40"/>
            <path d="M92 266 A28 28 0 0 1 148 266" fill="${fillGold}" opacity="0.9"/>
            <!-- 神秘星辰玫瑰與銀月弧 -->
            <path d="M84 134 A48 48 0 0 1 164 176 A40 40 0 0 0 84 134 Z" fill="rgba(248,227,163,0.25)"/>
            <circle cx="120" cy="172" r="22"/>
            <polygon points="120,152 126,166 140,168 129,177 132,191 120,183 108,191 111,177 100,168 114,166" fill="${fillGold}" opacity="0.8"/>
          </g>`;
      case 14: // 節制：天使聖三角與雙杯星流交融
        return `
          <g stroke="${stroke}" stroke-width="1.6" fill="none">
            <!-- 左上杯與右下杯 -->
            <path d="M68 124 H98 L90 148 H76 Z" fill="${fillGold}" opacity="0.85"/>
            <path d="M142 238 H172 L164 262 H150 Z" fill="${fillGold}" opacity="0.85"/>
            <!-- 流動星光水脈 -->
            <path d="M88 148 C124 162, 112 218, 152 238" stroke-width="2.4" stroke-dasharray="5 3"/>
            <path d="M94 146 C132 166, 120 214, 158 238" opacity="0.6"/>
            <!-- 中央調和煉金三角與光環 -->
            <rect x="98" y="174" width="44" height="44" opacity="0.45"/>
            <polygon points="120,180 136,210 104,210" fill="rgba(248,227,163,0.22)"/>
          </g>`;
      case 15: // 惡魔：倒五芒星焰炬與未上鎖的寬鬆金鏈
        return `
          <g stroke="${stroke}" stroke-width="1.6" fill="none">
            <!-- 倒五芒星與雙角弧 -->
            <path d="M72 120 Q92 154 120 150 Q148 154 168 120" stroke-width="2"/>
            <circle cx="120" cy="176" r="34"/>
            <polygon points="120,208 100,152 148,186 92,186 140,152" fill="rgba(248,227,163,0.16)"/>
            <!-- 鬆開的鎖鏈環 -->
            <ellipse cx="88" cy="252" rx="18" ry="10"/>
            <ellipse cx="120" cy="252" rx="16" ry="9" stroke-dasharray="6 5"/>
            <ellipse cx="152" cy="252" rx="18" ry="10"/>
          </g>`;
      case 16: // 高塔：皇冠墜落與金色閃電劈開高塔
        return `
          <g stroke="${stroke}" stroke-width="1.7" fill="none">
            <!-- 高塔主體 -->
            <polygon points="94,154 146,154 156,282 84,282" fill="rgba(248,227,163,0.08)"/>
            <rect x="112" y="186" width="16" height="24" rx="8" fill="${fillGold}" opacity="0.7"/>
            <!-- 傾側皇冠 -->
            <polygon points="86,136 98,112 112,128 124,106 134,128 148,116 150,140" transform="rotate(14 120 126)" fill="${fillGold}" opacity="0.85"/>
            <!-- 閃電 -->
            <polygon points="184,102 134,158 154,160 108,218 142,170 122,168" fill="${fillGold}"/>
            <circle cx="68" cy="204" r="3" fill="${fillGold}"/><circle cx="172" cy="226" r="3" fill="${fillGold}"/>
          </g>`;
      case 17: // 星星：璀璨八芒主星、七顆伴星與星泉漣漪
        return `
          <g stroke="${stroke}" stroke-width="1.4" fill="none">
            <!-- 主八芒星 -->
            <g transform="translate(120,152)">
              <polygon points="0,-42 9,-9 42,0 9,9 0,42 -9,9 -42,0 -9,-9" fill="${fillGold}"/>
              <polygon points="0,-24 6,-6 24,0 6,6 0,24 -6,6 -24,0 -6,-6" fill="#fff6d6" transform="rotate(45)"/>
            </g>
            <!-- 七顆小伴星 -->
            <g fill="${fillGold}">
              <circle cx="68" cy="118" r="3.2"/><circle cx="172" cy="118" r="3.2"/>
              <circle cx="58" cy="166" r="2.8"/><circle cx="182" cy="166" r="2.8"/>
              <circle cx="80" cy="198" r="2.5"/><circle cx="160" cy="198" r="2.5"/>
              <circle cx="120" cy="96" r="3"/>
            </g>
            <!-- 療癒水面漣漪 -->
            <ellipse cx="120" cy="256" rx="56" ry="12"/>
            <ellipse cx="120" cy="256" rx="34" ry="6" opacity="0.7"/>
          </g>`;
      case 18: // 月亮：滿月弦月交疊、遠方雙塔與蜿蜒銀徑
        return `
          <g stroke="${stroke}" stroke-width="1.5" fill="none">
            <circle cx="120" cy="140" r="34" fill="rgba(248,227,163,0.16)"/>
            <path d="M110 108 A30 30 0 1 0 110 172 A22 22 0 1 1 110 108 Z" fill="${fillGold}"/>
            <!-- 雙塔 -->
            <rect x="56" y="196" width="20" height="54"/><polygon points="56,196 66,180 76,196" fill="${fillGold}" opacity="0.6"/>
            <rect x="164" y="196" width="20" height="54"/><polygon points="164,196 174,180 184,196" fill="${fillGold}" opacity="0.6"/>
            <!-- 蜿蜒小徑與池水 -->
            <path d="M120 188 Q98 220 124 246 Q142 266 116 286" stroke-width="2"/>
            <path d="M52 268 Q86 258 120 268 T188 268" opacity="0.65"/>
          </g>`;
      case 19: // 太陽：十六道光芒太陽徽章與盛開向日葵
        return `
          <g stroke="${stroke}" stroke-width="1.6" fill="none">
            <g transform="translate(120,166)">
              <polygon points="0,-58 10,-34 30,-48 22,-22 50,-26 32,-6 58,0 32,6 50,26 22,22 30,48 10,34 0,58 -10,34 -30,48 -22,22 -50,26 -32,6 -58,0 -32,-6 -50,-26 -22,-22 -30,-48 -10,-34" fill="rgba(248,227,163,0.22)"/>
              <circle r="30" fill="${fillGold}"/>
              <circle r="22" stroke="#151236" stroke-width="1"/>
            </g>
            <!-- 底部雙向日葵花弧 -->
            <path d="M68 272 Q120 242 172 272" stroke-width="2"/>
            <circle cx="90" cy="256" r="8" fill="${fillGold}"/><circle cx="120" cy="248" r="10" fill="${fillGold}"/><circle cx="150" cy="256" r="8" fill="${fillGold}"/>
          </g>`;
      case 20: // 審判：覺醒黃金號角、聲波光環與上升星魂
        return `
          <g stroke="${stroke}" stroke-width="1.6" fill="none">
            <!-- 天使號角 -->
            <line x1="120" y1="96" x2="120" y2="178" stroke-width="2.4"/>
            <polygon points="112,178 128,178 148,208 92,208" fill="${fillGold}"/>
            <!-- 號角旗幟十字 -->
            <rect x="122" y="118" width="32" height="26" fill="rgba(248,227,163,0.16)"/>
            <line x1="138" y1="118" x2="138" y2="144"/><line x1="122" y1="131" x2="154" y2="131"/>
            <!-- 甦醒聲波與上升星芒 -->
            <path d="M78 228 Q120 248 162 228"/>
            <path d="M62 246 Q120 274 178 246" opacity="0.7"/>
            <polygon points="120,248 124,260 136,264 124,268 120,280 116,268 104,264 116,260" fill="${fillGold}"/>
          </g>`;
      case 21: // 世界：月桂花環、無限絲帶與四元素圓滿星核
      default:
        return `
          <g stroke="${stroke}" stroke-width="1.6" fill="none">
            <!-- 月桂橢圓花環 -->
            <ellipse cx="120" cy="192" rx="48" ry="72" stroke-width="3" stroke-dasharray="8 4"/>
            <ellipse cx="120" cy="192" rx="40" ry="64" opacity="0.6"/>
            <!-- 上下無限蝴蝶結 -->
            <path d="M104 120 Q120 132 136 120 M104 264 Q120 252 136 264" stroke-width="2"/>
            <!-- 中央圓滿星核與四角四元素星 -->
            <polygon points="120,160 128,184 152,192 128,200 120,224 112,200 88,192 112,184" fill="${fillGold}"/>
            <circle cx="62" cy="112" r="4" fill="${fillGold}"/><circle cx="178" cy="112" r="4" fill="${fillGold}"/>
            <circle cx="62" cy="272" r="4" fill="${fillGold}"/><circle cx="178" cy="272" r="4" fill="${fillGold}"/>
          </g>`;
    }
  }

  // 繪製小阿爾克那單個牌組聖物圖標 (x, y, scale)
  function renderSuitMotif(suit, x, y, scale, stroke, fillGold) {
    const s = scale || 1;
    if (suit === 'wands') {
      // 萌發金葉的權杖
      return `
        <g transform="translate(${x},${y}) scale(${s})" stroke="${stroke}" stroke-width="1.8" fill="none">
          <line x1="0" y1="-26" x2="0" y2="26" stroke-width="2.6" stroke-linecap="round"/>
          <polygon points="0,-32 5,-22 0,-18 -5,-22" fill="${fillGold}"/>
          <path d="M0 -8 Q12 -16 14 -6 Q6 -2 0 -8 Z" fill="${fillGold}" opacity="0.85"/>
          <path d="M0 6 Q-12 -2 -14 8 Q-6 12 0 6 Z" fill="${fillGold}" opacity="0.85"/>
        </g>`;
    }
    if (suit === 'cups') {
      // 華麗聖杯
      return `
        <g transform="translate(${x},${y}) scale(${s})" stroke="${stroke}" stroke-width="1.6" fill="none">
          <path d="M-14 -18 H14 L10 0 C8 8 -8 8 -10 0 Z" fill="rgba(248,227,163,0.22)"/>
          <ellipse cx="0" cy="-18" rx="14" ry="3.5" fill="${fillGold}" opacity="0.8"/>
          <line x1="0" y1="6" x2="0" y2="20" stroke-width="2.2"/>
          <path d="M-11 20 H11" stroke-width="2.4" stroke-linecap="round"/>
        </g>`;
    }
    if (suit === 'swords') {
      // 星芒寶劍
      return `
        <g transform="translate(${x},${y}) scale(${s})" stroke="${stroke}" stroke-width="1.5" fill="none">
          <polygon points="0,-30 4,-16 3,10 -3,10 -4,-16" fill="rgba(217,226,255,0.28)"/>
          <path d="M-13 10 Q0 6 13 10" stroke-width="2.2"/>
          <line x1="0" y1="10" x2="0" y2="23" stroke-width="2.4"/>
          <circle cx="0" cy="25" r="3" fill="${fillGold}"/>
        </g>`;
    }
    // pentacles 星幣
    return `
      <g transform="translate(${x},${y}) scale(${s})" stroke="${stroke}" stroke-width="1.5" fill="none">
        <circle r="17" fill="rgba(248,227,163,0.18)"/>
        <circle r="13.5" stroke-width="0.9" opacity="0.7"/>
        <polygon points="0,-13 8,10 -12,-4 12,-4 -8,10" fill="${fillGold}" opacity="0.85"/>
      </g>`;
  }

  // 小阿爾克那 1-10 幾何排列座標與 11-14 宮廷皇室徽章
  const PIP_LAYOUTS = {
    1: [[120, 192, 1.85]],
    2: [[120, 146, 1.15], [120, 238, 1.15]],
    3: [[120, 136, 1.05], [84, 232, 1.05], [156, 232, 1.05]],
    4: [[84, 146, 1.0], [156, 146, 1.0], [84, 238, 1.0], [156, 238, 1.0]],
    5: [[82, 138, 0.92], [158, 138, 0.92], [120, 192, 0.98], [82, 246, 0.92], [158, 246, 0.92]],
    6: [[84, 132, 0.88], [156, 132, 0.88], [84, 192, 0.88], [156, 192, 0.88], [84, 252, 0.88], [156, 252, 0.88]],
    7: [[120, 120, 0.84], [82, 162, 0.84], [158, 162, 0.84], [82, 212, 0.84], [158, 212, 0.84], [82, 260, 0.84], [158, 260, 0.84]],
    8: [[84, 122, 0.78], [156, 122, 0.78], [84, 168, 0.78], [156, 168, 0.78], [84, 214, 0.78], [156, 214, 0.78], [84, 260, 0.78], [156, 260, 0.78]],
    9: [[80, 120, 0.74], [160, 120, 0.74], [80, 164, 0.74], [160, 164, 0.74], [120, 192, 0.82], [80, 220, 0.74], [160, 220, 0.74], [80, 264, 0.74], [160, 264, 0.74]],
    10: [[82, 114, 0.7], [158, 114, 0.7], [120, 144, 0.72], [82, 174, 0.7], [158, 174, 0.7], [82, 214, 0.7], [158, 214, 0.7], [120, 240, 0.72], [82, 268, 0.7], [158, 268, 0.7]]
  };

  function renderMinorIllustration(card, stroke, fillGold) {
    const rank = card.number;
    const suit = card.suit;

    if (rank === 1) {
      // 王牌：神聖光環放射與巨型聖物
      return `
        <g stroke="${stroke}" fill="none" opacity="0.55">
          <circle cx="120" cy="192" r="58" stroke-dasharray="3 5"/>
          <circle cx="120" cy="192" r="42"/>
          <line x1="120" y1="112" x2="120" y2="132"/><line x1="120" y1="252" x2="120" y2="272"/>
          <line x1="48" y1="192" x2="68" y2="192"/><line x1="172" y1="192" x2="192" y2="192"/>
        </g>
        ${renderSuitMotif(suit, 120, 192, 1.85, stroke, fillGold)}`;
    }

    if (rank <= 10) {
      const coords = PIP_LAYOUTS[rank] || PIP_LAYOUTS[1];
      const bgRing = `<circle cx="120" cy="192" r="56" fill="none" stroke="${stroke}" stroke-width="0.7" stroke-dasharray="2 6" opacity="0.4"/>`;
      return bgRing + coords.map(pt => renderSuitMotif(suit, pt[0], pt[1], pt[2], stroke, fillGold)).join('');
    }

    // 宮廷牌 11 侍者 / 12 騎士 / 13 皇后 / 14 國王
    let crownMarkup = '';
    if (rank === 11) {
      // 侍者：靈動羽飾與新星徽盾
      crownMarkup = `
        <path d="M96 132 Q120 100 148 116 Q132 132 96 132 Z" fill="${fillGold}" opacity="0.85" stroke="${stroke}"/>
        <polygon points="120,136 164,162 152,246 120,268 88,246 76,162" fill="rgba(248,227,163,0.06)" stroke="${stroke}" stroke-width="1.4"/>`;
    } else if (rank === 12) {
      // 騎士：飛翼徽盾與衝鋒雙星軌
      crownMarkup = `
        <path d="M58 142 Q90 116 108 142 M182 142 Q150 116 132 142" fill="none" stroke="${stroke}" stroke-width="1.8"/>
        <path d="M52 158 Q86 134 106 154 M188 158 Q154 134 134 154" fill="none" stroke="${stroke}" stroke-width="1.3"/>
        <polygon points="120,132 166,168 146,262 120,278 94,262 74,168" fill="rgba(248,227,163,0.08)" stroke="${stroke}" stroke-width="1.6"/>`;
    } else if (rank === 13) {
      // 皇后：星月蓮花皇冠與圓拱光環
      crownMarkup = `
        <path d="M84 140 L96 114 L110 130 L120 104 L130 130 L144 114 L156 140 Z" fill="${fillGold}" opacity="0.85" stroke="${stroke}"/>
        <circle cx="120" cy="206" r="56" fill="rgba(248,227,163,0.07)" stroke="${stroke}" stroke-width="1.5"/>
        <circle cx="120" cy="206" r="47" fill="none" stroke="${stroke}" stroke-dasharray="3 4" opacity="0.6"/>`;
    } else {
      // 國王：至尊太陽王冠與雙重權威紋章
      crownMarkup = `
        <polygon points="78,142 88,106 104,126 120,98 136,126 152,106 162,142" fill="${fillGold}" stroke="${stroke}" stroke-width="1.5"/>
        <rect x="76" y="154" width="88" height="112" rx="12" fill="rgba(248,227,163,0.08)" stroke="${stroke}" stroke-width="1.8"/>
        <rect x="84" y="162" width="72" height="96" rx="8" fill="none" stroke="${stroke}" stroke-width="0.9" opacity="0.65"/>`;
    }

    return crownMarkup + renderSuitMotif(suit, 120, 206, 1.45, stroke, fillGold);
  }

  function renderCardFrontSVG(card) {
    const theme = SUIT_THEMES[card.suit] || SUIT_THEMES.major;
    const uid = `svg-${card.id}`;
    const elSigil = ELEMENT_SIGILS[card.element] || '✦';
    const illustration = card.arcana === 'major'
      ? renderMajorIllustration(card.number, `url(#foil-${uid})`, `url(#foil-${uid})`)
      : renderMinorIllustration(card, `url(#foil-${uid})`, `url(#foil-${uid})`);

    return `
    <svg viewBox="0 0 240 400" xmlns="http://www.w3.org/2000/svg" class="tarot-svg tarot-front-svg" role="img" aria-label="${card.name} ${card.nameEn}">
      <defs>
        <radialGradient id="bg-${uid}" cx="50%" cy="42%" r="72%">
          <stop offset="0%" stop-color="${theme.bg1}"/>
          <stop offset="100%" stop-color="${theme.bg2}"/>
        </radialGradient>
        <linearGradient id="foil-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fff0c2"/>
          <stop offset="45%" stop-color="${theme.accent}"/>
          <stop offset="100%" stop-color="${theme.accentSoft}"/>
        </linearGradient>
        <radialGradient id="aura-${uid}" cx="50%" cy="48%" r="45%">
          <stop offset="0%" stop-color="${theme.glow}" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="${theme.glow}" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <!-- 牌面底框 -->
      <rect x="2" y="2" width="236" height="396" rx="16" fill="url(#bg-${uid})" stroke="url(#foil-${uid})" stroke-width="2.5"/>
      <rect x="11" y="11" width="218" height="378" rx="11" fill="none" stroke="url(#foil-${uid})" stroke-width="1" stroke-opacity="0.75"/>

      <!-- 內部星殿拱門與星暈 -->
      <path d="M24 316 V92 A96 86 0 0 1 216 92 V316 Z" fill="url(#aura-${uid})" stroke="url(#foil-${uid})" stroke-width="0.9" stroke-opacity="0.55"/>

      <!-- 頂部羅馬數字徽章 -->
      <rect x="86" y="20" width="68" height="24" rx="12" fill="rgba(8,7,22,0.85)" stroke="url(#foil-${uid})" stroke-width="1"/>
      <text x="120" y="36" fill="url(#foil-${uid})" font-size="11.5" font-weight="600" letter-spacing="1.5" text-anchor="middle" font-family="'Cinzel', Georgia, serif">${card.roman}</text>

      <!-- 左右元素與星辰印記 -->
      <text x="34" y="36" fill="url(#foil-${uid})" font-size="11" opacity="0.8" text-anchor="middle">${elSigil}</text>
      <text x="206" y="36" fill="url(#foil-${uid})" font-size="11" opacity="0.8" text-anchor="middle">✦</text>

      <!-- 背景微星點 -->
      <g fill="#fff4cf" opacity="0.5">
        <circle cx="48" cy="108" r="1.2"/><circle cx="194" cy="116" r="1.3"/>
        <circle cx="40" cy="238" r="1.1"/><circle cx="200" cy="248" r="1.4"/>
        <circle cx="62" cy="296" r="1"/><circle cx="178" cy="292" r="1.2"/>
      </g>

      <!-- 核心牌面象徵插畫 -->
      <g class="card-illustration-layer">
        ${illustration}
      </g>

      <!-- 底部燙金銘牌 -->
      <rect x="22" y="324" width="196" height="52" rx="9" fill="rgba(7,6,20,0.88)" stroke="url(#foil-${uid})" stroke-width="1.2"/>
      <text x="120" y="348" fill="#fdf3d7" font-size="17" font-weight="700" letter-spacing="2.5" text-anchor="middle" font-family="'Noto Serif TC', 'PMingLiU', serif">${card.name}</text>
      <text x="120" y="367" fill="url(#foil-${uid})" font-size="9.5" letter-spacing="1.4" text-anchor="middle" font-family="'Cinzel', Georgia, serif" opacity="0.9">${card.nameEn.toUpperCase()}</text>
    </svg>`;
  }

  return {
    renderCardBackSVG: renderCardBackSVG,
    renderCardFrontSVG: renderCardFrontSVG
  };
})();
