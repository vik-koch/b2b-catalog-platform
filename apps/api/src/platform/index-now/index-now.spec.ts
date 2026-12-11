import { describe, expect, it, vi } from 'vitest';

import { IndexNow } from './index-now';

const settings = { origin: 'https://shop.example', key: 'abc12345' };

function answering(...statuses: (number | Error)[]) {
  return vi.fn(async (_url: string, _init: RequestInit) => {
    const next = statuses.shift() ?? 200;
    if (next instanceof Error) throw next;
    return new Response(null, { status: next });
  });
}

function sentBody(post: ReturnType<typeof answering>, call = 0) {
  return JSON.parse(post.mock.calls[call][1].body as string);
}

describe('IndexNow (NFR-SEO-08)', () => {
  it('gathers paths into one notice, each address once', async () => {
    const post = answering(200);
    const notifier = new IndexNow(settings, post);
    notifier.announce(['/product/a', '/catalog/coffee']);
    notifier.announce(['/product/a']);
    await notifier.flush();
    expect(post).toHaveBeenCalledOnce();
    expect(post.mock.calls[0][0]).toBe('https://api.indexnow.org/indexnow');
    expect(sentBody(post)).toEqual({
      host: 'shop.example',
      key: 'abc12345',
      keyLocation: 'https://shop.example/abc12345.txt',
      urlList: [
        'https://shop.example/product/a',
        'https://shop.example/catalog/coffee',
      ],
    });
    await notifier.onApplicationShutdown();
  });

  it('sends nothing when nothing changed', async () => {
    const post = answering();
    const notifier = new IndexNow(settings, post);
    await notifier.flush();
    expect(post).not.toHaveBeenCalled();
    await notifier.onApplicationShutdown();
  });

  it('tells nobody where the deployment is not indexable', async () => {
    const post = answering();
    const notifier = new IndexNow(null, post);
    notifier.announce(['/product/a']);
    await notifier.flush();
    expect(post).not.toHaveBeenCalled();
  });

  it('keeps the paths for the next round when the engine is away', async () => {
    const post = answering(new Error('offline'), 503, 200);
    const notifier = new IndexNow(settings, post);
    notifier.announce(['/product/a']);
    await notifier.flush();
    await notifier.flush();
    await notifier.flush();
    expect(post).toHaveBeenCalledTimes(3);
    expect(sentBody(post, 2).urlList).toEqual([
      'https://shop.example/product/a',
    ]);
    await notifier.onApplicationShutdown();
    expect(post).toHaveBeenCalledTimes(3);
  });

  it('drops what the engine refused outright', async () => {
    const post = answering(422);
    const notifier = new IndexNow(settings, post);
    notifier.announce(['/product/a']);
    await notifier.flush();
    await notifier.flush();
    expect(post).toHaveBeenCalledOnce();
    await notifier.onApplicationShutdown();
  });

  it('splits more than one notice can carry', async () => {
    const post = answering(200, 200);
    const notifier = new IndexNow(settings, post);
    notifier.announce(
      Array.from({ length: 10_001 }, (_, i) => `/product/p${i}`),
    );
    await notifier.flush();
    expect(sentBody(post).urlList).toHaveLength(10_000);
    await notifier.flush();
    expect(sentBody(post, 1).urlList).toHaveLength(1);
    await notifier.onApplicationShutdown();
  });

  it('sends what is left when the server stops', async () => {
    const post = answering(200);
    const notifier = new IndexNow(settings, post);
    notifier.announce(['/product/a']);
    await notifier.onApplicationShutdown();
    expect(post).toHaveBeenCalledOnce();
  });
});
