// ========================================
// GPT-5 Mini API Client
// ========================================

const GptClient = (() => {
  const DEFAULT_MODEL = 'gpt-5.4-mini';
  const DEFAULT_BASE_URL = 'https://gpt1.shupremium.com/v1';
  const STORAGE_KEY = 'pod_assistant_api_key';
  const STORAGE_BASE_URL = 'pod_assistant_base_url';
  const STORAGE_MODEL = 'pod_assistant_model';

  function getConfig() {
    return {
      model: localStorage.getItem(STORAGE_MODEL) || DEFAULT_MODEL,
      baseUrl: localStorage.getItem(STORAGE_BASE_URL) || DEFAULT_BASE_URL,
      apiKey: localStorage.getItem(STORAGE_KEY) || '',
    };
  }

  function setConfig(key, baseUrl, model) {
    if (key && key.trim()) localStorage.setItem(STORAGE_KEY, key.trim());
    else localStorage.removeItem(STORAGE_KEY);
    
    if (baseUrl && baseUrl.trim()) localStorage.setItem(STORAGE_BASE_URL, baseUrl.trim());
    else localStorage.removeItem(STORAGE_BASE_URL);
    
    if (model && model.trim()) localStorage.setItem(STORAGE_MODEL, model.trim());
    else localStorage.removeItem(STORAGE_MODEL);
  }

  function getApiKey() {
    return localStorage.getItem(STORAGE_KEY) || '';
  }

  function hasApiKey() {
    return !!getApiKey();
  }

  // ── Reasoning model detection (ported from AutoPost keyai_client) ────
  // Reasoning models (gpt-5*, o1*, o3*, o4*) require:
  //   - max_completion_tokens instead of max_tokens
  //   - NO temperature parameter
  const REASONING_PATTERNS = ['gpt-5', 'o1', 'o3', 'o4-mini'];
  const REASONING_TOKEN_MULTIPLIER = 6;

  // Retryable HTTP status codes (ported from AutoPost SSOT)
  const RETRYABLE_CODES = [429, 500, 502, 503, 504, 524];
  const MAX_RETRIES = 3;
  const RETRY_DELAY_MS = 2000;

  function isReasoningModel(modelName) {
    const lower = (modelName || '').toLowerCase();
    return REASONING_PATTERNS.some(p => lower.includes(p));
  }

  /**
   * Call GPT via the proxy endpoint.
   * - Auto-detects reasoning models and uses correct params
   * - Retries on 429/5xx/524 up to MAX_RETRIES times
   * @param {Array<{role: string, content: string}>} messages
   * @param {number} maxTokens
   * @returns {Promise<object>} Parsed JSON response
   */
  async function callGpt(messages, maxTokens = 4000) {
    const config = getConfig();

    if (!config.apiKey) {
      throw new Error(
        'API Key chưa được cấu hình. Vui lòng nhập API Key trong phần Setup → AI Settings.'
      );
    }

    const url = `${config.baseUrl}/chat/completions`;
    const reasoning = isReasoningModel(config.model);

    // Build request body with reasoning model awareness
    const body = {
      model: config.model,
      messages,
      // Internal proxy fields — server.js will strip these before forwarding
      _targetUrl: url,
      _apiKey: config.apiKey,
    };

    if (reasoning) {
      // Reasoning models: use max_completion_tokens, skip temperature
      body.max_completion_tokens = maxTokens * REASONING_TOKEN_MULTIPLIER;
    } else {
      // Standard models: use max_tokens + temperature
      body.max_tokens = maxTokens;
      body.temperature = 0.7;
    }

    // Retry loop
    let lastError = null;
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      let resp;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 180000);
        resp = await fetch('/api/gpt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
      } catch (err) {
        if (err.name === 'AbortError') {
          lastError = new Error(`GPT API timeout (attempt ${attempt}/${MAX_RETRIES}) — request mất hơn 180 giây.`);
          if (attempt < MAX_RETRIES) {
            console.warn(`[GptClient] Timeout, retrying in ${RETRY_DELAY_MS}ms...`);
            await _delay(RETRY_DELAY_MS);
            continue;
          }
          throw lastError;
        }
        throw new Error(
          `Không thể kết nối đến GPT API. Kiểm tra kết nối mạng.\n${err.message}`
        );
      }

      // ── Handle retryable status codes ──
      if (!resp.ok && RETRYABLE_CODES.includes(resp.status)) {
        let errMsg = `GPT API error: ${resp.status}`;
        try {
          const errBody = await resp.json();
          errMsg = errBody.error?.message || errMsg;
        } catch (_) { /* ignore */ }

        if (resp.status === 524) {
          errMsg = `Cloudflare timeout (524) — server GPT xử lý quá lâu (attempt ${attempt}/${MAX_RETRIES})`;
        }

        console.warn(`[GptClient] ${errMsg}. ${attempt < MAX_RETRIES ? 'Retrying...' : 'Giving up.'}`);
        lastError = new Error(errMsg);

        if (attempt < MAX_RETRIES) {
          const delay = RETRY_DELAY_MS * attempt; // Progressive delay
          await _delay(delay);
          continue;
        }
        throw new Error(`Error after ${MAX_RETRIES} attempts: ${errMsg}`);
      }

      // ── Non-retryable errors ──
      if (!resp.ok) {
        let errMsg = `GPT API error: ${resp.status}`;
        try {
          const errBody = await resp.json();
          errMsg = errBody.error?.message || errMsg;
        } catch (_) { /* ignore */ }

        if (resp.status === 401) {
          throw new Error('API Key không hợp lệ. Vui lòng kiểm tra lại API Key.');
        }
        if (resp.status === 403) {
          throw new Error('API Key hết quota hoặc bị khóa (403).');
        }
        throw new Error(errMsg);
      }

      // ── Success ──
      const payload = await resp.json();
      const message = payload.choices?.[0]?.message;

      if (!message?.content) {
        const refusal = message?.refusal;
        if (refusal) throw new Error(`Model từ chối: ${refusal}`);

        // Empty content is retryable
        lastError = new Error(
          `GPT trả về nội dung trống (attempt ${attempt}/${MAX_RETRIES}). Finish reason: ${payload.choices?.[0]?.finish_reason || 'unknown'}`
        );
        if (attempt < MAX_RETRIES) {
          console.warn(`[GptClient] Empty response, retrying...`);
          await _delay(RETRY_DELAY_MS);
          continue;
        }
        throw lastError;
      }

      // Log reasoning model info
      if (reasoning && attempt === 1) {
        console.log(`[GptClient] Reasoning model: ${config.model}, max_completion_tokens: ${body.max_completion_tokens}`);
      }
      if (attempt > 1) {
        console.log(`[GptClient] ✅ Succeeded on attempt ${attempt}/${MAX_RETRIES}`);
      }

      return extractJson(message.content);
    }

    throw lastError || new Error('GPT API call failed after all retries');
  }

  function _delay(ms) { return new Promise(r => setTimeout(r, ms)); }

  /**
   * Extract JSON from text that might contain reasoning/thinking text,
   * markdown code blocks, or other preamble before the actual JSON.
   * Handles reasoning models (gpt-5.4-mini, o1, o3) that output
   * chain-of-thought before the JSON response.
   */
  function extractJson(text) {
    text = text.trim();

    // Strip <think>...</think> blocks from reasoning models (gpt-5.4-mini, o3, etc.)
    text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

    // 1) Try direct parse (clean JSON response)
    try {
      return JSON.parse(text);
    } catch (_) { /* continue */ }

    // 2) Try extracting from markdown code block (```json ... ```)
    const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
    if (codeBlockMatch) {
      try {
        return JSON.parse(codeBlockMatch[1].trim());
      } catch (_) { /* continue */ }
    }

    // 3) Find the LAST complete JSON object using balanced braces
    //    (reasoning models put thinking text first, JSON at the end)
    const lastJson = findLastJsonObject(text);
    if (lastJson) {
      try {
        return JSON.parse(lastJson);
      } catch (_) { /* continue */ }
    }

    // 4) Try finding the FIRST JSON object (greedy fallback)
    const braceMatch = text.match(/\{[\s\S]*\}/);
    if (braceMatch) {
      try {
        return JSON.parse(braceMatch[0]);
      } catch (_) { /* continue */ }
    }

    throw new Error(
      `Không thể parse JSON từ GPT response. Preview: ${text.substring(0, 200)}...`
    );
  }

  /**
   * Find the last balanced JSON object {...} in text.
   * Walks backwards from the last '}' to find its matching '{'.
   */
  function findLastJsonObject(text) {
    let end = text.lastIndexOf('}');
    if (end === -1) return null;

    // Walk backwards to find matching opening brace
    let depth = 0;
    let inString = false;
    let escape = false;

    for (let i = end; i >= 0; i--) {
      const ch = text[i];

      if (escape) { escape = false; continue; }

      // Handle string boundaries (simplified — scan forward is more reliable)
      if (ch === '}' && !inString) depth++;
      if (ch === '{' && !inString) depth--;

      if (depth === 0) {
        const candidate = text.substring(i, end + 1);
        try {
          return JSON.parse(candidate) ? candidate : null;
        } catch (_) {
          // Not valid JSON at this position, keep searching
          depth = 1; // reset and continue
        }
      }
    }
    return null;
  }

  /**
   * Test API connection with a simple ping.
   * @returns {Promise<{success: boolean, message: string}>}
   */
  async function testConnection() {
    try {
      const result = await callGpt([
        { role: 'user', content: 'Reply with this json: {"status":"ok"}' },
      ], 500);
      return { success: true, message: 'Kết nối thành công!' };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  return { callGpt, getApiKey, setConfig, hasApiKey, testConnection, getConfig };
})();
