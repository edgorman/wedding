/**
 * @vitest-environment node
 */
import { generateKeyPairSync, createVerify } from 'node:crypto'
// @ts-expect-error -- plain JS with no declarations
import worker, { signJwt } from '../worker/index.js'

const BACKEND = 'https://api.example.run.app'

type Input = string | URL | Request

function env(config: object | null = { backendUrl: BACKEND, siteUrl: 'https://example.com' }, extra: object = {}) {
  return {
    ...extra,
    ASSETS: {
      fetch: vi.fn(async (input: Request | URL) => {
        const path = new URL(input instanceof Request ? input.url : input).pathname
        if (path === '/config.json' && config) return Response.json(config)
        return new Response('<!doctype html>')
      }),
    },
  }
}

describe('worker', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('/api', () => {
    function recorder(response: () => Response = () => Response.json({ ok: true })) {
      const seen: Request[] = []
      global.fetch = vi.fn(async (input: Input, init?: RequestInit) => {
        const request = new Request(input, init)
        seen.push(request)
        if (request.url === 'https://oauth2.googleapis.com/token') return Response.json({ id_token: 'invoker-token' })
        return response()
      }) as typeof fetch
      return seen
    }

    it('forwards the request to the backend without the prefix', async () => {
      const seen = recorder()
      const request = new Request('https://example.com/api/rsvps', {
        method: 'POST',
        body: '{"name":"x"}',
        headers: { Cookie: 'session=abc', 'X-Serverless-Authorization': 'Bearer forged' },
      })
      const response = await worker.fetch(request, env())

      expect(await response.json()).toEqual({ ok: true })
      expect(seen[0].url).toBe(`${BACKEND}/rsvps`)
      expect(seen[0].method).toBe('POST')
      expect(await seen[0].text()).toBe('{"name":"x"}')
      expect(seen[0].headers.get('Cookie')).toBe('session=abc')
      expect(seen[0].headers.get('X-Serverless-Authorization')).toBeNull()
    })

    it('signs the request for Cloud Run when it holds an invoker key, and reuses the token', async () => {
      const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
      const key = JSON.stringify({
        client_email: 'worker@example.iam.gserviceaccount.com',
        private_key_id: 'k1',
        private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
      })
      const seen = recorder()
      const e = env({ backendUrl: 'https://signed.example.run.app' }, { GCP_INVOKER_KEY: key })
      await worker.fetch(new Request('https://example.com/api/rsvps'), e)
      await worker.fetch(new Request('https://example.com/api/rsvps'), e)

      const exchanges = seen.filter((r) => r.url === 'https://oauth2.googleapis.com/token')
      expect(exchanges).toHaveLength(1)
      const form = new URLSearchParams(await exchanges[0].text())
      expect(form.get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:jwt-bearer')
      const claims = JSON.parse(Buffer.from(form.get('assertion')!.split('.')[1], 'base64url').toString())
      expect(claims).toMatchObject({ iss: 'worker@example.iam.gserviceaccount.com', target_audience: 'https://signed.example.run.app' })
      const proxied = seen.filter((r) => r.url !== 'https://oauth2.googleapis.com/token')
      expect(proxied.map((r) => r.headers.get('X-Serverless-Authorization'))).toEqual(['Bearer invoker-token', 'Bearer invoker-token'])
    })

    it('answers 429 once an address runs out', async () => {
      recorder()
      const refused = { limit: vi.fn(async () => ({ success: false })) }
      const request = new Request('https://example.com/api/rsvps', { headers: { 'CF-Connecting-IP': '203.0.113.9' } })
      const response = await worker.fetch(request, env(undefined, { IP_LIMITER: refused }))
      expect(response.status).toBe(429)
      expect(response.headers.get('Retry-After')).toBe('60')
      expect(refused.limit).toHaveBeenCalledWith({ key: 'example.com:203.0.113.9' })
    })

    it('answers 503 without a backend and 502 when it is unreachable', async () => {
      recorder()
      expect((await worker.fetch(new Request('https://example.com/api/rsvps'), env(null))).status).toBe(503)

      global.fetch = vi.fn(async () => { throw new TypeError('fetch failed') }) as typeof fetch
      vi.spyOn(console, 'error').mockImplementation(() => {})
      expect((await worker.fetch(new Request('https://example.com/api/rsvps'), env())).status).toBe(502)
    })
  })

  it('signs a JWT that the public key verifies', async () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
    const jwt: string = await signJwt(
      { client_email: 'a@b', private_key_id: 'k', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) },
      { sub: 'a@b' },
    )
    const [header, payload, signature] = jwt.split('.')
    expect(JSON.parse(Buffer.from(header, 'base64url').toString())).toEqual({ alg: 'RS256', typ: 'JWT', kid: 'k' })
    expect(createVerify('RSA-SHA256').update(`${header}.${payload}`).verify(publicKey, signature, 'base64url')).toBe(true)
  })
})
