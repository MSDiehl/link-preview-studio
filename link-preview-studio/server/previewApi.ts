import { lookup } from 'node:dns/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { isIP } from 'node:net'
import type { Connect, Plugin } from 'vite'

import { REQUIRED_TAG_KEYS, type MetaTagKey, type PreviewResponse } from '../src/types'

const API_PATH = '/api/preview'
const MAX_REDIRECTS = 5
const MAX_HTML_BYTES = 1_000_000
const REQUEST_TIMEOUT_MS = 8_000

interface PreviewRequestBody {
  url?: string
  utm?: Partial<Record<keyof UTMParamsShape, string>>
}

interface UTMParamsShape {
  source: string
  medium: string
  campaign: string
  term: string
  content: string
}

class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

export function previewApiPlugin(): Plugin {
  const middleware = createPreviewMiddleware()

  return {
    name: 'link-preview-api',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

function createPreviewMiddleware(): Connect.NextHandleFunction {
  return (req, res, next) => {
    const pathname = getPathname(req.url)

    if (pathname !== API_PATH) {
      next()
      return
    }

    void handlePreviewRequest(req, res).catch((error: unknown) => {
      const normalizedError =
        error instanceof HttpError
          ? error
          : new HttpError(500, 'Something went wrong while building the preview.')

      sendJson(res, normalizedError.status, {
        error: normalizedError.message,
      })
    })
  }
}

async function handlePreviewRequest(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    throw new HttpError(405, 'Use POST /api/preview with a JSON body.')
  }

  const body = await readJsonBody(req)
  const requestedUrl = normalizeRequestedUrl(body.url, body.utm)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetchHtml(requestedUrl, controller.signal)
    const payload = await buildPreviewPayload(requestedUrl, response)

    sendJson(res, 200, payload)
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new HttpError(504, 'Timed out while fetching the page. Try again in a moment.')
    }

    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

async function buildPreviewPayload(
  requestedUrl: string,
  response: Response,
): Promise<PreviewResponse> {
  if (!response.ok) {
    throw new HttpError(
      502,
      `The page responded with HTTP ${response.status}, so a preview could not be generated.`,
    )
  }

  const contentType = response.headers.get('content-type') ?? ''

  if (contentType && !/text\/html|application\/xhtml\+xml/i.test(contentType)) {
    throw new HttpError(
      415,
      `This URL returned "${contentType}" instead of HTML, so there are no social tags to inspect.`,
    )
  }

  const declaredLength = Number(response.headers.get('content-length'))
  if (Number.isFinite(declaredLength) && declaredLength > MAX_HTML_BYTES) {
    throw new HttpError(413, 'This page is too large to inspect safely.')
  }

  const html = await readBodyWithLimit(response, MAX_HTML_BYTES)
  const fetchedUrl = response.url || requestedUrl
  const tags = extractTags(html, fetchedUrl)
  const present = REQUIRED_TAG_KEYS.filter((key) => Boolean(tags[key]))

  if (present.length === 0) {
    throw new HttpError(
      422,
      'This page does not expose any supported Open Graph, Twitter, or description tags yet.',
    )
  }

  const missing = REQUIRED_TAG_KEYS.filter((key) => !tags[key])
  const health = {
    total: REQUIRED_TAG_KEYS.length,
    present,
    missing,
    score: Math.round((present.length / REQUIRED_TAG_KEYS.length) * 100),
  }
  const warnings = buildWarnings({
    requestedUrl,
    fetchedUrl,
    tags,
  })

  return {
    checkedAt: new Date().toISOString(),
    fetchedUrl,
    requestedUrl,
    resolved: {
      description:
        firstNonEmpty(
          tags['twitter:description'],
          tags['og:description'],
          tags['meta:description'],
        ) ?? null,
      image:
        firstNonEmpty(tags['twitter:image'], tags['og:image']) ?? null,
      title:
        firstNonEmpty(tags['twitter:title'], tags['og:title'], tags['page:title']) ??
        null,
      twitterCard: tags['twitter:card'],
      url: firstNonEmpty(tags['og:url'], fetchedUrl) ?? fetchedUrl,
    },
    statusCode: response.status,
    tags,
    warnings,
    health,
  }
}

async function fetchHtml(url: string, signal: AbortSignal): Promise<Response> {
  let currentUrl = new URL(url)

  for (let index = 0; index < MAX_REDIRECTS; index += 1) {
    await assertPublicUrl(currentUrl)

    const response = await fetch(currentUrl, {
      headers: {
        'accept-language': 'en-US,en;q=0.9',
        'user-agent':
          'Link Preview Studio/1.0 (+https://example.local/link-preview-studio)',
      },
      redirect: 'manual',
      signal,
    })

    if (!isRedirect(response.status)) {
      return response
    }

    const location = response.headers.get('location')
    if (!location) {
      throw new HttpError(502, 'The page redirected without a destination URL.')
    }

    currentUrl = new URL(location, currentUrl)
  }

  throw new HttpError(508, 'Too many redirects while trying to resolve that URL.')
}

async function assertPublicUrl(url: URL): Promise<void> {
  if (!/^https?:$/.test(url.protocol)) {
    throw new HttpError(400, 'Enter a valid public http:// or https:// URL.')
  }

  if (url.username || url.password) {
    throw new HttpError(400, 'URLs with embedded credentials are not allowed.')
  }

  const hostname = url.hostname.toLowerCase()
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local')
  ) {
    throw new HttpError(400, 'Only publicly reachable URLs can be inspected.')
  }

  if (isIP(hostname) && !isPublicIp(hostname)) {
    throw new HttpError(400, 'Private or loopback IP addresses are not allowed.')
  }

  const records = await lookup(hostname, {
    all: true,
    verbatim: true,
  }).catch(() => {
    throw new HttpError(400, 'That hostname could not be resolved.')
  })

  if (records.length === 0) {
    throw new HttpError(400, 'That hostname did not resolve to a public address.')
  }

  if (records.some((record) => !isPublicIp(record.address))) {
    throw new HttpError(400, 'That hostname resolves to a private network address.')
  }
}

