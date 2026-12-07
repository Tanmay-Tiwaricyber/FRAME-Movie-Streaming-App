import { NextRequest } from 'next/server';
import { upstream, jsonError } from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const pass = (value: string | null, max = 180) => (value || '').slice(0, max);

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await ctx.params;
  const [resource, id] = parts || [];
  const q = req.nextUrl.searchParams;
  try {
    let upstreamPath = '';
    let protectedCall = false;
    switch (resource) {
      case 'home': upstreamPath = `home`; break;
      case 'browse': {
        const params = new URLSearchParams();
        for (const key of ['type','prov','genre','year','lang','industry','page']) {
          const value = pass(q.get(key), 40); if (value) params.set(key, value);
        }
        upstreamPath = `browse?${params}`; break;
      }
      case 'list': {
        const src = pass(q.get('src'), 8), cat = pass(q.get('cat'), 32);
        const page = Math.max(1, Math.min(500, Number(q.get('page') || 1)));
        upstreamPath = `list?src=${encodeURIComponent(src)}&cat=${encodeURIComponent(cat)}&page=${page}`; break;
      }
      case 'search': upstreamPath = `search?q=${encodeURIComponent(pass(q.get('q'), 160))}&page=${Math.max(1, Number(q.get('page') || 1))}`; break;
      case 'title': upstreamPath = `t?c=${encodeURIComponent(pass(id || q.get('c'), 100))}`; break;
      case 'episodes': upstreamPath = `g?k=${encodeURIComponent(pass(q.get('k'), 2048))}`; protectedCall = true; break;
      case 'resolve': upstreamPath = `dl?k=${encodeURIComponent(pass(q.get('k'), 2048))}`; protectedCall = true; break;
      case 'go': {
        const key = pass(q.get('k'), 2048), mode = q.get('m') === 'd' ? 'd' : 'u';
        upstreamPath = `go?k=${encodeURIComponent(key)}&m=${mode}`; protectedCall = true; break;
      }
      case 'stream': {
        const key = encodeURIComponent(pass(q.get('k'), 2048));
        const bad = pass(q.get('bad'), 2048);
        upstreamPath = `stream?k=${key}${bad ? `&bad=${encodeURIComponent(bad)}` : ''}`;
        protectedCall = true; break;
      }
      case 'image': {
        if (!id || id.length > 1000 || !/^[A-Za-z0-9_.-]+$/.test(id)) return jsonError('Invalid image key', 400);
        upstreamPath = `img/${id}`; break;
      }
      default: return jsonError('Unknown API resource', 404);
    }
    const response = await upstream(upstreamPath, protectedCall);
    if (resource === 'image') {
      if (!response.ok) return new Response(null, { status: response.status });
      return new Response(await response.arrayBuffer(), {
        status: response.status,
        headers: { 'content-type': response.headers.get('content-type') || 'image/jpeg', 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' }
      });
    }
    if (resource === 'go' && q.get('m') === 'd' && response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      return location ? Response.redirect(location, 302) : jsonError('Upstream did not provide a download location');
    }
    const body = await response.text();
    if (response.status >= 400 || response.status === 302) {
      return new Response(body || JSON.stringify({ error: `Upstream returned ${response.status}` }), {
        status: response.status === 302 ? 502 : response.status,
        headers: { 'content-type': response.headers.get('content-type') || 'application/json' }
      });
    }
    return new Response(body, { status: response.status, headers: { 'content-type': response.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' } });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'Upstream request failed');
  }
}
