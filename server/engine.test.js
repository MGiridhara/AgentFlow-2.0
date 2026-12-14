import test from 'node:test';import assert from 'node:assert/strict';import {execute,plan} from './engine.js';const n=(id,kind,config='')=>({id,data:{kind,config,label:kind}});const nodes=[n('a','start','{"message":"hello"}'),n('b','transform'),n('c','validate','HELLO')],edges=[{source:'a',target:'b'},{source:'b',target:'c'}];test('executes in order',async()=>{const r=await execute(nodes,edges);assert.equal(r.status,'success');assert.match(r.steps[1].output,/HELLO/)});test('validation failure',async()=>assert.equal((await execute([...nodes.slice(0,2),n('c','validate','missing')],edges)).status,'failed'));test('reject disconnected',()=>assert.throws(()=>plan(nodes,[])));test('reject cycle',()=>assert.throws(()=>plan(nodes,[...edges,{source:'c',target:'a'}])));test('invalid JSON',async()=>assert.equal((await execute([n('a','start','bad')],[])).status,'failed'));test('prompt preview labeled',async()=>assert.match((await execute([n('a','start','{}'),n('b','prompt','test')],[edges[0]])).steps[1].output.mode,/not AI/));

test('condition produces decision',async()=>{const r=await execute([n('a','start','{"text":"hello"}'),n('b','condition','{"contains":"hello"}')],[edges[0]]);assert.equal(r.steps[1].output.matched,true)});
test('gemini adapter',async()=>{const r=await execute([n('a','start','{}'),n('b','gemini','test')],[edges[0]],{gemini:async()=> 'AI result'});assert.equal(r.steps[1].output,'AI result')});
test('http adapter',async()=>{const r=await execute([n('a','start','{}'),n('b','http','https://dummyjson.com/products/1')],[edges[0]],{http:async()=>({id:1})});assert.equal(r.steps[1].output.id,1)});
test('private URL rejected',async()=>{const r=await execute([n('a','start','{}'),n('b','http','http://127.0.0.1')],[edges[0]]);assert.equal(r.status,'failed')});

test('reject workflow without a trigger', () => {
  assert.throws(
    () => plan([n('a', 'transform')], []),
    /Exactly one trigger required/
  );
});

test('reject workflow with more than four external nodes', () => {
  const nodes = [
    n('a', 'start', '{}'),
    ...['b', 'c', 'd', 'e', 'f'].map((id, index) =>
      n(id, index % 2 === 0 ? 'http' : 'gemini')
    )
  ];
  const edges = nodes.slice(1).map((node, index) => ({
    source: nodes[index].id,
    target: node.id
  }));

  assert.throws(() => plan(nodes, edges), /Maximum four external nodes/);
});

test('gemini adapter failure becomes a workflow step failure', async () => {
  const result = await execute(
    [n('a', 'start', '{}'), n('b', 'gemini', 'Summarize')],
    [edges[0]],
    {
      gemini: async () => {
        throw Error('Gemini request failed');
      }
    }
  );

  assert.equal(result.status, 'failed');
  assert.equal(result.steps[1].status, 'failed');
  assert.equal(result.steps[1].error, 'Gemini request failed');
});

test('gemini returns no text for mocked empty API response', async () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_MODEL = 'test-model';
  globalThis.fetch = async () => new Response(
    JSON.stringify({candidates: []}),
    {
      status: 200,
      headers: {'Content-Type': 'application/json'}
    }
  );

  try {
    const result = await execute(
      [n('a', 'start', '{}'), n('b', 'gemini', 'Summarize')],
      [edges[0]]
    );

    assert.equal(result.status, 'failed');
    assert.equal(result.steps[1].error, 'Gemini returned no text');
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = originalModel;
  }
});

test('http adapter failure becomes a workflow step failure', async () => {
  const result = await execute(
    [n('a', 'start', '{}'), n('b', 'http', 'https://dummyjson.com/products/1')],
    [edges[0]],
    {
      http: async () => {
        throw Error('External API returned HTTP 503');
      }
    }
  );

  assert.equal(result.status, 'failed');
  assert.equal(result.steps[1].status, 'failed');
  assert.equal(result.steps[1].error, 'External API returned HTTP 503');
});

test('http rejects a mocked HTTP 503 response', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('Unavailable', {status: 503});

  try {
    const result = await execute(
      [n('a', 'start', '{}'), n('b', 'http', 'https://dummyjson.com/products/1')],
      [edges[0]]
    );

    assert.equal(result.status, 'failed');
    assert.equal(result.steps[1].error, 'External API returned HTTP 503');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('condition returns false for a missing substring', async () => {
  const result = await execute(
    [n('a', 'start', '{"text":"goodbye"}'), n('b', 'condition', '{"contains":"hello"}')],
    [edges[0]]
  );

  assert.equal(result.status, 'success');
  assert.equal(result.steps[1].output.matched, false);
});

test('invalid condition configuration fails its workflow step', async () => {
  const result = await execute(
    [n('a', 'start', '{"text":"hello"}'), n('b', 'condition', '{"contains":42}')],
    [edges[0]]
  );

  assert.equal(result.status, 'failed');
  assert.equal(result.steps[1].error, 'Condition requires contains string');
});

test('workflow failure stops before a downstream output node', async () => {
  const result = await execute(
    [
      n('a', 'start', '{}'),
      n('b', 'validate', 'missing'),
      n('c', 'output')
    ],
    [
      {source: 'a', target: 'b'},
      {source: 'b', target: 'c'}
    ]
  );

  assert.equal(result.status, 'failed');
  assert.equal(result.steps.length, 2);
  assert.equal(result.steps[1].status, 'failed');
});
