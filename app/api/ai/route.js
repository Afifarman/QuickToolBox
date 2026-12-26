import { NextResponse } from 'next/server';
import { AI_SYSTEM_PROMPT, extractModelText } from '../../../lib/ai';
import { JARVIS_CORE_PRINCIPLES } from '../../../lib/jarvis-principles';
import { SITE_HOST } from '../../../lib/site-config';
import { getGeminiFallbackModels, selectGeminiModels } from '../../../lib/ai/gemini-models';
import { getClientKey, rateLimit } from '../../../lib/security/rate-limit';
import { classifyProviderError, logProviderFailure as logSafeProviderFailure } from '../../../lib/ai/provider-diagnostics';
import { getOmniRouteConfig, requestOmniRouteChat } from '../../../lib/ai/omniroute';

export const runtime = 'nodejs';
export const maxDuration = 60;

const PROMPT_LIMIT = 8000;
const PROVIDER_TIMEOUT_MS = 8000;
const GEMINI_MODEL_LIST_TIMEOUT_MS = 4000;
const MAX_GEMINI_MODEL_ATTEMPTS = 2;

function configuredProviders() {
  return {
    openai: Boolean(process.env.OPENAI_API_KEY),
    groq: Boolean(process.env.GROQ_API_KEY),
    gemini: Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_API_KEY),
    huggingface: Boolean(process.env.HF_TOKEN || process.env.HUGGINGFACEHUB_API_TOKEN),
    openrouter: Boolean(process.env.OPENROUTER_API_KEY),
    omniroute: Boolean(getOmniRouteConfig()),
  };
}

// Emit only provider name, HTTP status, and a coarse category. Never log prompts,
// credentials, headers, raw provider messages, or response bodies.
function logProviderFailure(provider, details = {}) {
  const error = details.error || (details.errorName ? { name: details.errorName } : undefined);
  const timedOut = details.timedOut === true || details.errorName === 'AbortError' || /timeout|timed out|abort/i.test(String(details.errorMessage || ''));
  logSafeProviderFailure(provider, {
    status: details.status,
    category: classifyProviderError({ status: details.status, error, timedOut }),
    model: typeof details.model === 'string' ? details.model : undefined,
  });
}

function errorDetails(error) {
  return {
    errorName: error?.name || 'Error',
    errorMessage: String(error?.message || 'Unknown provider error').slice(0, 200),
  };
}

function unique(items) {
  return [...new Set(items.filter(Boolean))];
}

async function fetchJson(url, options, timeoutMs = PROVIDER_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    let data = {};
    try {
      data = await response.json();
    } catch {
      data = {};
    }
    return { response, data };
  } finally {
    clearTimeout(timer);
  }
}

async function openaiCompatibleChat({ key, baseUrl, model, source, tokenField = 'max_tokens', temperature = 0.6 }, prompt, systemPrompt = AI_SYSTEM_PROMPT) {
  if (!key) return null;

  const { response, data } = await fetchJson(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      [tokenField]: 900,
      ...(temperature === null ? {} : { temperature }),
    }),
  });

  const text = extractModelText(data);
  if (response.ok && text) return { text, source, model };

  logProviderFailure(source, {
    model,
    status: response.status,
    errorMessage: typeof data?.error?.message === 'string'
      ? data.error.message.slice(0, 200)
      : (text ? 'Provider returned an unexpected response format' : 'Provider returned no usable text'),
  });
  // Quota and upstream outages are provider-wide; do not retry other model IDs.
  if (response.status === 429 || response.status >= 500) return { unavailable: true };
  return null;
}

async function omniRouteChat(prompt, systemPrompt = AI_SYSTEM_PROMPT) {
  // A custom gateway may be billable. Never call it unless the owner explicitly opts in.
  if (process.env.ENABLE_PAID_AI_FALLBACK !== 'true' || !getOmniRouteConfig()) return null;
  const result = await requestOmniRouteChat({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt },
    ],
    maxTokens: Number(process.env.OMNIROUTE_MAX_OUTPUT_TOKENS) || 2048,
    temperature: 0.6,
  });
  const text = extractModelText(result?.data);
  if (!text) throw new Error('OmniRoute returned no usable text.');
  return { text, source: 'omniroute', model: result.model };
}

async function openaiChat(prompt, systemPrompt = AI_SYSTEM_PROMPT) {
  // Paid providers stay disabled unless explicitly enabled by the site owner.
  if (process.env.ENABLE_PAID_AI_FALLBACK !== 'true') return null;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const models = unique([process.env.OPENAI_MODEL, 'gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o', 'gpt-5-mini']);
  for (const model of models) {
    const result = await openaiCompatibleChat({ key, baseUrl: 'https://api.openai.com/v1', model, source: 'openai' }, prompt, systemPrompt);
    if (result?.text) return result;
    if (result?.unavailable) return null;
  }
  return null;
}

