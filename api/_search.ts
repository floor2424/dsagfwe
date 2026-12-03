/**
 * Real Live Keyless Web & Deal Search Engine (Powered by FreeLLMAPI's Search Pool)
 *
 * 1. Primary: Keenable Public Search (`https://api.keenable.ai/v1/search/public`) —
 *    returns real-time web snippets, merchant price comparison tables, and URLs with 0 API keys.
 * 2. Failover: Parallel Anonymous Search MCP (`https://search.parallel.ai/mcp`) —
 *    zero-key live web search failover.
 */

export interface LiveWebHit {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  publishedAt?: string;
  extractedPrice?: string;
}

export interface LiveSearchResponse {
  ok: boolean;
  engine: 'keenable' | 'parallel' | 'none';
  query: string;
  results: LiveWebHit[];
}

function extractDomain(urlStr: string): string {
  try {
    return new URL(urlStr).hostname.replace(/^www\./i, '');
  } catch {
    return 'web';
  }
}

function extractLowestReasonablePrice(text: string): string | undefined {
  const matches = text.match(/\$\d{1,4}(?:,\d{3})?(?:\.\d{2})?/g);
  if (!matches || matches.length === 0) return undefined;

  const parsed = matches
    .map((raw) => ({
      raw,
      val: Number(raw.replace(/[$,]/g, '')),
    }))
    .filter((x) => !Number.isNaN(x.val) && x.val >= 5 && x.val <= 9999);

  if (parsed.length === 0) return matches[0];
  // Return first prominent price mentioned in the deal snippet
  return parsed[0].raw;
}

async function searchKeenable(
  query: string,
  maxResults: number
): Promise<LiveWebHit[]> {
  const res = await fetch('https://api.keenable.ai/v1/search/public', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Keenable-Title': 'freellmapi',
    },
    body: JSON.stringify({
      query,
      max_results: maxResults,
    }),
    signal: AbortSignal.timeout(8500),
  });

  if (!res.ok) {
    throw new Error(`Keenable HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    results?: Array<{
      title?: string;
      url?: string;
      snippet?: string;
      description?: string;
      published_at?: string;
    }>;
  };

  const rows = Array.isArray(data.results) ? data.results : [];
  return rows
    .filter((r) => Boolean(r.url))
    .slice(0, maxResults)
    .map((r) => {
      const url = String(r.url);
      const snippet = String(r.snippet || r.description || '').slice(0, 1400);
      const title = String(r.title || url);
      return {
        title,
        url,
        domain: extractDomain(url),
        snippet,
        publishedAt: r.published_at,
        extractedPrice: extractLowestReasonablePrice(`${title}\n${snippet}`),
      };
    });
}

async function searchParallelMcp(
  query: string,
  maxResults: number
): Promise<LiveWebHit[]> {
  const sessionId = '11111111-2222-3333-4444-555555555555';
  const res = await fetch('https://search.parallel.ai/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'web_search',
        arguments: {
          objective: query,
          search_queries: [query],
          session_id: sessionId,
        },
      },
    }),
    signal: AbortSignal.timeout(9000),
  });

  if (!res.ok) {
    throw new Error(`Parallel HTTP ${res.status}`);
  }

  const rawText = await res.text();
  // Response can be plain JSON or SSE "data: {...}"
  let jsonEnvelope = rawText.trim();
  if (jsonEnvelope.includes('data:')) {
    const dataLine = jsonEnvelope
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.startsWith('data:'));
    if (dataLine) jsonEnvelope = dataLine.slice(5).trim();
  }

  const envelope = JSON.parse(jsonEnvelope) as {
    result?: { content?: Array<{ text?: string }> };
  };
  const innerText = envelope.result?.content?.[0]?.text || '{}';
  const inner = JSON.parse(innerText) as {
    results?: Array<{
      title?: string;
      url?: string;
      publish_date?: string;
      excerpts?: string[];
    }>;
  };

  const rows = Array.isArray(inner.results) ? inner.results : [];
  return rows
    .filter((r) => Boolean(r.url))
    .slice(0, maxResults)
    .map((r) => {
      const url = String(r.url);
      const snippet = Array.isArray(r.excerpts)
        ? r.excerpts.join(' … ').slice(0, 1400)
        : '';
      const title = String(r.title || url);
      return {
        title,
        url,
        domain: extractDomain(url),
        snippet,
        publishedAt: r.publish_date,
        extractedPrice: extractLowestReasonablePrice(`${title}\n${snippet}`),
      };
    });
}

export async function executeLiveWebSearch(
  query: string,
  maxResults = 6
): Promise<LiveSearchResponse> {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return { ok: false, engine: 'none', query: '', results: [] };
  }

  try {
    const keenableHits = await searchKeenable(cleanQuery, maxResults);
    if (keenableHits.length > 0) {
      return {
        ok: true,
        engine: 'keenable',
        query: cleanQuery,
        results: keenableHits,
      };
    }
  } catch {
    // Fall over to Parallel MCP
  }

  try {
    const parallelHits = await searchParallelMcp(cleanQuery, maxResults);
    if (parallelHits.length > 0) {
      return {
        ok: true,
        engine: 'parallel',
        query: cleanQuery,
        results: parallelHits,
      };
    }
  } catch {
    // Both upstream engines unreachable
  }

  return {
    ok: false,
    engine: 'none',
    query: cleanQuery,
    results: [],
  };
}
