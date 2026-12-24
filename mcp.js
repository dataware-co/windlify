#!/usr/bin/env node
// Windlify for assistants that only start local programs. It reads one MCP message per line, sends it to
// https://windlify.com/mcp and writes the answer. It stores nothing and sends nothing else.
import {createInterface} from 'node:readline';

const SERVER = process.env.WINDLIFY_MCP || 'https://windlify.com/mcp';
const TOKEN = process.env.WINDLIFY_TOKEN?.trim(); // optional, from https://docs.windlify.com/tokens
const VERSION = 'io.modelcontextprotocol/protocolVersion';
const NAMED = {'tools/call': 'name', 'prompts/get': 'name', 'resources/read': 'uri'};
const inFlight = new Map();
let agreed; // the version older clients settle with `initialize`

const write = message => process.stdout.write(JSON.stringify(message) + '\n');
const headerValue = text => /^[!-~]([ -~]*[!-~])?$/.test(text) && !text.startsWith('=?base64?')
  ? text : `=?base64?${Buffer.from(text).toString('base64')}?=`;

function answers(text, type) {
  if (!type?.includes('event-stream')) return [JSON.parse(text)].flat();
  return text.split(/\r?\n\r?\n/)
    .map(event => event.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5)).join('\n'))
    .filter(data => data.trim()).flatMap(data => JSON.parse(data));
}

async function send(message) {
  const {id, method, params} = message, asks = id !== undefined, stop = new AbortController();
  const modern = params?._meta?.[VERSION], version = modern || agreed, name = params?.[NAMED[method]];
  if (asks) inFlight.set(id, stop);
  try {
    const response = await fetch(SERVER, {
      method: 'POST',
      body: JSON.stringify(message),
      signal: AbortSignal.any([stop.signal, AbortSignal.timeout(60_000)]),
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'User-Agent': 'windlify-npm',
        ...(TOKEN && {Authorization: `Bearer ${TOKEN}`}),
        ...(version && {'MCP-Protocol-Version': version}),
        ...(modern && {'Mcp-Method': method}),
        ...(modern && name && {'Mcp-Name': headerValue(name)}),
      },
    });
    const text = await response.text();
    if (!asks) return;
    let list;
    try { list = answers(text, response.headers.get('content-type')); } catch { throw Error(`HTTP ${response.status}`); }
    for (const answer of list) {
      if (answer?.jsonrpc !== '2.0') throw Error(answer?.message?.en || `HTTP ${response.status}`);
      if (method === 'initialize') agreed = answer.result?.protocolVersion;
      write(answer.error && answer.id == null ? {...answer, id} : answer);
    }
  } catch (error) {
    if (asks && !stop.signal.aborted) write({jsonrpc: '2.0', id, error: {code: -32603, message: `Windlify did not answer: ${error.message}`}});
  } finally {
    inFlight.delete(id);
  }
}

process.stdout.on('error', () => process.exit());
if (process.stdin.isTTY) console.error('Windlify MCP server. Add this command to your assistant: npx -y windlify\nOr use the address directly: https://windlify.com/mcp');

for await (const line of createInterface({input: process.stdin})) {
  if (!line.trim()) continue;
  let message;
  try { message = JSON.parse(line); } catch { write({jsonrpc: '2.0', id: null, error: {code: -32700, message: 'Parse error'}}); continue; }
  for (const one of [message].flat()) {
    if (one.method === 'notifications/cancelled') inFlight.get(one.params?.requestId)?.abort();
    else send(one);
  }
}