async function groqChat(prompt, systemPrompt = AI_SYSTEM_PROMPT) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;

  // Ask this API key which models are currently active. This avoids repeatedly
  // calling retired IDs and handles account-specific model availability.
  let activeModels = [];
  try {
    const { response, data } = await fetchJson('https://api.groq.com/openai/v1/models', {
      method: 'GET',
      headers: { Authorization: `Bearer ${key}` },
    }, 6000);
    if (response.ok && Array.isArray(data?.data)) {
      activeModels = data.data
        .filter(item => item?.active !== false && typeof item?.id === 'string')
        .map(item => item.id);
    } else {
      logProviderFailure('groq-model-list', { status: response.status });
    }
  } catch (error) {
    logProviderFailure('groq-model-list', errorDetails(error));
  }

  const preferred = [
    process.env.GROQ_MODEL,
    'openai/gpt-oss-20b',
    'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant',
  ].filter(Boolean);
  const models = activeModels.length
    ? unique([...preferred.filter(model => activeModels.includes(model)), ...activeModels.filter(model => /chat|llama|qwen|gpt-oss/i.test(model))]).slice(0, 3)
    : unique(preferred.slice(1));

  for (const model of models) {
    const result = await openaiCompatibleChat({
      key,
      baseUrl: 'https://api.groq.com/openai/v1',
      model,
      source: 'groq',
      tokenField: 'max_completion_tokens',
      // Some Groq reasoning models reject custom temperature values.
      temperature: null,
    }, prompt, systemPrompt);
    if (result?.text) return result;
    if (result?.unavailable) return null;
  }
  return null;
}

