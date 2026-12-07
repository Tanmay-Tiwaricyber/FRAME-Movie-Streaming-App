const ORIGIN = 'https://histream.lol';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36';

// The catalog currently responds without a session. For protected resolution calls,
// obtain the short-lived hs_pass cookie via the site's own public Enter flow.
async function sessionCookie(): Promise<string> {
  const gate = await fetch(`${ORIGIN}/enter`, {
    headers: { 'user-agent': UA, referer: 'https://histream.app/', cookie: 'hs_seen=1' },
    redirect: 'manual', cache: 'no-store'
  });
  const raw = gate.headers.get('set-cookie') || '';
  const pass = raw.split(';')[0];
  if (!pass.startsWith('hs_pass=')) throw new Error('HiStream session could not be established');
  return `hs_seen=1; ${pass}`;
}

export async function upstream(path: string, protectedCall = false): Promise<Response> {
  const headers: Record<string, string> = { 'user-agent': UA, referer: `${ORIGIN}/` };
  if (protectedCall) headers.cookie = await sessionCookie();
  return fetch(`${ORIGIN}/sapi/${path.replace(/^\//, '')}`, {
    headers, redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(15000)
  });
}

export function jsonError(message: string, status = 502) {
  return Response.json({ error: message }, { status });
}
