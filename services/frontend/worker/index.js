const TOKEN_URL = 'https://oauth2.googleapis.com/token'
// Refresh the invoker token this long before Google says it expires.
const TOKEN_MARGIN_MS = 5 * 60 * 1000

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const config = await readConfig(env, url)
    const prod = !!config.siteUrl && url.hostname === new URL(config.siteUrl).hostname
    config.siteUrl ||= url.origin
    const response = await route(request, env, url, config, prod)
    if (prod) return response
    const marked = new Response(response.body, response)
    marked.headers.set('X-Robots-Tag', 'noindex')
    return marked
  },
}

async function route(request, env, url, config, prod) {
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return api(request, env, url, config)
  if (url.pathname === '/robots.txt') {
    const body = prod
      ? `User-agent: *\nAllow: /\nSitemap: ${config.siteUrl}/sitemap.xml\n`
      : 'User-agent: *\nDisallow: /\n'
    return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }
  if (url.pathname === '/sitemap.xml') {
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      `  <url><loc>${config.siteUrl}/</loc></url>`,
      '</urlset>',
      '',
    ].join('\n')
    return new Response(xml, {
      headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
    })
  }
  return env.ASSETS.fetch(request)
}

// The browser reaches the backend only here: same origin, so no CORS, rate-limited at the edge, and
// signed with an invoker token because Cloud Run admits nobody else (docs/decisions/0004-frontend.md).
async function api(request, env, url, config) {
  const limited = await rateLimited(request, env, url)
  if (limited) return limited
  if (!config.backendUrl) return Response.json({ error: 'no backend is configured' }, { status: 503 })

  const target = config.backendUrl + (url.pathname.slice('/api'.length) || '/') + url.search
  try {
    return await backendFetch(env, config, new Request(target, request))
  } catch (e) {
    console.error(`Backend unreachable: ${e instanceof Error ? e.message : e}`)
    return Response.json({ error: 'backend unavailable' }, { status: 502 })
  }
}

async function rateLimited(request, env, url) {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
  if (env.IP_LIMITER && !(await env.IP_LIMITER.limit({ key: `${url.hostname}:${ip}` })).success) {
    return Response.json({ error: 'too many requests' }, { status: 429, headers: { 'Retry-After': '60' } })
  }
  return null
}

async function backendFetch(env, config, request) {
  const signed = new Request(request)
  signed.headers.delete('X-Serverless-Authorization')
  if (env.GCP_INVOKER_KEY) {
    // Cloud Run checks this header instead of Authorization, which stays the app's own.
    signed.headers.set('X-Serverless-Authorization', `Bearer ${await invokerToken(env.GCP_INVOKER_KEY, config.backendUrl)}`)
  }
  return fetch(signed)
}

const tokens = new Map()

export async function invokerToken(keyJson, audience) {
  const cached = tokens.get(audience)
  if (cached && cached.expiresAt - TOKEN_MARGIN_MS > Date.now()) return cached.token

  const key = JSON.parse(keyJson)
  const now = Math.floor(Date.now() / 1000)
  const assertion = await signJwt(key, {
    iss: key.client_email,
    sub: key.client_email,
    aud: TOKEN_URL,
    target_audience: audience,
    iat: now,
    exp: now + 3600,
  })
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  })
  if (!response.ok) throw new Error(`the token exchange answered ${response.status}`)
  const { id_token: token } = await response.json()
  tokens.set(audience, { token, expiresAt: (now + 3600) * 1000 })
  return token
}

export async function signJwt(key, claims) {
  const encode = (value) => base64url(new TextEncoder().encode(JSON.stringify(value)))
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT', kid: key.private_key_id })}.${encode(claims)}`
  const der = Uint8Array.from(atob(key.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0))
  const signer = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', signer, new TextEncoder().encode(unsigned))
  return `${unsigned}.${base64url(new Uint8Array(signature))}`
}

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function readConfig(env, url) {
  let config = {}
  try {
    const response = await env.ASSETS.fetch(new URL('/config.json', url))
    if (response.ok) config = await response.json()
  } catch {
    // Missing: the static assets answer the SPA shell instead, which isn't JSON.
  }
  const text = (value) => (typeof value === 'string' ? value.replace(/\/$/, '') : '')
  return { backendUrl: text(config.backendUrl), siteUrl: text(config.siteUrl) }
}