async function geminiChat(prompt, systemPrompt = AI_SYSTEM_PROMPT) {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) return null;
  // Discover models available to this exact API key instead of assuming a
  // hard-coded model is enabled for every Google AI project.
  let availableModels = [];
  try {
    const { response: listResponse, data: listData } = await fetchJson(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000`,
      { method: 'GET', headers: { 'x-goog-api-key': key.trim() } },
      GEMINI_MODEL_LIST_TIMEOUT_MS,
    );
    if (listResponse.ok && Array.isArray(listData.models)) {
      availableModels = listData.models;
    } else {
      logProviderFailure('gemini-model-list', { status: listResponse.status });
    }
  } catch (error) {
    logProviderFailure('gemini-model-list', errorDetails(error));
  }

  // Prefer current stable Flash models. Gemini 2.x IDs are retired or restricted
  // and must never be used as hard-coded fallbacks (they can return 404 even if
  // ListModels still advertises them for a legacy project).
  const discovered = selectGeminiModels(availableModels, process.env.GEMINI_MODEL, MAX_GEMINI_MODEL_ATTEMPTS);
  const models = discovered.length
    ? discovered
    : getGeminiFallbackModels(process.env.GEMINI_MODEL, MAX_GEMINI_MODEL_ATTEMPTS);

  if (!models.length) {
    console.warn('[QuickToolBox AI] Gemini API key could not list any generateContent Flash models.');
    return null;
  }

  for (const model of models) {
    const { response, data } = await fetchJson(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key.trim(),
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 900, temperature: 0.6 },
        }),
      }
    );
    const text = extractModelText(data);
    if (response.ok && text) return { text, source: 'gemini', model };

    logProviderFailure('gemini', {
      model,
      status: response.status,
      errorMessage: typeof data?.error?.message === 'string'
        ? data.error.message.slice(0, 200)
        : (text ? 'Provider returned an unexpected response format' : 'Provider returned no usable text'),
    });

    // Retry another model only for likely model-specific configuration errors.
    // On overload, quota errors, or server errors, move to the next provider.
    if (response.status === 429 || response.status >= 500) return null;
  }
  return null;
}

async function huggingfaceChat(prompt, systemPrompt = AI_SYSTEM_PROMPT) {
  // Hugging Face Inference Providers can consume paid account credits.
  // Keep it disabled unless the owner explicitly opts in after checking billing.
  if (process.env.HF_ALLOW_BILLABLE_INFERENCE !== 'true') return null;
  const key = process.env.HF_TOKEN || process.env.HUGGINGFACEHUB_API_TOKEN;
  if (!key) return null;
  // Hugging Face's OpenAI-compatible router may only serve models/providers
  // currently available to this account; keep failures transparent.
  return openaiCompatibleChat({
    key,
    baseUrl: 'https://router.huggingface.co/v1',
    model: process.env.HF_MODEL || 'Qwen/Qwen2.5-7B-Instruct',
    source: 'huggingface',
  }, prompt, systemPrompt);
}

async function openrouterChat(prompt, { paid = false, systemPrompt = AI_SYSTEM_PROMPT } = {}) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return null;

  // Keep the default route strictly on OpenRouter's free-model router.
  // Paid model IDs are only used after an explicit environment opt-in.
  const allowPaid = process.env.ENABLE_PAID_AI_FALLBACK === 'true';
  if (paid && (!allowPaid || !process.env.OPENROUTER_MODEL)) return null;
  if (!paid && allowPaid && process.env.OPENROUTER_MODEL) return null;

  return openaiCompatibleChat({
    key,
    baseUrl: 'https://openrouter.ai/api/v1',
    model: paid ? process.env.OPENROUTER_MODEL : 'openrouter/free',
    source: paid ? 'openrouter-paid' : 'openrouter-free',
  }, prompt, systemPrompt);
}

export async function GET() {
  const providers = configuredProviders();
  const available = Object.values(providers).filter(Boolean).length;
  return NextResponse.json(
    {
      ok: true,
      available: available > 0,
      providersConfigured: available,
      statusMeaning: 'Configured keys only; this endpoint does not perform live provider health checks.',
    },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } },
  );
}

/**
 * Block browser requests coming from unrelated third-party sites. Requests
 * without an Origin header (server-to-server, curl) are still rate limited by
 * POST but are not used to embed this proxy inside another website.
 */
function isAllowedOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const { host, protocol } = new URL(origin);
    if (!['http:', 'https:'].includes(protocol)) return false;
    if (host === 'localhost:3000' || host === '127.0.0.1:3000') return true;
    if (host === SITE_HOST) return true;
    // Vercel preview deployments for this project.
    return host.endsWith('.vercel.app');
  } catch {
    return false;
  }
}

function rateHeaders(limit) {
  return {
    'X-RateLimit-Limit': String(20),
    'X-RateLimit-Remaining': String(limit.remaining ?? 0),
    'Cache-Control': 'no-store, max-age=0',
  };
}

export async function POST(request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json(
      { error: 'This AI endpoint cannot be called from another website.' },
      { status: 403, headers: { 'Cache-Control': 'no-store, max-age=0' } },
    );
  }

  const limit = rateLimit(getClientKey(request, 'ai'), { limit: 20, windowMs: 10 * 60 * 1000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many AI requests. Please try again later.' },
      {
        status: 429,
        headers: {
          ...rateHeaders(limit),
          'Retry-After': String(limit.retryAfter),
        },
      },
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const prompt = String(body?.prompt || '').trim();
    if (!prompt) return NextResponse.json({ error: 'Prompt is required.' }, { status: 400, headers: rateHeaders(limit) });


    const clipped = prompt.slice(0, PROMPT_LIMIT);
    // JARVIS principles are trusted server-side system instructions, never client-supplied prompt text.
    const systemPrompt = body?.assistant === 'jarvis'
      ? `${AI_SYSTEM_PROMPT}\n\n${JARVIS_CORE_PRINCIPLES}\n\nYou are JARVIS inside QuickToolBox. Reply in the user's language. Never claim an action was performed unless a connected, authorized tool confirms it. This chat endpoint is read-only.`
      : AI_SYSTEM_PROMPT;
    // Free-first order. OpenRouter's free router only selects free models.
    // Paid OpenAI / custom OpenRouter models require an explicit opt-in.
    // Optional paid routes are attempted only after the free-tier routes.
    // Hugging Face remains opt-in because inference may consume paid credits.
    const runners = [
      // Free-tier providers first. Any custom or explicitly billable route is opt-in only.
      ['gemini', geminiChat],
      ['groq', groqChat],
      ['openrouter-free', (prompt, systemPrompt) => openrouterChat(prompt, { systemPrompt })],
      ['omniroute-opt-in', omniRouteChat],
      ['openai-paid-opt-in', openaiChat],
      ['huggingface-opt-in', huggingfaceChat],
      ['openrouter-paid-opt-in', (prompt, systemPrompt) => openrouterChat(prompt, { paid: true, systemPrompt })],
    ];
    const providerFailures = [];

    for (const [provider, run] of runners) {
      try {
        const result = await run(clipped, systemPrompt);
        if (result?.text) return NextResponse.json(result, { headers: rateHeaders(limit) });
      } catch (error) {
        const details = errorDetails(error);
        logProviderFailure(provider, details);
        providerFailures.push({ provider, reason: /abort|timeout/i.test(`${details.errorName} ${details.errorMessage}`) ? 'timeout' : 'request_failed' });
      }
    }

    const available = Object.entries(configuredProviders()).filter(([, configured]) => configured).map(([provider]) => provider);
    console.warn('[QuickToolBox AI] No configured provider returned a usable response.', { configuredProviders: available, failures: providerFailures });
    const failureHint = providerFailures.some(item => item.reason === 'timeout')
      ? 'An AI provider timed out. Please retry shortly.'
      : 'AI providers rejected the request or are unavailable. Verify the key, model access, and quota in the provider dashboard.';
    return NextResponse.json(
      { error: available.length ? failureHint : 'No AI provider is configured. Add a valid provider API key in Vercel Environment Variables.' },
      { status: available.length ? 502 : 503, headers: rateHeaders(limit) },
    );
  } catch (error) {
    logProviderFailure('request', errorDetails(error));
    return NextResponse.json(
      { error: 'The AI request could not be completed. Please try again later.' },
      { status: 500, headers: rateHeaders(limit) },
    );
  }
}
