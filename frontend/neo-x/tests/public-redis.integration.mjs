import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import test from 'node:test';
import { promisify } from 'node:util';
import { createPublicStore } from '../server/public-store.mjs';

const exec = promisify(execFile);

test('public T4 store on an isolated Unix-socket Redis', { timeout: 30_000 }, async t => {
  const dir = await mkdtemp(join(process.platform === 'darwin' ? '/tmp' : tmpdir(), 'dw-t4-'));
  const socket = join(dir, 'redis.sock');
  const server = spawn(process.env.REDIS_SERVER_BIN ?? 'redis-server', [
    '--port', '0', '--unixsocket', socket, '--unixsocketperm', '700',
    '--save', '', '--appendonly', 'no', '--dir', dir,
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  const closed = new Promise(resolve => server.once('close', resolve));

  async function command(args) {
    const { stdout } = await exec(process.env.REDIS_CLI_BIN ?? 'redis-cli', [
      '-s', socket, '--json', ...args.map(String),
    ]);
    return JSON.parse(stdout);
  }

  const url = 'https://local-redis.invalid';
  async function fetcher(input, init) {
    assert.equal(String(input), url);
    assert.equal(init.method, 'POST');
    assert.equal(new Headers(init.headers).get('authorization'), 'Bearer test-only');
    return Response.json({ result: await command(JSON.parse(init.body)) });
  }
  function store(namespace) {
    return createPublicStore({
      NEO_X_REDIS_REST_URL: url, NEO_X_REDIS_REST_TOKEN: 'test-only',
      NEO_X_REDIS_NAMESPACE: namespace,
    }, fetcher);
  }
  async function checkRace(requests, expectedSuccesses) {
    const results = await Promise.allSettled(requests);
    const accepted = [];
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') accepted.push(index);
      else assert.equal(result.reason.status, 429, String(result.reason));
    });
    assert.equal(accepted.length, expectedSuccesses);
    return accepted;
  }

  try {
    await new Promise((resolve, reject) => {
      let output = '';
      const timeout = setTimeout(() => fail(new Error('Redis startup timed out: ' + output)), 5000);
      function fail(error) { clearTimeout(timeout); reject(error); }
      server.once('error', fail);
      server.once('exit', code => fail(new Error('Redis exited: ' + code + ' ' + output)));
      server.stderr.on('data', data => { output += data; });
      server.stdout.on('data', data => {
        output += data;
        if (/ready to accept connections/i.test(output)) {
          clearTimeout(timeout);
          resolve();
        }
      });
    });

    await t.test('quota survives new relay instances and a new calendar week', async t => {
      const before = new Set(await command(['KEYS', '*']));
      const clients = [store(), store('m1')];
      await clients[0].available();
      await checkRace(Array.from({ length: 12 }, (_, i) =>
        clients[i % 2].consume('alice', false)), 6);
      const added = (await command(['KEYS', '*'])).filter(key => !before.has(key));
      assert.ok(added.length > 0);
      for (const key of added) assert.equal(await command(['PTTL', key]), -1);

      const now = Date.now();
      t.mock.timers.enable({ apis: ['Date'], now });
      t.mock.timers.setTime(now + 8 * 24 * 3600 * 1000);
      await assert.rejects(store().consume('alice', false), { status: 429 });
      await checkRace(Array.from({ length: 6 }, (_, i) =>
        clients[i % 2].consume('alice', true)), 2);
      await assert.rejects(store('m1').consume('alice', true), { status: 429 });
      await store('independent-pilot').consume('alice', false);
    });

    await t.test('global ordinary and recovery caps stay atomic across distinct accounts', async () => {
      const clients = [store('global'), store('global')];
      const send = (i, recovery) => clients[i % 2].consume('account-' + i, recovery);
      // Recovery-eligible requests use ordinary capacity while it remains available.
      await send(0, true);
      await checkRace(Array.from({ length: 24 }, (_, i) => send(i + 1, false)), 17);
      await assert.rejects(store('global').consume('fresh-account', false), { status: 429 });
      await checkRace(Array.from({ length: 12 }, (_, i) => send(40 + i, true)), 6);
      await assert.rejects(store('global').consume('new-account', true), { status: 429 });
    });

    await t.test('eight in-flight leases are shared across clients and release by request ID', async () => {
      const clients = [store('leases'), store('leases')];
      const accepted = await checkRace(Array.from({ length: 12 }, (_, i) =>
        clients[i % 2].enter('request-' + i)), 8);
      const restarted = store('leases');
      await restarted.leave('unknown-request');
      await assert.rejects(restarted.enter('replacement'), { status: 429 });
      await restarted.leave('request-' + accepted[0]);
      await restarted.enter('replacement');
      await assert.rejects(restarted.enter('extra'), { status: 429 });
      await assert.rejects(restarted.pace('request-' + accepted[0]), { status: 503 });
    });

    await t.test('separate instances share one slot every 800 ms', async () => {
      const clients = [store('pace'), store('pace'), store('pace')];
      const ids = ['first', 'second', 'third'];
      await Promise.all(clients.map((client, i) => client.enter(ids[i])));
      const start = performance.now();
      const completed = await Promise.all(clients.map(async (client, i) => {
        await client.pace(ids[i]);
        return performance.now() - start;
      }));
      completed.sort((a, b) => a - b);
      // Redis TIME and key expirations have millisecond granularity.
      assert.ok(completed[1] >= 799, JSON.stringify(completed));
      assert.ok(completed[2] >= 1598, JSON.stringify(completed));
      await Promise.all(clients.map((client, i) => client.leave(ids[i])));
    });

    await t.test('loss of Redis rejects health checks and control operations', async () => {
      const client = store('unavailable');
      server.kill('SIGTERM');
      await closed;
      for (const invoke of [
        () => client.available(), () => client.enter('new'), () => client.pace('new'),
        () => client.consume('account', false), () => client.consume('account', true),
        () => client.leave('new'),
      ]) await assert.rejects(invoke, { status: 503 });
    });
  } finally {
    server.kill('SIGTERM');
    await closed;
    await rm(dir, { recursive: true, force: true });
  }
});
