import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {load, parse} from './index.js';

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url)));
const VERSION = 'io.modelcontextprotocol/protocolVersion';

test('the reader answers what is good, where and when', () => {
  const w = parse({
    from: '2026-12-24',
    legend: {why: {v: {criterion: 'windKmh'}}, activities: {pesca: {parts: ['morning', 'afternoon']}}},
    places: [
      {id: 'la-paz', name: 'La Paz', lat: 24.16, lng: -110.32, verdicts: {pesca: {verdict: '.gbg', share: '.929', odds: '.819', why: '..v.'}}},
      {id: 'veracruz', name: 'Veracruz', lat: 19.2, lng: -96.13, verdicts: {pesca: {verdict: 'g?..', share: '9...', why: '....'}}},
    ],
  });
  assert.deepEqual(w.at('la-paz', 'pesca', '2026-12-24', 'afternoon'), {verdict: 'g', share: 90, odds: 80, why: null});
  assert.deepEqual(w.at('la-paz', 'pesca', '2026-12-25', 'morning'), {verdict: 'b', share: 20, odds: 10, why: 'windKmh'});
  assert.equal(w.at('la-paz', 'pesca', '2027-01-20', 'morning'), null);
  assert.equal(w.at('nowhere', 'pesca', '2026-12-24', 'morning'), null);
  assert.deepEqual(w.map('pesca', '2026-12-24', 'morning'), {'la-paz': '.', veracruz: 'g'});
  assert.deepEqual(w.good({lat: 24.1, lng: -110.3, km: 50}).map(x => [x.place, x.date, x.part]), [['la-paz', '2026-12-24', 'afternoon'], ['la-paz', '2026-12-25', 'afternoon']]);
  assert.equal(w.good().length, 3);
});

test('the token travels in a header, and only when there is one', async () => {
  const seen = [];
  const server = createServer((request, response) => {
    seen.push(request.headers.authorization);
    const refused = request.headers.authorization === 'Bearer wl_no';
    response.writeHead(refused ? 401 : 200, {'content-type': 'application/json'});
    response.end(refused ? '{"error":"invalid_token","message":{"es":"No existe.","en":"This token does not exist."}}' : '{"from":"2026-12-24","legend":{"why":{},"activities":{}},"places":[]}');
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.deepEqual((await load(url)).places, []);
    assert.deepEqual((await load({url})).places, []);
    assert.deepEqual((await load({url, token: undefined})).places, []);
    assert.deepEqual((await load({url, token: 'wl_yes'})).places, []);
    await assert.rejects(load({url, token: 'wl_no'}), {message: 'Windlify: This token does not exist.'});
    assert.deepEqual(seen, [undefined, undefined, undefined, 'Bearer wl_yes', 'Bearer wl_no']);
  } finally { server.closeAllConnections(); server.close(); }
});

test('the three files name the same version and the same server', () => {
  const pack = read('package.json'), server = read('server.json');
  assert.equal(server.version, pack.version);
  assert.equal(server.packages[0].version, pack.version);
  assert.equal(server.packages[0].identifier, pack.name);
  assert.equal(server.name, pack.mcpName);
});

// A pretend server that answers in every way the real one can.
async function bridge(use, env = {}) {
  const seen = [];
  const server = createServer(async (request, response) => {
    let body = ''; for await (const piece of request) body += piece;
    const message = JSON.parse(body); seen.push({message, headers: request.headers});
    const answer = JSON.stringify({jsonrpc: '2.0', id: message.id, result: {method: message.method, protocolVersion: message.params?.protocolVersion}});
    const reply = (status, type, text) => response.writeHead(status, {'content-type': type}).end(text);
    if (message.id === undefined) return reply(202, 'text/plain', '');
    if (message.method === 'slow') return;
    if (message.method === 'limit') return reply(429, 'application/json', '{"error":"rate_limited","message":{"es":"Espera un minuto.","en":"Too many requests. Wait a minute."}}');
    if (message.method === 'page') return reply(502, 'text/html', '<html>');
    if (message.method === 'refused') return reply(400, 'application/json', '{"jsonrpc":"2.0","id":null,"error":{"code":-32600,"message":"no"}}');
    return message.method === 'initialize' ? reply(200, 'text/event-stream', `event: message\ndata: ${answer}\n\n`) : reply(200, 'application/json', answer);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const child = spawn(process.execPath, [new URL('mcp.js', import.meta.url).pathname], {env: {...process.env, WINDLIFY_TOKEN: '', ...env, WINDLIFY_MCP: `http://127.0.0.1:${server.address().port}`}});
  const lines = createInterface({input: child.stdout})[Symbol.asyncIterator]();
  const say = message => child.stdin.write((typeof message === 'string' ? message : JSON.stringify({jsonrpc: '2.0', ...message})) + '\n');
  try {
    await use({seen, say, ask: async message => { say(message); return JSON.parse((await lines.next()).value); }});
    child.stdin.end();
    assert.equal(await new Promise(done => child.on('exit', done)), 0, 'it leaves when the assistant closes it');
  } finally { child.kill(); server.closeAllConnections(); server.close(); }
}

test('the bridge speaks with older assistants', () => bridge(async ({seen, say, ask}) => {
  const first = await ask({id: 1, method: 'initialize', params: {protocolVersion: '2025-06-18'}});
  assert.equal(first.result.protocolVersion, '2025-06-18');
  say({method: 'notifications/initialized'});
  assert.equal((await ask({id: 'two', method: 'tools/list'})).id, 'two');
  assert.equal(seen.at(-1).headers['mcp-protocol-version'], '2025-06-18');
  assert.equal(seen.at(-1).headers['mcp-method'], undefined);
}));

test('the bridge sends the token from the environment', async () => {
  await bridge(async ({seen, ask}) => { await ask({id: 1, method: 'tools/list'}); assert.equal(seen.at(-1).headers.authorization, undefined); });
  await bridge(async ({seen, ask}) => { await ask({id: 1, method: 'tools/list'}); assert.equal(seen.at(-1).headers.authorization, 'Bearer wl_yes'); }, {WINDLIFY_TOKEN: ' wl_yes '});
});

test('the bridge adds the headers of the 2026-07-28 revision', () => bridge(async ({seen, ask}) => {
  await ask({id: 1, method: 'tools/call', params: {name: 'get_brief', _meta: {[VERSION]: '2026-07-28'}}});
  const {headers} = seen.at(-1);
  assert.deepEqual([headers['mcp-protocol-version'], headers['mcp-method'], headers['mcp-name']], ['2026-07-28', 'tools/call', 'get_brief']);
  await ask({id: 2, method: 'prompts/get', params: {name: 'mañana', _meta: {[VERSION]: '2026-07-28'}}});
  assert.equal(seen.at(-1).headers['mcp-name'], '=?base64?bWHDsWFuYQ==?=');
}));

test('the bridge always answers, also when something fails', () => bridge(async ({say, ask}) => {
  assert.match((await ask({id: 1, method: 'limit'})).error.message, /Wait a minute/);
  assert.match((await ask({id: 2, method: 'page'})).error.message, /HTTP 502/);
  assert.equal((await ask({id: 3, method: 'refused'})).id, 3);
  assert.equal((await ask('not json')).error.code, -32700);
  say({id: 4, method: 'slow'}); say({method: 'notifications/cancelled', params: {requestId: 4}});
  assert.equal((await ask({id: 5, method: 'tools/list'})).id, 5);
}));
