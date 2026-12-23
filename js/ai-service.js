// 星語塔羅 Starlight Tarot — 選配 Google Gemini AI 深度客製解牌與多輪追問服務
window.TarotAIService = (function () {
  const STORAGE_KEY = 'starlight_tarot_gemini_key';
  const STORAGE_MODEL = 'starlight_tarot_gemini_model';

  function getApiKey() {
    return (localStorage.getItem(STORAGE_KEY) || '').trim();
  }

  function getModel() {
    return localStorage.getItem(STORAGE_MODEL) || 'gemini-2.5-flash';
  }

  function saveConfig(key, model) {
    if (key && key.trim()) {
      localStorage.setItem(STORAGE_KEY, key.trim());
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    if (model) {
      localStorage.setItem(STORAGE_MODEL, model);
    }
  }

  function clearConfig() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function hasKey() {
    return getApiKey().length > 10;
  }

  // 安全簡易 Markdown 轉 HTML（支援標題、粗體、清單、段落）
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatMarkdown(md) {
    if (!md) return '';
    const lines = escapeHtml(md).split(/\r?\n/);
    const html = [];
    let inList = false;

    lines.forEach(rawLine => {
      const line = rawLine.trim();
      if (!line) {
        if (inList) {
          html.push('</ul>');
          inList = false;
        }
        return;
      }

      const inlineFormatted = line
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code>$1</code>');

      if (/^#{1,3}\s+/.test(inlineFormatted)) {
        if (inList) {
          html.push('</ul>');
          inList = false;
        }
        const titleText = inlineFormatted.replace(/^#{1,3}\s+/, '');
        html.push(`<h4>✦ ${titleText}</h4>`);
      } else if (/^[-*•]\s+/.test(inlineFormatted) || /^\d+\.\s+/.test(inlineFormatted)) {
        if (!inList) {
          html.push('<ul style="padding-left:20px; margin:8px 0;">');
          inList = true;
        }
        const itemText = inlineFormatted.replace(/^([-*•]|\d+\.)\s+/, '');
        html.push(`<li style="margin-bottom:6px;">${itemText}</li>`);
      } else {
        if (inList) {
          html.push('</ul>');
          inList = false;
        }
        html.push(`<p style="margin:0 0 11px;">${inlineFormatted}</p>`);
      }
    });

    if (inList) html.push('</ul>');
    return html.join('');
  }

  async function callGemini(contents, systemInstruction, overrideKey, overrideModel) {
    const apiKey = (overrideKey || getApiKey()).trim();
    const model = overrideModel || getModel();
    if (!apiKey) {
      throw new Error('尚未設定 Gemini API Key');
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const payload = {
      contents: contents,
      generationConfig: {
        temperature: 0.78,
        maxOutputTokens: 1600
      }
    };

    if (systemInstruction) {
      payload.systemInstruction = {
        parts: [{ text: systemInstruction }]
      };
    }

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const errMsg = (data && data.error && data.error.message) || `API 請求失敗 (HTTP ${resp.status})`;
      throw new Error(errMsg);
    }

    const text =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts
        ? data.candidates[0].content.parts.map(p => p.text || '').join('\n')
        : '';

    if (!text.trim()) {
      throw new Error('AI 未傳回有效解牌內容，請稍後再試。');
    }
    return text.trim();
  }

  async function testConnection(key, model) {
    const reply = await callGemini(
      [{ role: 'user', parts: [{ text: '請用一句繁體中文星辰祝福語回覆「連線成功」。' }] }],
      '你是溫柔神祕的星語塔羅占卜師。',
      key,
      model
    );
    return reply;
  }

  function buildSystemPrompt() {
    return [
      '你是「星語塔羅」的首席神秘星空塔羅占卜師，精通偉特塔羅象徵學、元素能量流動與心理諮商式溫柔引導。',
      '請全程使用優美、溫暖、清晰且具洞察力的【繁體中文】撰寫解讀，切勿宿命論恐嚇，而是給予賦權與具體可執行的方向。',
      '請依序包含以下結構（使用 ### 標題）：',
      '1. ### 星辰整體洞見（直指問題核心與整組牌陣的能量連動）',
      '2. ### 牌陣脈絡深度剖析（串聯各位置牌面的因果互動，而非單純背誦字典）',
      '3. ### 給你的具體行動指引與溫柔祝福（2～3 點可落實的建議）'
    ].join('\n');
  }

  function buildInitialReadingPrompt(readingSession) {
    const q = readingSession.question
      ? `求問者的具體問題：「${readingSession.question}」`
      : '求問者未輸入特定文字問題，請針對其所選主題提供當下最重要的宇宙指引。';

    const cardLines = readingSession.drawn.map((item, idx) => {
      const side = item.isReversed ? item.card.reversed : item.card.upright;
      return `${idx + 1}. 位置【${item.position.label}】（${item.position.desc}）：抽到《${item.card.name} / ${item.card.nameEn}》【${item.isReversed ? '逆位' : '正位'}】（${item.card.element}元素，關鍵字：${side.keywords.join('、')}）`;
    }).join('\n');

    return [
      `占卜主題：${readingSession.topicLabel}`,
      `使用牌陣：${readingSession.spreadName}`,
      q,
      '抽出的牌陣結果：',
      cardLines,
      '請針對求問者的情境與牌陣各位置的交互關係，給出細膩且貼近人心的客製化解讀。'
    ].join('\n');
  }

  return {
    getApiKey: getApiKey,
    getModel: getModel,
    saveConfig: saveConfig,
    clearConfig: clearConfig,
    hasKey: hasKey,
    formatMarkdown: formatMarkdown,
    testConnection: testConnection,
    callGemini: callGemini,
    buildSystemPrompt: buildSystemPrompt,
    buildInitialReadingPrompt: buildInitialReadingPrompt
  };
})();
