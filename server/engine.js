export function plan(nodes, edges) {
  if (
    !Array.isArray(nodes) ||
    !Array.isArray(edges) ||
    !nodes.length ||
    nodes.length > 40 ||
    edges.length > 100
  ) {
    throw Error('Use 1–40 nodes and at most 100 connections');
  }

  const map = new Map(nodes.map(n => [n.id, n]));
  if (
    map.size !== nodes.length ||
    nodes.some(n =>
      typeof n.id !== 'string' ||
      !['start', 'transform', 'validate', 'prompt', 'output', 'gemini', 'http', 'condition'].includes(n.data?.kind)
    )
  ) {
    throw Error('Invalid nodes');
  }

  if (nodes.filter(n => ['gemini', 'http'].includes(n.data.kind)).length > 4) {
    throw Error('Maximum four external nodes per workflow');
  }

  const starts = nodes.filter(n => n.data.kind === 'start');
  if (starts.length !== 1) {
    throw Error('Exactly one trigger required');
  }

  const incoming = new Map(nodes.map(n => [n.id, []]));
  for (const edge of edges) {
    if (!map.has(edge.source) || !map.has(edge.target) || edge.source === edge.target) {
      throw Error('Invalid connection');
    }
    incoming.get(edge.target).push(edge.source);
  }

  if (incoming.get(starts[0].id).length) {
    throw Error('Trigger cannot have inputs');
  }
  if (nodes.some(n => n !== starts[0] && incoming.get(n.id).length !== 1)) {
    throw Error('Every other node needs exactly one input');
  }

  const ordered = [];
  const seen = new Set();
  while (ordered.length < nodes.length) {
    const ready = nodes.filter(
      n => !seen.has(n.id) && incoming.get(n.id).every(id => seen.has(id))
    );
    if (!ready.length) {
      throw Error('Cycle or disconnected workflow');
    }
    for (const node of ready) {
      ordered.push(node);
      seen.add(node.id);
    }
  }

  return {ordered, incoming};
}

export async function execute(nodes, edges, services = {}) {
  const {ordered, incoming} = plan(nodes, edges);
  const values = new Map();
  const steps = [];

  for (const node of ordered) {
    const start = performance.now();
    let value = values.get(incoming.get(node.id)[0]);

    try {
      const config = node.data.config ?? '';
      if (typeof config !== 'string' || config.length > 12000) {
        throw Error('Invalid configuration');
      }

      switch (node.data.kind) {
        case 'start':
          value = JSON.parse(config || '{}');
          break;
        case 'transform':
          value = String(typeof value === 'string' ? value : JSON.stringify(value)).toUpperCase();
          break;
        case 'validate':
          if (!JSON.stringify(value)?.includes(config)) {
            throw Error('Expected text not found: ' + config);
          }
          break;
        case 'prompt':
          value = {
            mode: 'deterministic preview (not AI inference)',
            prompt: config,
            input: value,
            characters: JSON.stringify(value).length
          };
          break;
        case 'gemini':
          value = await (services.gemini || gemini)(config, value);
          break;
        case 'http':
          value = await (services.http || http)(config);
          break;
        case 'condition': {
          const rule = JSON.parse(config);
          if (typeof rule.contains !== 'string') {
            throw Error('Condition requires contains string');
          }
          value = {
            matched: JSON.stringify(value).includes(rule.contains),
            value
          };
          break;
        }
        case 'output':
          break;
      }

      values.set(node.id, value);
      steps.push({
        id: node.id,
        label: node.data.label,
        status: 'success',
        output: value,
        ms: Math.round(performance.now() - start)
      });
    } catch (error) {
      steps.push({
        id: node.id,
        label: node.data.label,
        status: 'failed',
        error: error.message,
        ms: Math.round(performance.now() - start)
      });
      return {status: 'failed', steps};
    }
  }

  return {status: 'success', steps};
}

// Fixed public API hosts prevent arbitrary server-side requests to private networks.
export async function http(config) {
  const url = new URL(config);
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.port ||
    !['jsonplaceholder.typicode.com', 'dummyjson.com', 'api.github.com'].includes(url.hostname)
  ) {
    throw Error(
      'Use HTTPS on jsonplaceholder.typicode.com, dummyjson.com or api.github.com'
    );
  }

  return request(url, {headers: {Accept: 'application/json'}});
}

async function request(url, options) {
  const response = await fetch(url, {
    ...options,
    redirect: 'error',
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) {
    throw Error('External API returned HTTP ' + response.status);
  }

  const reader = response.body.getReader();
  let size = 0;
  const chunks = [];

  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) {
        break;
      }

      size += value.length;
      if (size > 100000) {
        throw Error('External response exceeds 100 KB');
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }

  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export async function gemini(prompt, input) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw Error('Set GEMINI_API_KEY in server/.env');
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  if (!/^[a-zA-Z0-9.-]+$/.test(model)) {
    throw Error('Invalid model name');
  }

  const data = await request(
    'https://generativelanguage.googleapis.com/v1beta/models/' +
      model +
      ':generateContent',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key
      },
      body: JSON.stringify({
        contents: [{
          parts: [{text: prompt + '\nInput: ' + JSON.stringify(input)}]
        }],
        generationConfig: {maxOutputTokens: 1024}
      })
    }
  );

  const text = data.candidates?.[0]?.content?.parts
    ?.map(part => part.text || '')
    .join('');
  if (!text) {
    throw Error('Gemini returned no text');
  }

  return text;
}
