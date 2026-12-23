// 星語塔羅 Starlight Tarot — 核心互動引擎（星空粒子、水晶星音、洗牌抽牌、3D翻牌、圖鑑、日記與紀念卡匯出）
(function () {
  'use strict';

  const HISTORY_KEY = 'starlight_tarot_history_v1';
  const SOUND_KEY = 'starlight_tarot_sound_on';

  // ==================== 全域狀態 ====================
  const state = {
    activeView: 'sanctuary',
    topicId: 'general',
    spreadId: 'time_flow',
    deckMode: 'major', // 'major' (22) | 'full' (78)
    allowReversals: true,
    soundEnabled: localStorage.getItem(SOUND_KEY) !== 'false',
    shuffledDeck: [],
    currentSession: null, // { id, timestamp, topicId, topicLabel, spreadId, spreadName, question, drawn: [...], note, aiHtml, chatHistory }
    shuffleTimer: null,
    gallerySuit: 'all',
    galleryQuery: '',
    pendingAutoRunAI: false
  };

  // ==================== Web Audio 星辰水晶音效合成器（免外部音檔、完全離線可用） ====================
  const StarSound = (function () {
    let ctx = null;
    function getCtx() {
      if (!state.soundEnabled) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }

    function playTone(freq, delaySec, durationSec, vol, type) {
      const c = getCtx();
      if (!c) return;
      const now = c.currentTime + (delaySec || 0);
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol || 0.08, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (durationSec || 0.55));
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + (durationSec || 0.55) + 0.05);
    }

    return {
      playShuffle: function () {
        [392, 440, 523.25, 587.33, 659.25, 783.99].forEach((f, i) => {
          playTone(f, i * 0.07, 0.38, 0.045, 'sine');
        });
      },
      playPick: function () {
        playTone(659.25, 0, 0.35, 0.06, 'sine');
        playTone(987.77, 0.07, 0.45, 0.05, 'triangle');
      },
      playFlip: function (idx) {
        const base = [523.25, 659.25, 783.99, 1046.5];
        const shift = (idx || 0) * 32;
        base.forEach((f, i) => {
          playTone(f + shift, i * 0.06, 0.65, 0.055, i === 3 ? 'triangle' : 'sine');
        });
      }
    };
  })();

  // ==================== 動態夜空星河與翻牌金粉粒子特效 ====================
  const FX = (function () {
    const starCanvas = document.getElementById('starfield-canvas');
    const fxCanvas = document.getElementById('fx-canvas');
    const sCtx = starCanvas.getContext('2d');
    const fCtx = fxCanvas.getContext('2d');

    let width = 0;
    let height = 0;
    let stars = [];
    let meteors = [];
    let particles = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;

      [starCanvas, fxCanvas].forEach(c => {
        c.width = width * dpr;
        c.height = height * dpr;
      });
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      initStars();
    }

    function initStars() {
      const count = Math.min(160, Math.max(75, Math.floor((width * height) / 9500)));
      const colors = ['#ffffff', '#fbe6a7', '#d2dcff', '#e8c7ff'];
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.55 + 0.35,
        alpha: Math.random(),
        speed: Math.random() * 0.018 + 0.004,
        color: colors[Math.floor(Math.random() * colors.length)]
      }));
    }

    function maybeSpawnMeteor() {
      if (meteors.length < 1 && Math.random() < 0.006) {
        meteors.push({
          x: Math.random() * width * 0.8 + width * 0.15,
          y: Math.random() * height * 0.3,
          len: Math.random() * 85 + 55,
          vx: -(Math.random() * 5 + 5.5),
          vy: Math.random() * 3.5 + 3,
          life: 1
        });
      }
    }

    function spawnGoldBurst(x, y, count) {
      const total = count || 34;
      const palette = ['#fff3c4', '#f4cb6e', '#e0a93b', '#b89aff', '#ffffff'];
      for (let i = 0; i < total; i++) {
        const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.4;
        const speed = Math.random() * 4.4 + 1.2;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.7,
          r: Math.random() * 2.8 + 1.1,
          life: 1,
          decay: Math.random() * 0.018 + 0.014,
          color: palette[Math.floor(Math.random() * palette.length)]
        });
      }
    }

    function animate() {
      // 背景星河
      sCtx.clearRect(0, 0, width, height);
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        st.alpha += st.speed;
        const twinkle = 0.25 + Math.abs(Math.sin(st.alpha)) * 0.75;
        sCtx.globalAlpha = twinkle;
        sCtx.fillStyle = st.color;
        sCtx.beginPath();
        sCtx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        sCtx.fill();
      }

      maybeSpawnMeteor();
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life -= 0.02;
        if (m.life <= 0 || m.x < -100 || m.y > height + 100) {
          meteors.splice(i, 1);
          continue;
        }
        const grad = sCtx.createLinearGradient(m.x, m.y, m.x - m.vx * 10, m.y - m.vy * 10);
        grad.addColorStop(0, `rgba(251, 230, 167, ${m.life})`);
        grad.addColorStop(1, 'rgba(251, 230, 167, 0)');
        sCtx.globalAlpha = 1;
        sCtx.strokeStyle = grad;
        sCtx.lineWidth = 1.6;
        sCtx.beginPath();
        sCtx.moveTo(m.x, m.y);
        sCtx.lineTo(m.x - m.vx * 10, m.y - m.vy * 10);
        sCtx.stroke();
      }

      // 前景金粉星塵
      fCtx.clearRect(0, 0, width, height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045;
        p.vx *= 0.98;
        p.life -= p.decay;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        fCtx.globalAlpha = p.life;
        fCtx.fillStyle = p.color;
        fCtx.beginPath();
        fCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        fCtx.fill();
      }

      requestAnimationFrame(animate);
    }

    window.addEventListener('resize', resize);
    resize();
    requestAnimationFrame(animate);

    return { spawnGoldBurst: spawnGoldBurst };
  })();

  // ==================== 工具函式 ====================
  function showToast(msg) {
    const el = document.getElementById('toast-msg');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function secureRandomInt(max) {
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function computeLunarPhaseText(date) {
    // 以基準朔月 2000-01-06 18:14 UTC 推算真實朔望月週期 (29.53058867 天)
    const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
    const synodic = 29.53058867 * 24 * 3600 * 1000;
    const phase = (((date.getTime() - knownNewMoon) % synodic) + synodic) % synodic / synodic;
    if (phase < 0.0625 || phase >= 0.9375) return '🌑 新月（許願與播種之夜）';
    if (phase < 0.1875) return '🌒 眉月（萌芽與起步之光）';
    if (phase < 0.3125) return '🌓 上弦月（行動與突破時刻）';
    if (phase < 0.4375) return '🌔 盈凸月（聚焦與精進能量）';
    if (phase < 0.5625) return '🌕 滿月（直覺與顯化巔峰）';
    if (phase < 0.6875) return '🌖 虧凸月（感恩與分享智慧）';
    if (phase < 0.8125) return '🌗 下弦月（釋放與斷捨離）';
    return '🌘 殘月（靜心沉澱與療癒）';
  }

  function updateCosmicDateBanner() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const pill = document.getElementById('cosmic-date-pill');
    pill.textContent = `${y}.${m}.${d} ・ ${computeLunarPhaseText(now)}`;
  }

  // ==================== 歷史日記儲存管理 ====================
  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveSessionToHistory(session) {
    if (!session) return;
    const list = loadHistory();
    const serialized = {
      id: session.id,
      timestamp: session.timestamp,
      topicId: session.topicId,
      topicLabel: session.topicLabel,
      spreadId: session.spreadId,
      spreadName: session.spreadName,
      question: session.question,
      note: session.note || '',
      aiHtml: session.aiHtml || '',
      drawn: session.drawn.map(d => ({
        cardId: d.card.id,
        isReversed: d.isReversed,
        position: d.position
      }))
    };

    const existingIdx = list.findIndex(item => item.id === session.id);
    if (existingIdx >= 0) {
      list[existingIdx] = serialized;
    } else {
      list.unshift(serialized);
    }
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 50)));
  }

  // ==================== Stage 1: 初始化設定介面 ====================
  function renderTopics() {
    const wrap = document.getElementById('topic-chips');
    wrap.innerHTML = window.TAROT_TOPICS.map(t => `
      <button type="button" class="topic-chip ${t.id === state.topicId ? 'active' : ''}" data-topic="${t.id}">
        <span>${t.icon}</span>
        <span>${t.label}</span>
      </button>
    `).join('');

    wrap.querySelectorAll('.topic-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        state.topicId = btn.dataset.topic;
        if (state.topicId === 'love' && state.spreadId !== 'single') {
          // 若選感情且尚未刻意選其他，保留彈性但可提示戀人牌陣
        }
        renderTopics();
        renderSamplePrompts();
      });
    });
  }

  function renderSamplePrompts() {
    const topic = window.TAROT_TOPICS.find(t => t.id === state.topicId) || window.TAROT_TOPICS[0];
    const wrap = document.getElementById('sample-prompts');
    wrap.innerHTML =
      `<span class="sample-hint-label">靈感提問：</span>` +
      topic.samples.map(s => `<button type="button" class="sample-chip">${escapeHtml(s)}</button>`).join('');

    wrap.querySelectorAll('.sample-chip').forEach((chip, idx) => {
      chip.addEventListener('click', () => {
        const input = document.getElementById('question-input');
        input.value = topic.samples[idx];
        input.focus();
      });
    });
  }

  function renderSpreads() {
    const grid = document.getElementById('spreads-grid');
    const spreads = Object.values(window.TAROT_SPREADS);
    grid.innerHTML = spreads.map(sp => `
      <div class="spread-card ${sp.id === state.spreadId ? 'selected' : ''}" data-spread="${sp.id}" role="button" tabindex="0">
        <div class="spread-card-top">
          <span class="spread-name">${sp.name}</span>
          <span class="spread-badge">${sp.badge}</span>
        </div>
        <p class="spread-desc">${sp.desc}</p>
        <div class="spread-slots-preview">
          ${sp.positions.map((p, i) => `<span class="slot-mini-tag">${i + 1}. ${p.label}</span>`).join('')}
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('.spread-card').forEach(cardEl => {
      const selectSpread = () => {
        state.spreadId = cardEl.dataset.spread;
        if (state.spreadId === 'love_orbit' && state.topicId === 'general') {
          state.topicId = 'love';
          renderTopics();
          renderSamplePrompts();
        }
        renderSpreads();
      };
      cardEl.addEventListener('click', selectSpread);
      cardEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectSpread();
        }
      });
    });
  }

  function switchStage(stageId) {
    ['stage-setup', 'stage-draw', 'stage-reveal'].forEach(id => {
      document.getElementById(id).classList.toggle('active', id === stageId);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== Stage 2: 洗牌與扇形抽牌儀式 ====================
  function startShuffleRitual() {
    const spread = window.TAROT_SPREADS[state.spreadId];
    const topic = window.TAROT_TOPICS.find(t => t.id === state.topicId) || window.TAROT_TOPICS[0];
    const question = document.getElementById('question-input').value.trim();
    state.allowReversals = document.getElementById('toggle-reversals').checked;

    const pool = state.deckMode === 'full' ? window.ALL_TAROT_CARDS : window.MAJOR_ARCANA;
    state.shuffledDeck = shuffleArray(pool).map(card => ({
      card: card,
      isReversed: state.allowReversals ? secureRandomInt(100) < 42 : false,
      picked: false
    }));

    state.currentSession = {
      id: 'rd-' + Date.now() + '-' + secureRandomInt(9999),
      timestamp: Date.now(),
      topicId: topic.id,
      topicLabel: topic.label,
      spreadId: spread.id,
      spreadName: spread.name,
      question: question,
      drawn: [],
      note: '',
      aiHtml: '',
      chatHistory: []
    };

    const qSummary = question ? `「${escapeHtml(question)}」` : '（默念於心的當下指引）';
    document.getElementById('ritual-summary-text').innerHTML =
      `<strong>${spread.name}</strong> ・ ${topic.label} ・ 提問：${qSummary}`;

    // 顯示 5 張動態星軌洗牌卡背
    const backSvg = window.TarotCardArt.renderCardBackSVG();
    const arena = document.getElementById('shuffle-arena');
    arena.innerHTML = `<div class="shuffle-orbit">${Array.from({ length: 5 }, () => `<div class="shuffle-card-ghost">${backSvg}</div>`).join('')}</div>`;

    document.getElementById('shuffle-phase').style.display = 'block';
    document.getElementById('draw-interactive-zone').style.display = 'none';

    switchStage('stage-draw');
    StarSound.playShuffle();

    clearTimeout(state.shuffleTimer);
    state.shuffleTimer = setTimeout(() => {
      openCardFanDeck();
    }, 1500);
  }

  function openCardFanDeck() {
    clearTimeout(state.shuffleTimer);
    document.getElementById('shuffle-phase').style.display = 'none';
    document.getElementById('draw-interactive-zone').style.display = 'block';

    renderDrawSlots();
    renderFanDeck();
  }

  function renderDrawSlots() {
    const spread = window.TAROT_SPREADS[state.spreadId];
    const drawnCount = state.currentSession.drawn.length;
    const backSvg = window.TarotCardArt.renderCardBackSVG();

    const slotsHtml = spread.positions.map((pos, idx) => {
      const isFilled = idx < drawnCount;
      const isTarget = idx === drawnCount;
      return `
        <div class="draw-slot ${isFilled ? 'filled' : ''} ${isTarget ? 'active-target' : ''}">
          <div class="draw-slot-frame">
            ${isFilled ? backSvg : `<span>${idx + 1}</span>`}
          </div>
          <div class="draw-slot-label">${pos.label}</div>
        </div>
      `;
    }).join('');

    document.getElementById('draw-slots-bar').innerHTML = slotsHtml;

    const hintEl = document.getElementById('draw-progress-hint');
    if (drawnCount < spread.cardCount) {
      const nextPos = spread.positions[drawnCount];
      hintEl.textContent = `請憑直覺挑選第 ${drawnCount + 1} / ${spread.cardCount} 張星牌 —— 對應位置【${nextPos.label}】`;
    } else {
      hintEl.textContent = '星牌已全數就位，即將開啟星辰牌桌...';
    }
  }

  function renderFanDeck() {
    const backSvg = window.TarotCardArt.renderCardBackSVG();
    const track = document.getElementById('deck-fan-track');
    track.innerHTML = state.shuffledDeck.map((entry, idx) => `
      <button type="button" class="fan-card-btn" data-deck-idx="${idx}" aria-label="抽取第 ${idx + 1} 張塔羅牌">
        ${backSvg}
      </button>
    `).join('');

    track.querySelectorAll('.fan-card-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        const idx = Number(btn.dataset.deckIdx);
        pickCardFromDeck(idx, btn, e);
      });
    });
  }

  function pickCardFromDeck(deckIdx, btnEl, evt) {
    const spread = window.TAROT_SPREADS[state.spreadId];
    const session = state.currentSession;
    if (!session || session.drawn.length >= spread.cardCount) return;

    const entry = state.shuffledDeck[deckIdx];
    if (!entry || entry.picked) return;
    entry.picked = true;

    if (btnEl) {
      btnEl.classList.add('picked');
      const rect = btnEl.getBoundingClientRect();
      FX.spawnGoldBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 22);
    } else if (evt) {
      FX.spawnGoldBurst(window.innerWidth / 2, window.innerHeight / 2, 22);
    }

    StarSound.playPick();

    const pos = spread.positions[session.drawn.length];
    session.drawn.push({
      card: entry.card,
      isReversed: entry.isReversed,
      position: pos,
      flipped: false
    });

    renderDrawSlots();

    if (session.drawn.length >= spread.cardCount) {
      document.getElementById('btn-quick-draw').disabled = true;
      setTimeout(() => {
        document.getElementById('btn-quick-draw').disabled = false;
        enterRevealStage();
      }, 480);
    }
  }

  function quickAutoDrawRemaining() {
    const spread = window.TAROT_SPREADS[state.spreadId];
    const session = state.currentSession;
    if (!session) return;

    const needed = spread.cardCount - session.drawn.length;
    if (needed <= 0) return;

    const availableIndices = [];
    state.shuffledDeck.forEach((item, idx) => {
      if (!item.picked) availableIndices.push(idx);
    });

    const chosen = shuffleArray(availableIndices).slice(0, needed);
    chosen.forEach((deckIdx, step) => {
      setTimeout(() => {
        const btn = document.querySelector(`.fan-card-btn[data-deck-idx="${deckIdx}"]`);
        pickCardFromDeck(deckIdx, btn);
      }, step * 210);
    });
  }

  // ==================== Stage 3: 3D 翻牌桌面與深度解析 ====================
  function enterRevealStage(restoredFromHistory, isSharedView) {
    const session = state.currentSession;
    if (!session) return;

    const sharedBanner = document.getElementById('shared-reading-banner');
    if (sharedBanner) {
      sharedBanner.style.display = isSharedView ? 'block' : 'none';
    }

    const qText = session.question ? `「${escapeHtml(session.question)}」` : '（當下宇宙能量指引）';
    document.getElementById('reveal-question-banner').innerHTML =
      `<strong>${escapeHtml(session.spreadName)}</strong> ・ ${escapeHtml(session.topicLabel)} ・ ${qText}`;

    document.getElementById('note-input').value = session.note || '';
    document.getElementById('individual-readings-list').innerHTML = '';
    document.getElementById('overall-synthesis-box').style.display = 'none';
    document.getElementById('ai-oracle-box').style.display = 'none';
    document.getElementById('post-reading-tools').style.display = 'none';
    document.getElementById('ai-response-container').innerHTML = session.aiHtml || '';
    document.getElementById('ai-followup-form').style.display = session.aiHtml ? 'flex' : 'none';
    document.getElementById('btn-flip-all').style.display = restoredFromHistory ? 'none' : 'inline-flex';

    renderSpreadTable();
    switchStage('stage-reveal');

    if (restoredFromHistory) {
      session.drawn.forEach((item, idx) => {
        item.flipped = true;
        appendSingleCardReading(item, idx);
      });
      finalizeFullSpreadReveal(true);
    }
  }

  function renderSpreadTable() {
    const session = state.currentSession;
    const backSvg = window.TarotCardArt.renderCardBackSVG();
    const table = document.getElementById('spread-table');

    table.innerHTML = session.drawn.map((item, idx) => {
      const frontSvg = window.TarotCardArt.renderCardFrontSVG(item.card);
      const orientClass = item.isReversed ? 'orient-reversed' : 'orient-upright';
      const orientText = item.isReversed ? '逆位' : '正位';

      return `
        <div class="spread-slot-column">
          <div class="slot-position-pill">${idx + 1}. ${escapeHtml(item.position.label)}</div>
          <div class="card-3d-scene ${item.flipped ? 'flipped' : ''}" data-slot-idx="${idx}" role="button" tabindex="0" aria-label="${escapeHtml(item.position.label)} 塔羅牌">
            <div class="card-3d-inner">
              <div class="card-face card-face-back">${backSvg}</div>
              <div class="card-face card-face-front ${item.isReversed ? 'is-reversed' : ''}">${frontSvg}</div>
            </div>
          </div>
          <div class="flipped-card-caption" id="slot-caption-${idx}">
            ${item.flipped ? `
              <div class="caption-title">
                <span>${escapeHtml(item.card.name)}</span>
                <span class="orient-badge ${orientClass}">${orientText}</span>
              </div>
              <div class="caption-sub">${escapeHtml(item.card.nameEn)} ・ ${item.card.element}元素</div>
            ` : `<div class="caption-sub">靜待揭曉...</div>`}
          </div>
        </div>
      `;
    }).join('');

    table.querySelectorAll('.card-3d-scene').forEach(scene => {
      const handleActivate = () => {
        const idx = Number(scene.dataset.slotIdx);
        const item = state.currentSession.drawn[idx];
        if (!item.flipped) {
          flipCardAtSlot(idx, scene);
        } else {
          openCardDetailModal(item.card, item.isReversed);
        }
      };
      scene.addEventListener('click', handleActivate);
      scene.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleActivate();
        }
      });
    });
  }

  function flipCardAtSlot(idx, sceneEl) {
    const session = state.currentSession;
    const item = session && session.drawn[idx];
    if (!item || item.flipped) return;

    item.flipped = true;
    const el = sceneEl || document.querySelector(`.card-3d-scene[data-slot-idx="${idx}"]`);
    if (el) {
      el.classList.add('flipped');
      const rect = el.getBoundingClientRect();
      FX.spawnGoldBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 38);
    }

    StarSound.playFlip(idx);

    const orientClass = item.isReversed ? 'orient-reversed' : 'orient-upright';
    const orientText = item.isReversed ? '逆位' : '正位';
    const captionEl = document.getElementById(`slot-caption-${idx}`);
    if (captionEl) {
      captionEl.innerHTML = `
        <div class="caption-title">
          <span>${escapeHtml(item.card.name)}</span>
          <span class="orient-badge ${orientClass}">${orientText}</span>
        </div>
        <div class="caption-sub">${escapeHtml(item.card.nameEn)} ・ ${item.card.element}元素</div>
      `;
    }

    appendSingleCardReading(item, idx);

    if (session.drawn.every(d => d.flipped)) {
      finalizeFullSpreadReveal(false);
    }
  }

  function flipAllRemainingCards() {
    const session = state.currentSession;
    if (!session) return;
    let step = 0;
    session.drawn.forEach((item, idx) => {
      if (!item.flipped) {
        setTimeout(() => flipCardAtSlot(idx), step * 270);
        step++;
      }
    });
  }

  function appendSingleCardReading(item, idx) {
    const session = state.currentSession;
    const side = item.isReversed ? item.card.reversed : item.card.upright;
    const orientClass = item.isReversed ? 'orient-reversed' : 'orient-upright';
    const orientText = item.isReversed ? '逆位' : '正位';
    const narrative = window.TarotSynthesis.buildPositionNarrative(
      item.card,
      item.isReversed,
      item.position,
      session.topicId
    );

    const defaultDim = ['love', 'career', 'wealth'].includes(session.topicId) ? session.topicId : 'general';
    const dimTexts = {
      general: side.general,
      love: side.love,
      career: side.career,
      wealth: side.wealth,
      advice: side.advice
    };

    const block = document.createElement('article');
    block.className = 'reading-card-block';
    block.innerHTML = `
      <div class="reading-block-header">
        <div class="reading-card-title-group">
          <span class="pos-tag">${idx + 1}. ${escapeHtml(item.position.label)}</span>
          <span class="reading-card-name">${escapeHtml(item.card.name)}</span>
          <span class="orient-badge ${orientClass}">${orientText}</span>
        </div>
        <div class="meta-badges">
          <span>${escapeHtml(item.card.roman)} ・ ${escapeHtml(item.card.nameEn)}</span>
          <span>｜</span>
          <span>${escapeHtml(item.card.element)}元素 ・ ${escapeHtml(item.card.astro)}</span>
        </div>
      </div>

      <div class="keyword-pills">
        ${side.keywords.map(k => `<span class="kw-pill"># ${escapeHtml(k)}</span>`).join('')}
      </div>

      <blockquote class="card-quote">「${escapeHtml(item.card.quote)}」</blockquote>

      <div class="narrative-box">${escapeHtml(narrative)}</div>

      <div class="dimension-tabs" role="tablist">
        <button type="button" class="dim-tab ${defaultDim === 'general' ? 'active' : ''}" data-dim="general">核心牌義</button>
        <button type="button" class="dim-tab ${defaultDim === 'love' ? 'active' : ''}" data-dim="love">感情戀愛</button>
        <button type="button" class="dim-tab ${defaultDim === 'career' ? 'active' : ''}" data-dim="career">事業工作</button>
        <button type="button" class="dim-tab ${defaultDim === 'wealth' ? 'active' : ''}" data-dim="wealth">財運投資</button>
        <button type="button" class="dim-tab" data-dim="advice">星辰建議</button>
      </div>
      <div class="dim-content">${escapeHtml(dimTexts[defaultDim])}</div>
    `;

    const contentBox = block.querySelector('.dim-content');
    block.querySelectorAll('.dim-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        block.querySelectorAll('.dim-tab').forEach(b => b.classList.remove('active'));
        tabBtn.classList.add('active');
        contentBox.textContent = dimTexts[tabBtn.dataset.dim] || side.general;
      });
    });

    document.getElementById('individual-readings-list').appendChild(block);
  }

  function finalizeFullSpreadReveal(skipAutoSave) {
    const session = state.currentSession;
    if (!session) return;

    document.getElementById('btn-flip-all').style.display = 'none';

    const spread = window.TAROT_SPREADS[session.spreadId];
    const topicObj = window.TAROT_TOPICS.find(t => t.id === session.topicId);
    const summary = window.TarotSynthesis.buildOverallSummary(session.drawn, spread, topicObj);

    const synthBox = document.getElementById('overall-synthesis-box');
    synthBox.className = 'synthesis-summary-panel';
    synthBox.style.display = 'block';
    synthBox.innerHTML = `
      <h3 class="section-label" style="margin-bottom:6px;">🌟 星盤整體能量總結（${escapeHtml(summary.topicLabel)}）</h3>
      <p style="margin:0; font-size:0.92rem; color:var(--text-secondary);">
        綜合牌陣中各張星牌的元素共振與正逆位流向，宇宙為你梳理出以下核心脈絡：
      </p>
      <div class="synthesis-grid">
        <div class="synth-item">
          <h4>🔥 主導元素：${escapeHtml(summary.dominantElement)}元素</h4>
          <p>${escapeHtml(summary.elementInsight)}</p>
        </div>
        <div class="synth-item">
          <h4>⚖️ 牌陣結構啟示</h4>
          <p>${escapeHtml(summary.arcanaInsight)}</p>
        </div>
        <div class="synth-item">
          <h4>🧭 正逆位能量流向</h4>
          <p>${escapeHtml(summary.flowInsight)}</p>
        </div>
        <div class="synth-item">
          <h4>✦ 星辰行動箴言</h4>
          <p>${escapeHtml(summary.closingAdvice)}</p>
        </div>
      </div>
    `;

    document.getElementById('ai-oracle-box').style.display = 'block';
    document.getElementById('post-reading-tools').style.display = 'block';
    updateAIStatusUI();

    if (!skipAutoSave) {
      saveSessionToHistory(session);
    }
  }

  // ==================== ✨ Gemini AI 深度客製解牌與追問 ====================
  function updateAIStatusUI() {
    const connected = window.TarotAIService.hasKey();
    const dot = document.getElementById('ai-status-dot');
    const txt = document.getElementById('ai-status-text');
    const btnRun = document.getElementById('btn-run-ai-reading');

    dot.classList.toggle('connected', connected);
    txt.textContent = connected ? 'AI 已就緒' : 'AI 占卜師';
    if (btnRun) {
      btnRun.innerHTML = connected ? '✨ 召喚 AI 深度解牌' : '🔑 設定金鑰啟用 AI 解牌';
    }
  }

  async function runAIOracleReading() {
    const session = state.currentSession;
    if (!session) return;

    if (!window.TarotAIService.hasKey()) {
      state.pendingAutoRunAI = true;
      openAISettingsModal();
      return;
    }

    const container = document.getElementById('ai-response-container');
    const btn = document.getElementById('btn-run-ai-reading');
    btn.disabled = true;
    container.innerHTML = `<div class="loading-stars"><span class="spin-star">✦</span><span>星辰 AI 占卜師正在凝視牌陣並撰寫專屬解讀...</span></div>`;

    try {
      const userPrompt = window.TarotAIService.buildInitialReadingPrompt(session);
      const sysPrompt = window.TarotAIService.buildSystemPrompt();
      const contents = [{ role: 'user', parts: [{ text: userPrompt }] }];

      const replyText = await window.TarotAIService.callGemini(contents, sysPrompt);
      session.chatHistory = [
        { role: 'user', parts: [{ text: userPrompt }] },
        { role: 'model', parts: [{ text: replyText }] }
      ];

      const formatted = window.TarotAIService.formatMarkdown(replyText);
      session.aiHtml = formatted;
      container.innerHTML = formatted;
      document.getElementById('ai-followup-form').style.display = 'flex';
      btn.textContent = '↻ 重新請 AI 解讀';
      saveSessionToHistory(session);
    } catch (err) {
      container.innerHTML = `<p style="color:#ff9ec0;">⚠️ AI 解牌連線失敗：${escapeHtml(err.message)}（可點擊右上角「AI 占卜師」檢查 API Key 設定）</p>`;
    } finally {
      btn.disabled = false;
    }
  }

  async function handleAIFollowup(e) {
    e.preventDefault();
    const session = state.currentSession;
    if (!session || !window.TarotAIService.hasKey()) return;

    const input = document.getElementById('ai-followup-input');
    const q = input.value.trim();
    if (!q) return;
    input.value = '';

    const container = document.getElementById('ai-response-container');
    const sendBtn = document.getElementById('btn-send-followup');
    sendBtn.disabled = true;

    const userBubble = `<div class="chat-bubble-user">追問：${escapeHtml(q)}</div>`;
    const loadingId = 'ai-load-' + Date.now();
    container.insertAdjacentHTML(
      'beforeend',
      `${userBubble}<div class="loading-stars" id="${loadingId}"><span class="spin-star">✦</span><span>占卜師正在感應星盤回應...</span></div>`
    );

    try {
      if (!session.chatHistory || session.chatHistory.length === 0) {
        session.chatHistory = [
          { role: 'user', parts: [{ text: window.TarotAIService.buildInitialReadingPrompt(session) }] }
        ];
      }
      session.chatHistory.push({ role: 'user', parts: [{ text: q }] });

      const replyText = await window.TarotAIService.callGemini(
        session.chatHistory,
        window.TarotAIService.buildSystemPrompt()
      );
      session.chatHistory.push({ role: 'model', parts: [{ text: replyText }] });

      const loader = document.getElementById(loadingId);
      if (loader) loader.remove();

      const replyHtml = `<div style="margin-top:8px; padding-top:8px; border-top:1px dashed rgba(229,190,103,0.2);">${window.TarotAIService.formatMarkdown(replyText)}</div>`;
      container.insertAdjacentHTML('beforeend', replyHtml);
      session.aiHtml = container.innerHTML;
      saveSessionToHistory(session);
    } catch (err) {
      const loader = document.getElementById(loadingId);
      if (loader) loader.outerHTML = `<p style="color:#ff9ec0;">⚠️ 追問失敗：${escapeHtml(err.message)}</p>`;
    } finally {
      sendBtn.disabled = false;
    }
  }

  // ==================== 朋友分享網站連結與牌陣結果連結 ====================
  function getCleanSiteUrl() {
    return window.location.href.split('#')[0];
  }

  async function shareWebsiteWithFriends() {
    const url = getCleanSiteUrl();
    const shareTitle = '星語塔羅 Starlight Tarot — 神秘星空線上塔羅占卜';
    const shareText = '我做了一個神秘星空塔羅占卜網站，內建 78 張塔羅牌與 3D 翻牌解析，快來抽一張看看你最近的運勢指引！✦';

    if (navigator.share && /^https?:/i.test(url)) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: url });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    const copyMsg = `${shareText}\n${url}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(copyMsg);
      showToast('📤 已複製網站邀請連結，可直接貼給朋友試玩！');
    } else {
      showToast('請複製瀏覽器網址列分享給朋友：' + url);
    }
  }

  function buildReadingShareUrl(session) {
    const payload = {
      s: session.spreadId,
      t: session.topicId,
      q: (session.question || '').slice(0, 120),
      d: session.drawn.map(item => [item.card.id, item.isReversed ? 1 : 0])
    };
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    return `${getCleanSiteUrl()}#share=${encoded}`;
  }

  async function shareReadingLinkWithFriends() {
    const session = state.currentSession;
    if (!session) return;
    const shareUrl = buildReadingShareUrl(session);
    const summaryCards = session.drawn.map(x => `${x.card.name}(${x.isReversed ? '逆' : '正'})`).join('、');
    const text = `✦ 我在「星語塔羅」抽到了【${summaryCards}】！點開連結看看完整牌陣解析，你也可以自己抽一組：`;

    if (navigator.share && /^https?:/i.test(shareUrl)) {
      try {
        await navigator.share({ title: '我的星語塔羅占卜結果', text: text, url: shareUrl });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    const fullCopy = `${text}\n${shareUrl}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(fullCopy);
      showToast('🔗 已複製你的牌陣結果專屬網址，快貼給朋友看吧！');
    } else {
      window.location.hash = shareUrl.split('#')[1];
      showToast('已更新網址列，複製網址即可分享給朋友！');
    }
  }

  function tryHydrateSharedReadingFromHash() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#share=')) return false;
    try {
      let b64 = hash.slice('#share='.length).replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4 !== 0) b64 += '=';
      const jsonStr = decodeURIComponent(escape(atob(b64)));
      const data = JSON.parse(jsonStr);
      const spread = window.TAROT_SPREADS[data.s];
      const topic = window.TAROT_TOPICS.find(t => t.id === data.t) || window.TAROT_TOPICS[0];
      if (!spread || !Array.isArray(data.d) || data.d.length === 0) return false;

      const drawn = data.d.slice(0, spread.cardCount).map((pair, idx) => {
        const card = window.ALL_TAROT_CARDS.find(c => c.id === pair[0]) || window.MAJOR_ARCANA[0];
        return {
          card: card,
          isReversed: Boolean(pair[1]),
          position: spread.positions[idx] || spread.positions[0],
          flipped: true
        };
      });

      state.currentSession = {
        id: 'shared-' + Date.now(),
        timestamp: Date.now(),
        topicId: topic.id,
        topicLabel: topic.label,
        spreadId: spread.id,
        spreadName: spread.name,
        question: String(data.q || ''),
        note: '',
        aiHtml: '',
        chatHistory: [],
        drawn: drawn
      };

      enterRevealStage(true, true);
      return true;
    } catch (e) {
      return false;
    }
  }

  // ==================== 複製文字與下載星空占卜紀念卡 ====================
  function copyReadingToClipboard() {
    const session = state.currentSession;
    if (!session) return;

    const dateStr = new Date(session.timestamp).toLocaleString('zh-TW');
    const lines = [
      `✦ 星語塔羅 Starlight Tarot 占卜紀錄 ✦`,
      `時間：${dateStr}`,
      `主題：${session.topicLabel} ｜ 牌陣：${session.spreadName}`,
      `提問：${session.question || '（當下宇宙指引）'}`,
      `----------------------------------------`
    ];

    session.drawn.forEach((item, i) => {
      const side = item.isReversed ? item.card.reversed : item.card.upright;
      const orient = item.isReversed ? '逆位' : '正位';
      lines.push(`【${i + 1}. ${item.position.label}】${item.card.name}（${orient}）- ${item.card.nameEn}`);
      lines.push(`關鍵字：${side.keywords.join('、')}`);
      lines.push(`指引：${window.TarotSynthesis.buildPositionNarrative(item.card, item.isReversed, item.position, session.topicId)}`);
      lines.push('');
    });

    if (session.note) {
      lines.push(`個人感悟：${session.note}`);
    }

    const fullText = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(fullText).then(() => showToast('✦ 已複製完整解牌文字至剪貼簿！'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = fullText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('✦ 已複製完整解牌文字！');
    }
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const chars = Array.from(text || '');
    let line = '';
    let lineCount = 0;
    let curY = y;

    for (let i = 0; i < chars.length; i++) {
      const testLine = line + chars[i];
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        lineCount++;
        if (maxLines && lineCount >= maxLines) {
          ctx.fillText(line.slice(0, -1) + '…', x, curY);
          return curY + lineHeight;
        }
        ctx.fillText(line, x, curY);
        line = chars[i];
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, x, curY);
      curY += lineHeight;
    }
    return curY;
  }

  function downloadSouvenirCard() {
    const session = state.currentSession;
    if (!session) return;

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');

    // 夜空漸層底色
    const bg = ctx.createLinearGradient(0, 0, 0, 1350);
    bg.addColorStop(0, '#090b22');
    bg.addColorStop(0.5, '#141238');
    bg.addColorStop(1, '#070818');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // 星點裝飾
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(251,230,167,0.75)' : 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(Math.random() * 1080, Math.random() * 1350, Math.random() * 2 + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 雙層燙金邊框
    ctx.strokeStyle = '#e5be67';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, 1008, 1278);
    ctx.strokeStyle = 'rgba(229, 190, 103, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(50, 50, 980, 1250);

    // 標題
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbe6a7';
    ctx.font = 'bold 46px "Noto Serif TC", Georgia, serif';
    ctx.fillText('✦ 星語塔羅 STARLIGHT TAROT ✦', 540, 128);

    const dateStr = new Date(session.timestamp).toLocaleDateString('zh-TW');
    ctx.fillStyle = '#c5bedb';
    ctx.font = '24px "Noto Sans TC", sans-serif';
    ctx.fillText(`${dateStr} ｜ ${session.spreadName} ｜ ${session.topicLabel}`, 540, 174);

    // 問題框
    const qDisplay = session.question ? `提問：「${session.question}」` : '提問：傾聽宇宙當下的核心指引';
    ctx.fillStyle = '#f6f1e5';
    ctx.font = '26px "Noto Sans TC", sans-serif';
    wrapCanvasText(ctx, qDisplay, 540, 232, 860, 38, 2);

    // 繪製抽出的牌卡視覺方塊
    const count = session.drawn.length;
    const cardW = count === 1 ? 260 : 250;
    const cardH = count === 1 ? 410 : 390;
    const gap = 46;
    const totalW = count * cardW + (count - 1) * gap;
    const startX = (1080 - totalW) / 2;
    const cardY = 305;

    session.drawn.forEach((item, idx) => {
      const x = startX + idx * (cardW + gap);
      const side = item.isReversed ? item.card.reversed : item.card.upright;

      // 位置標籤
      ctx.fillStyle = '#fbe6a7';
      ctx.font = 'bold 24px "Noto Serif TC", serif';
      ctx.fillText(`${idx + 1}. ${item.position.label}`, x + cardW / 2, cardY - 16);

      // 牌框
      const cGrad = ctx.createLinearGradient(x, cardY, x + cardW, cardY + cardH);
      cGrad.addColorStop(0, '#1c1847');
      cGrad.addColorStop(1, '#0b0a20');
      ctx.fillStyle = cGrad;
      ctx.fillRect(x, cardY, cardW, cardH);
      ctx.strokeStyle = '#e5be67';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, cardY, cardW, cardH);
      ctx.strokeStyle = 'rgba(251,230,167,0.4)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 10, cardY + 10, cardW - 20, cardH - 20);

      // 羅馬數字與中央星芒
      ctx.fillStyle = '#e5be67';
      ctx.font = '20px Georgia, serif';
      ctx.fillText(item.card.roman, x + cardW / 2, cardY + 46);

      ctx.font = '64px serif';
      ctx.fillStyle = 'rgba(251,230,167,0.88)';
      ctx.fillText(item.isReversed ? '✧' : '✦', x + cardW / 2, cardY + 185);

      // 牌名與正逆位
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 32px "Noto Serif TC", serif';
      ctx.fillText(item.card.name, x + cardW / 2, cardY + 265);

      ctx.fillStyle = item.isReversed ? '#ff9ec0' : '#7bf2b9';
      ctx.font = 'bold 22px "Noto Sans TC", sans-serif';
      ctx.fillText(item.isReversed ? '【逆位 Reversed】' : '【正位 Upright】', x + cardW / 2, cardY + 306);

      ctx.fillStyle = '#d8c593';
      ctx.font = '19px "Noto Sans TC", sans-serif';
      ctx.fillText(side.keywords.slice(0, 2).join(' ・ '), x + cardW / 2, cardY + 352);
    });

    // 下方各牌精要解讀與總結箴言
    let textY = cardY + cardH + 68;
    ctx.textAlign = 'left';
    session.drawn.forEach((item, idx) => {
      const side = item.isReversed ? item.card.reversed : item.card.upright;
      const orient = item.isReversed ? '逆位' : '正位';
      ctx.fillStyle = '#fbe6a7';
      ctx.font = 'bold 24px "Noto Serif TC", serif';
      ctx.fillText(`✦ ${item.position.label} — ${item.card.name}（${orient}）`, 92, textY);
      textY += 34;

      ctx.fillStyle = '#dcd6ec';
      ctx.font = '21px "Noto Sans TC", sans-serif';
      const brief = window.TarotSynthesis.getTopicText(item.card, item.isReversed, session.topicId);
      textY = wrapCanvasText(ctx, brief, 92, textY, 896, 32, count === 1 ? 5 : 2) + 20;
    });

    const lastItem = session.drawn[session.drawn.length - 1];
    const finalAdvice = (lastItem.isReversed ? lastItem.card.reversed : lastItem.card.upright).advice;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbe6a7';
    ctx.font = 'italic 24px "Noto Serif TC", serif';
    wrapCanvasText(ctx, `「星辰箴言：${finalAdvice}」`, 540, 1252, 900, 34, 2);

    const link = document.createElement('a');
    link.download = `星語塔羅紀念卡_${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('🖼️ 已為你生成並下載星空占卜紀念卡！');
  }

  // ==================== 視圖二：78 張塔羅牌義圖鑑 ====================
  function renderGallery() {
    const grid = document.getElementById('gallery-grid');
    const q = state.galleryQuery.trim().toLowerCase();

    const filtered = window.ALL_TAROT_CARDS.filter(card => {
      if (state.gallerySuit !== 'all' && card.suit !== state.gallerySuit) return false;
      if (!q) return true;
      const hay = [
        card.name,
        card.nameEn,
        card.roman,
        card.element,
        card.astro,
        card.upright.keywords.join(' '),
        card.reversed.keywords.join(' ')
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">找不到符合「${escapeHtml(state.galleryQuery)}」的塔羅牌</div>`;
      return;
    }

    grid.innerHTML = filtered.map(card => `
      <div class="gallery-item" data-card-id="${card.id}" role="button" tabindex="0">
        <div class="gallery-thumb">${window.TarotCardArt.renderCardFrontSVG(card)}</div>
        <div class="gallery-card-title">${escapeHtml(card.name)}</div>
        <div class="gallery-card-sub">${escapeHtml(card.roman)} ・ ${escapeHtml(card.nameEn)}</div>
      </div>
    `).join('');

    grid.querySelectorAll('.gallery-item').forEach(el => {
      const open = () => {
        const card = window.ALL_TAROT_CARDS.find(c => c.id === el.dataset.cardId);
        if (card) openCardDetailModal(card, false);
      };
      el.addEventListener('click', open);
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function openCardDetailModal(card, initialReversed) {
    let isRev = Boolean(initialReversed);
    const modal = document.getElementById('modal-card-detail');
    const content = document.getElementById('modal-card-content');

    function renderModalInner() {
      const side = isRev ? card.reversed : card.upright;
      content.innerHTML = `
        <div class="card-detail-layout">
          <div>
            <div class="card-detail-art ${isRev ? 'reversed-preview' : ''}">
              ${window.TarotCardArt.renderCardFrontSVG(card)}
            </div>
            <div style="text-align:center; margin-top:12px;">
              <div class="segmented-control">
                <button type="button" class="seg-btn ${!isRev ? 'active' : ''}" id="modal-btn-up">正位解析</button>
                <button type="button" class="seg-btn ${isRev ? 'active' : ''}" id="modal-btn-rev">逆位解析</button>
              </div>
            </div>
          </div>

          <div>
            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:6px;">
              <h3 id="modal-card-title" style="margin:0; font-family:var(--font-serif); font-size:1.45rem; color:var(--gold-bright);">
                ${escapeHtml(card.name)}
              </h3>
              <span class="orient-badge ${isRev ? 'orient-reversed' : 'orient-upright'}">${isRev ? '逆位' : '正位'}</span>
            </div>
            <div style="font-size:0.84rem; color:var(--text-muted); margin-bottom:12px;">
              ${escapeHtml(card.roman)} ・ ${escapeHtml(card.nameEn)} ｜ ${escapeHtml(card.element)}元素 ・ ${escapeHtml(card.astro)}
            </div>

            <div class="keyword-pills">
              ${side.keywords.map(k => `<span class="kw-pill"># ${escapeHtml(k)}</span>`).join('')}
            </div>

            <blockquote class="card-quote">「${escapeHtml(card.quote)}」</blockquote>

            <div style="display:flex; flex-direction:column; gap:10px; font-size:0.9rem;">
              <div><strong style="color:var(--gold-bright);">✦ 核心牌義：</strong>${escapeHtml(side.general)}</div>
              <div><strong style="color:#ff9ec0;">♡ 感情戀愛：</strong>${escapeHtml(side.love)}</div>
              <div><strong style="color:#8cd8ff;">⚜ 事業工作：</strong>${escapeHtml(side.career)}</div>
              <div><strong style="color:#7bf2b9;">◈ 財運投資：</strong>${escapeHtml(side.wealth)}</div>
              <div><strong style="color:#fbe6a7;">🧭 星辰建議：</strong>${escapeHtml(side.advice)}</div>
            </div>
          </div>
        </div>
      `;

      content.querySelector('#modal-btn-up').addEventListener('click', () => {
        isRev = false;
        renderModalInner();
      });
      content.querySelector('#modal-btn-rev').addEventListener('click', () => {
        isRev = true;
        renderModalInner();
      });
    }

    renderModalInner();
    modal.classList.add('open');
  }

  // ==================== 視圖三：占卜日記（歷史紀錄） ====================
  function renderHistory() {
    const list = loadHistory();
    document.getElementById('history-count-label').textContent = `共 ${list.length} 筆占卜紀錄`;
    const wrap = document.getElementById('history-list');

    if (list.length === 0) {
      wrap.innerHTML = `<div class="empty-state">目前還沒有占卜紀錄，前往「占卜聖殿」抽一張屬於你的今日星辰指引吧 ✦</div>`;
      return;
    }

    wrap.innerHTML = list.map(rec => {
      const dt = new Date(rec.timestamp).toLocaleString('zh-TW');
      const pills = rec.drawn.map(d => {
        const card = window.ALL_TAROT_CARDS.find(c => c.id === d.cardId);
        const cName = card ? card.name : d.cardId;
        const orient = d.isReversed ? '逆位' : '正位';
        return `<span class="kw-pill">${escapeHtml(d.position.label)}：${escapeHtml(cName)}（${orient}）</span>`;
      }).join('');

      return `
        <div class="history-card" data-rec-id="${rec.id}">
          <div class="history-top">
            <div>
              <strong style="color:var(--gold-bright); font-family:var(--font-serif);">${escapeHtml(rec.spreadName)}</strong>
              <span class="spread-badge" style="margin-left:8px;">${escapeHtml(rec.topicLabel)}</span>
            </div>
            <span class="history-date">${escapeHtml(dt)}</span>
          </div>
          <div style="font-size:0.93rem; color:var(--text-primary);">
            提問：${rec.question ? `「${escapeHtml(rec.question)}」` : '（當下宇宙指引）'}
          </div>
          <div class="history-drawn-pills">${pills}</div>
          ${rec.note ? `<div style="font-size:0.85rem; color:#e9d7a5; margin-bottom:10px;">📝 感悟筆記：${escapeHtml(rec.note)}</div>` : ''}
          <div style="display:flex; gap:10px; justify-content:flex-end;">
            <button type="button" class="btn-secondary btn-reopen-rec" style="padding:6px 15px; font-size:0.82rem;">回顧完整解牌</button>
            <button type="button" class="btn-secondary btn-del-rec" style="padding:6px 13px; font-size:0.82rem; color:#ff9ec0;">刪除</button>
          </div>
        </div>
      `;
    }).join('');

    wrap.querySelectorAll('.history-card').forEach(cardEl => {
      const recId = cardEl.dataset.recId;
      cardEl.querySelector('.btn-reopen-rec').addEventListener('click', () => {
        const rec = loadHistory().find(r => r.id === recId);
        if (!rec) return;
        const hydratedDrawn = rec.drawn.map(d => ({
          card: window.ALL_TAROT_CARDS.find(c => c.id === d.cardId) || window.MAJOR_ARCANA[0],
          isReversed: d.isReversed,
          position: d.position,
          flipped: true
        }));
        state.currentSession = {
          id: rec.id,
          timestamp: rec.timestamp,
          topicId: rec.topicId,
          topicLabel: rec.topicLabel,
          spreadId: rec.spreadId,
          spreadName: rec.spreadName,
          question: rec.question,
          note: rec.note || '',
          aiHtml: rec.aiHtml || '',
          chatHistory: [],
          drawn: hydratedDrawn
        };
        switchMainView('sanctuary');
        enterRevealStage(true);
      });

      cardEl.querySelector('.btn-del-rec').addEventListener('click', () => {
        const next = loadHistory().filter(r => r.id !== recId);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        renderHistory();
        showToast('已刪除該筆占卜紀錄');
      });
    });
  }

  // ==================== AI 設定彈窗控制 ====================
  function openAISettingsModal() {
    document.getElementById('input-gemini-key').value = window.TarotAIService.getApiKey();
    document.getElementById('select-gemini-model').value = window.TarotAIService.getModel();
    document.getElementById('ai-test-feedback').textContent = '';
    document.getElementById('modal-ai-settings').classList.add('open');
  }

  // ==================== 主導覽切換與事件綁定 ====================
  function switchMainView(viewName) {
    state.activeView = viewName;
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.getElementById('view-sanctuary').classList.toggle('active', viewName === 'sanctuary');
    document.getElementById('view-gallery').classList.toggle('active', viewName === 'gallery');
    document.getElementById('view-history').classList.toggle('active', viewName === 'history');

    if (viewName === 'gallery') renderGallery();
    if (viewName === 'history') renderHistory();
  }

  function updateSoundButtonUI() {
    document.getElementById('sound-icon').textContent = state.soundEnabled ? '🔊' : '🔇';
    document.getElementById('sound-label').textContent = state.soundEnabled ? '星音' : '靜音';
  }

  function bindEvents() {
    // 頂部導覽
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => switchMainView(btn.dataset.view));
    });

    document.getElementById('brand-home').addEventListener('click', () => {
      switchMainView('sanctuary');
      switchStage('stage-setup');
    });

    // 音效開關
    document.getElementById('btn-sound-toggle').addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      localStorage.setItem(SOUND_KEY, String(state.soundEnabled));
      updateSoundButtonUI();
      if (state.soundEnabled) StarSound.playPick();
      showToast(state.soundEnabled ? '🔊 已開啟星辰水晶音效' : '🔇 已切換為靜音模式');
    });

    // 牌組切換 (22 vs 78)
    document.querySelectorAll('.seg-btn[data-deck]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.deckMode = btn.dataset.deck;
        document.querySelectorAll('.seg-btn[data-deck]').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    // Stage 1 -> Stage 2 -> Stage 3
    document.getElementById('btn-start-ritual').addEventListener('click', startShuffleRitual);
    document.getElementById('btn-finish-shuffle').addEventListener('click', openCardFanDeck);
    document.getElementById('btn-back-setup').addEventListener('click', () => {
      clearTimeout(state.shuffleTimer);
      switchStage('stage-setup');
    });
    document.getElementById('btn-quick-draw').addEventListener('click', quickAutoDrawRemaining);
    document.getElementById('btn-flip-all').addEventListener('click', flipAllRemainingCards);

    const restartHandler = () => {
      if (window.location.hash.startsWith('#share=')) {
        history.replaceState(null, '', getCleanSiteUrl());
      }
      const sb = document.getElementById('shared-reading-banner');
      if (sb) sb.style.display = 'none';
      switchStage('stage-setup');
    };
    document.getElementById('btn-new-reading').addEventListener('click', restartHandler);
    document.getElementById('btn-restart-bottom').addEventListener('click', restartHandler);
    document.getElementById('btn-try-myself').addEventListener('click', restartHandler);
    document.getElementById('btn-share-site').addEventListener('click', shareWebsiteWithFriends);
    document.getElementById('btn-share-reading-link').addEventListener('click', shareReadingLinkWithFriends);

    // 筆記、複製與下載紀念卡
    document.getElementById('btn-save-note').addEventListener('click', () => {
      if (!state.currentSession) return;
      state.currentSession.note = document.getElementById('note-input').value.trim();
      saveSessionToHistory(state.currentSession);
      showToast('📝 占卜感悟筆記已儲存至占卜日記！');
    });
    document.getElementById('btn-copy-reading').addEventListener('click', copyReadingToClipboard);
    document.getElementById('btn-download-card').addEventListener('click', downloadSouvenirCard);

    // AI 解牌與設定
    document.getElementById('btn-ai-settings').addEventListener('click', () => {
      state.pendingAutoRunAI = false;
      openAISettingsModal();
    });
    document.getElementById('btn-run-ai-reading').addEventListener('click', runAIOracleReading);
    document.getElementById('ai-followup-form').addEventListener('submit', handleAIFollowup);

    document.getElementById('btn-toggle-key-vis').addEventListener('click', e => {
      const inp = document.getElementById('input-gemini-key');
      const isPwd = inp.type === 'password';
      inp.type = isPwd ? 'text' : 'password';
      e.currentTarget.textContent = isPwd ? '隱藏' : '顯示';
    });

    document.getElementById('btn-test-ai-key').addEventListener('click', async () => {
      const key = document.getElementById('input-gemini-key').value.trim();
      const model = document.getElementById('select-gemini-model').value;
      const fb = document.getElementById('ai-test-feedback');
      if (!key) {
        fb.style.color = '#ff9ec0';
        fb.textContent = '請先貼上 Gemini API Key 再測試連線。';
        return;
      }
      fb.style.color = 'var(--gold-bright)';
      fb.textContent = '✦ 正在與星辰 AI 測試連線...';
      try {
        const msg = await window.TarotAIService.testConnection(key, model);
        fb.style.color = '#7bf2b9';
        fb.textContent = `✓ 連線成功！占卜師回應：${msg}`;
      } catch (err) {
        fb.style.color = '#ff9ec0';
        fb.textContent = `✕ 連線失敗：${err.message}`;
      }
    });

    document.getElementById('btn-save-ai-key').addEventListener('click', () => {
      const key = document.getElementById('input-gemini-key').value.trim();
      const model = document.getElementById('select-gemini-model').value;
      window.TarotAIService.saveConfig(key, model);
      updateAIStatusUI();
      document.getElementById('modal-ai-settings').classList.remove('open');
      showToast(key ? '✨ 已儲存 Gemini AI 占卜師設定！' : '已更新設定');
      if (state.pendingAutoRunAI && key) {
        state.pendingAutoRunAI = false;
        runAIOracleReading();
      }
    });

    document.getElementById('btn-clear-ai-key').addEventListener('click', () => {
      window.TarotAIService.clearConfig();
      document.getElementById('input-gemini-key').value = '';
      document.getElementById('ai-test-feedback').textContent = '已清除本機儲存的 API Key。';
      updateAIStatusUI();
      showToast('已清除本機 API Key');
    });

    // 圖鑑搜尋與分類篩選
    document.getElementById('gallery-search').addEventListener('input', e => {
      state.galleryQuery = e.target.value;
      renderGallery();
    });
    document.querySelectorAll('#gallery-suit-filters .topic-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        state.gallerySuit = chip.dataset.suit;
        document.querySelectorAll('#gallery-suit-filters .topic-chip').forEach(c => c.classList.toggle('active', c === chip));
        renderGallery();
      });
    });

    // 清空歷史紀錄
    document.getElementById('btn-clear-history').addEventListener('click', () => {
      if (loadHistory().length === 0) return;
      localStorage.removeItem(HISTORY_KEY);
      renderHistory();
      showToast('已清空所有占卜日記紀錄');
    });

    // 彈窗關閉
    document.getElementById('close-card-modal').addEventListener('click', () => {
      document.getElementById('modal-card-detail').classList.remove('open');
    });
    document.getElementById('close-ai-modal').addEventListener('click', () => {
      document.getElementById('modal-ai-settings').classList.remove('open');
    });
    document.querySelectorAll('.modal-backdrop').forEach(bd => {
      bd.addEventListener('click', e => {
        if (e.target === bd) bd.classList.remove('open');
      });
    });
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.open').forEach(bd => bd.classList.remove('open'));
      }
    });
  }

  // ==================== 啟動應用 ====================
  function init() {
    updateCosmicDateBanner();
    updateSoundButtonUI();
    updateAIStatusUI();
    renderTopics();
    renderSamplePrompts();
    renderSpreads();
    bindEvents();
    tryHydrateSharedReadingFromHash();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