async function readJsonBody(req: IncomingMessage): Promise<PreviewRequestBody> {
  const chunks: Uint8Array[] = []

  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }

  if (chunks.length === 0) {
    return {}
  }

  const raw = Buffer.concat(chunks).toString('utf8')

  try {
    return JSON.parse(raw) as PreviewRequestBody
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON.')
  }
}

async function readBodyWithLimit(response: Response, limit: number): Promise<string> {
  if (!response.body) {
    return ''
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let byteCount = 0
  let html = ''

  while (true) {
    const { done, value } = await reader.read()

    if (done) {
      break
    }

    if (!value) {
      continue
    }

    byteCount += value.byteLength

    if (byteCount > limit) {
      await reader.cancel().catch(() => undefined)
      throw new HttpError(413, 'This page is too large to inspect safely.')
    }

    html += decoder.decode(value, {
      stream: true,
    })
  }

  html += decoder.decode()
  return html
}

function extractTags(html: string, fetchedUrl: string): Record<MetaTagKey, string | null> {
  const tags = Object.fromEntries(
    REQUIRED_TAG_KEYS.map((key) => [key, null]),
  ) as Record<MetaTagKey, string | null>

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  tags['page:title'] = titleMatch ? normalizeText(titleMatch[1]) : null

  for (const metaTag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = parseAttributes(metaTag[0])
    const name = attributes.name?.toLowerCase()
    const property = attributes.property?.toLowerCase()
    const content = normalizeText(attributes.content)

    if (!content) {
      continue
    }

    if (property && isRequiredTag(property)) {
      tags[property] = normalizeMetaValue(property, content, fetchedUrl)
    }

    if (name === 'description') {
      tags['meta:description'] = content
      continue
    }

    if (name && isRequiredTag(name)) {
      tags[name] = normalizeMetaValue(name, content, fetchedUrl)
      continue
    }

    if (name === 'twitter:image:src' && !tags['twitter:image']) {
      tags['twitter:image'] = normalizeMetaValue('twitter:image', content, fetchedUrl)
    }
  }

  return tags
}

function normalizeRequestedUrl(
  rawUrl: string | undefined,
  utm: PreviewRequestBody['utm'],
): string {
  if (!rawUrl?.trim()) {
    throw new HttpError(400, 'Paste a public URL to inspect.')
  }

  let url: URL

  try {
    url = new URL(rawUrl.trim())
  } catch {
    throw new HttpError(400, 'Enter a valid absolute URL, including http:// or https://.')
  }

  const params = [
    ['utm_source', utm?.source],
    ['utm_medium', utm?.medium],
    ['utm_campaign', utm?.campaign],
    ['utm_term', utm?.term],
    ['utm_content', utm?.content],
  ] as const

  for (const [key, value] of params) {
    const trimmed = value?.trim()

    if (trimmed) {
      url.searchParams.set(key, trimmed)
    }
  }

  return url.toString()
}

function buildWarnings({
  requestedUrl,
  fetchedUrl,
  tags,
}: {
  requestedUrl: string
  fetchedUrl: string
  tags: Record<MetaTagKey, string | null>
}): string[] {
  const warnings: string[] = []

  if (requestedUrl !== fetchedUrl) {
    warnings.push('The URL redirected before the preview was generated.')
  }

  if (!tags['og:image'] && !tags['twitter:image']) {
    warnings.push('No social image tag was found, so some previews may feel incomplete.')
  }

  if (!tags['og:title'] && !tags['twitter:title']) {
    warnings.push('The page relies on its document title instead of dedicated social title tags.')
  }

  if (!tags['og:description'] && !tags['twitter:description']) {
    warnings.push('The preview falls back to the page description because social copy is missing.')
  }

  return warnings
}

function parseAttributes(tag: string): Record<string, string> {
  const attributes: Record<string, string> = {}
  const pattern =
    /([^\s"'=<>`/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g

  for (const match of tag.matchAll(pattern)) {
    const [, key, doubleQuoted, singleQuoted, unquoted] = match
    attributes[key.toLowerCase()] = doubleQuoted ?? singleQuoted ?? unquoted ?? ''
  }

  return attributes
}

function normalizeMetaValue(
  key: MetaTagKey,
  value: string,
  baseUrl: string,
): string {
  if (key === 'og:image' || key === 'twitter:image' || key === 'og:url') {
    try {
      return new URL(value, baseUrl).toString()
    } catch {
      return value
    }
  }

  return value
}

function normalizeText(value: string | undefined): string | null {
  if (!value) {
    return null
  }

  const decoded = decodeHtmlEntities(value)
    .replace(/\s+/g, ' ')
    .trim()

  return decoded || null
}

function decodeHtmlEntities(value: string): string {
  return value.replace(
    /&(#x?[0-9a-f]+|amp|apos|gt|lt|nbsp|quot);/gi,
    (entity, token: string) => {
      const normalized = token.toLowerCase()

      switch (normalized) {
        case 'amp':
          return '&'
        case 'apos':
          return "'"
        case 'gt':
          return '>'
        case 'lt':
          return '<'
        case 'nbsp':
          return ' '
        case 'quot':
          return '"'
        default:
          if (normalized.startsWith('#x')) {
            return String.fromCodePoint(Number.parseInt(normalized.slice(2), 16))
          }

          if (normalized.startsWith('#')) {
            return String.fromCodePoint(Number.parseInt(normalized.slice(1), 10))
          }

          return entity
      }
    },
  )
}

function getPathname(rawUrl: string | undefined): string {
  if (!rawUrl) {
    return ''
  }

  try {
    return new URL(rawUrl, 'http://localhost').pathname
  } catch {
    return rawUrl
  }
}

function firstNonEmpty(...values: Array<string | null | undefined>): string | undefined {
  return values.find((value) => Boolean(value))
}

function isRedirect(status: number): boolean {
  return status === 301 || status === 302 || status === 303 || status === 307 || status === 308
}

function isRequiredTag(value: string): value is MetaTagKey {
  return REQUIRED_TAG_KEYS.includes(value as MetaTagKey)
}

function isPublicIp(address: string): boolean {
  const version = isIP(address)

  if (version === 4) {
    const [first, second] = address.split('.').map(Number)

    if (first === 0 || first === 10 || first === 127) {
      return false
    }

    if (first === 100 && second >= 64 && second <= 127) {
      return false
    }

    if (first === 169 && second === 254) {
      return false
    }

    if (first === 172 && second >= 16 && second <= 31) {
      return false
    }

    if (first === 192 && second === 0) {
      return false
    }

    if (first === 192 && second === 168) {
      return false
    }

    if (first === 198 && (second === 18 || second === 19)) {
      return false
    }

    if (first >= 224) {
      return false
    }

    return true
  }

  if (version === 6) {
    const normalized = address.toLowerCase()

    if (normalized === '::' || normalized === '::1') {
      return false
    }

    if (normalized.startsWith('::ffff:')) {
      return isPublicIp(normalized.slice(7))
    }

    if (normalized.startsWith('fc') || normalized.startsWith('fd')) {
      return false
    }

    if (
      normalized.startsWith('fe8') ||
      normalized.startsWith('fe9') ||
      normalized.startsWith('fea') ||
      normalized.startsWith('feb')
    ) {
      return false
    }

    return true
  }

  return false
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  if (res.headersSent) {
    return
  }

  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}
