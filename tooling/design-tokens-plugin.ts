/**
 * Vite plugin, dev server only (`apply: 'serve'`): lets the board's Setup tab save token values
 * into src/foundations/*.css. Production builds never include it.
 *
 *   GET  /__design-tokens  -> { tokens, themes: { light, dark } }
 *   POST /__design-tokens  <- { tokens?: { "--name": "value" }, themes?: { light?, dark? }, fonts?: [] }
 *
 * `tokens` are the :root tokens of tokens.css and typography.css; `themes` are the semantic
 * tokens of each theme block in themes.css, whose values may only point at a palette token
 * (`var(--color-name-500)`). Only tokens already declared can change, values are checked against
 * a safe character set, requests must be same-origin JSON with the X-Design-Setup header, and a
 * save is all or nothing.
 * `fonts` lists the web font packages the chosen stacks need: missing ones are installed with the
 * project's package manager (from the Setup tab catalogue only), then fonts.css imports them.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { FONTS } from '../src/design-system/setup/fonts.ts'

export const ENDPOINT = '/__design-tokens'
export const EDITABLE_FILES = ['tokens.css', 'typography.css']
export const THEMES_FILE = 'themes.css'
export const THEME_NAMES = ['light', 'dark'] as const
export type ThemeName = (typeof THEME_NAMES)[number]

const NAME = /^--[a-z0-9-]+$/
/** Colors, lengths, font stacks, shadows, easings: no `;`, braces, `<`, `\`, `/*` or newlines. */
const VALUE = /^(?!.*\/\*)[\w\s#%.,()'"/+-]{1,300}$/
/** A semantic theme token may only reference a palette token. */
const THEME_VALUE = /^var\(--color-[a-z]+-\d+\)$/

/** `--name: value;` declarations directly inside `:root { ... }` blocks. */
export function rootTokens(css: string): Record<string, string> {
  const out: Record<string, string> = {}
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const [, selector, body] of withoutComments.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    if (selector!.trim() !== ':root') continue
    for (const [, name, value] of body!.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      out[name!] = value!.trim()
    }
  }
  return out
}

const isThemeBlock = (selector: string, theme: ThemeName) =>
  selector.includes(`[data-theme='${theme}']`)

/** Declarations in the rule blocks of one theme (themes.css). */
export function themeTokens(css: string, theme: ThemeName): Record<string, string> {
  const out: Record<string, string> = {}
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const [, selector, body] of withoutComments.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    if (!isThemeBlock(selector!, theme)) continue
    for (const [, name, value] of body!.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      out[name!] = value!.trim()
    }
  }
  return out
}

/** Rewrites declarations inside the blocks of one theme only. */
export function applyThemeTokens(
  css: string,
  theme: ThemeName,
  updates: Record<string, string>,
): { css: string; applied: string[] } {
  const applied = new Set<string>()
  const next = css.replace(/([^{}]*)\{([^{}]*)\}/g, (block, selector: string, body: string) => {
    if (!isThemeBlock(selector, theme)) return block
    let changed = body
    for (const [name, value] of Object.entries(updates)) {
      const escaped = name.replace(/[-]/g, '\\-')
      const re = new RegExp(`(^\\s*${escaped}\\s*:\\s*)[^;]+(;)`, 'm')
      if (re.test(changed)) {
        changed = changed.replace(re, `$1${value}$2`)
        applied.add(name)
      }
    }
    return `${selector}{${changed}}`
  })
  return { css: next, applied: [...applied] }
}

export function validateThemes(themes: unknown): Record<ThemeName, Record<string, string>> {
  const out = { light: {}, dark: {} } as Record<ThemeName, Record<string, string>>
  if (themes === undefined) return out
  if (!themes || typeof themes !== 'object' || Array.isArray(themes)) {
    throw new Error('Expected themes: { light?: {...}, dark?: {...} }')
  }
  for (const [theme, updates] of Object.entries(themes)) {
    if (!THEME_NAMES.includes(theme as ThemeName)) throw new Error(`Unknown theme: ${theme}`)
    const checked = validate(updates)
    for (const [name, value] of Object.entries(checked)) {
      if (!THEME_VALUE.test(value)) {
        throw new Error(
          `${theme} ${name} must point at a palette token, e.g. var(--color-primary-500)`,
        )
      }
    }
    out[theme as ThemeName] = checked
  }
  return out
}

export const FONTS_FILE = 'fonts.css'
const FONT_PACKAGES = new Set(FONTS.flatMap((f) => (f.package ? [f.package] : [])))

/** Only packages from the Setup tab's font catalogue may be installed. */
export function validateFonts(fonts: unknown): string[] | undefined {
  if (fonts === undefined) return undefined
  if (!Array.isArray(fonts) || fonts.some((f) => typeof f !== 'string' || !FONT_PACKAGES.has(f))) {
    throw new Error('Expected fonts: a list of packages from the Setup tab font catalogue')
  }
  return [...new Set(fonts as string[])]
}

export function fontsCss(packages: string[]): string {
  const header =
    '/*\n * FOUNDATIONS — web font files (layer 1).\n' +
    " * Written by the board's Setup tab when you save the fonts: one import per self-hosted web font\n" +
    ' * (Fontsource, installed as a dependency). Empty while every --font-* is a system stack.\n */\n'
  return header + packages.map((p) => `@import '${p}';\n`).join('')
}

/** The install command of the project's package manager, from its lockfile. */
export function installCommand(root: string, packages: string[]): [string, string[]] {
  const has = (file: string) => existsSync(join(root, file))
  if (has('pnpm-lock.yaml')) return ['pnpm', ['add', ...packages]]
  if (has('yarn.lock')) return ['yarn', ['add', ...packages]]
  if (has('bun.lock') || has('bun.lockb')) return ['bun', ['add', ...packages]]
  return ['npm', ['install', ...packages]]
}

export function validate(updates: unknown): Record<string, string> {
  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    throw new Error('Expected { tokens: { "--name": "value" } }')
  }
  const out: Record<string, string> = {}
  for (const [name, value] of Object.entries(updates)) {
    if (!NAME.test(name)) throw new Error(`Invalid token name: ${name}`)
    if (typeof value !== 'string' || !VALUE.test(value.trim()) || /[\r\n]/.test(value)) {
      throw new Error(`Invalid value for ${name}`)
    }
    out[name] = value.trim()
  }
  return out
}

/** Rewrites the values of tokens declared in `css`; returns the new text and the names it set. */
export function applyTokens(
  css: string,
  updates: Record<string, string>,
): { css: string; applied: string[] } {
  const declared = rootTokens(css)
  const applied: string[] = []
  let next = css
  for (const [name, value] of Object.entries(updates)) {
    if (!(name in declared)) continue
    const escaped = name.replace(/[-]/g, '\\-')
    next = next.replace(new RegExp(`(^\\s*${escaped}\\s*:\\s*)[^;]+(;)`, 'm'), `$1${value}$2`)
    applied.push(name)
  }
  return { css: next, applied }
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk: Buffer) => {
      data += chunk
      if (data.length > 64 * 1024) reject(new Error('Body too large'))
    })
    req.on('end', () => resolve(data))
    req.on('error', reject)
  })
}

export function designTokensPlugin(): Plugin {
  let root = process.cwd()
  const fileOf = (name: string) => join(root, 'src/foundations', name)

  return {
    name: 'almost-a-cms:design-tokens',
    apply: 'serve',
    configResolved(config) {
      root = config.root
    },
    configureServer(server) {
      server.middlewares.use(ENDPOINT, (req, res) => {
        void (async () => {
          try {
            if (req.method === 'GET') {
              const tokens = Object.assign(
                {},
                ...EDITABLE_FILES.map((f) => rootTokens(readFileSync(fileOf(f), 'utf8'))),
              )
              const themesCss = readFileSync(fileOf(THEMES_FILE), 'utf8')
              const themes = Object.fromEntries(
                THEME_NAMES.map((t) => [t, themeTokens(themesCss, t)]),
              )
              return send(res, 200, { tokens, themes })
            }
            if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' })

            const origin = req.headers.origin
            if (origin && new URL(origin).host !== req.headers.host) {
              return send(res, 403, { error: 'Cross-origin request refused' })
            }
            if (
              req.headers['x-design-setup'] !== '1' ||
              !String(req.headers['content-type']).startsWith('application/json')
            ) {
              return send(res, 400, { error: 'Expected JSON with the X-Design-Setup header' })
            }

            const body = JSON.parse(await readBody(req)) as {
              tokens?: unknown
              themes?: unknown
              fonts?: unknown
            }
            const updates = validate(body.tokens ?? {})
            const themeUpdates = validateThemes(body.themes)
            const fonts = validateFonts(body.fonts)
            // Compute every file first, write only if all tokens are known: all or nothing.
            const results = EDITABLE_FILES.map((file) => {
              const path = fileOf(file)
              const before = readFileSync(path, 'utf8')
              return { path, before, ...applyTokens(before, updates) }
            })
            const applied = results.flatMap((r) => r.applied)
            const unknown = Object.keys(updates).filter((n) => !applied.includes(n))

            const themesPath = fileOf(THEMES_FILE)
            const themesBefore = readFileSync(themesPath, 'utf8')
            let themesCss = themesBefore
            for (const theme of THEME_NAMES) {
              const result = applyThemeTokens(themesCss, theme, themeUpdates[theme])
              themesCss = result.css
              for (const name of Object.keys(themeUpdates[theme])) {
                if (result.applied.includes(name)) applied.push(`${theme}:${name}`)
                else unknown.push(`${theme}:${name}`)
              }
            }

            if (unknown.length) {
              return send(res, 422, { error: `Not declared: ${unknown.join(', ')}` })
            }
            let installed: string[] = []
            if (fonts) {
              const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
                dependencies?: Record<string, string>
              }
              installed = fonts.filter((f) => !pkg.dependencies?.[f])
              if (installed.length) {
                const [bin, args] = installCommand(root, installed)
                const run = spawnSync(bin, args, {
                  cwd: root,
                  encoding: 'utf8',
                  shell: process.platform === 'win32',
                })
                if (run.status !== 0) {
                  return send(res, 500, {
                    error: `${bin} ${args.join(' ')} failed, nothing was saved: ${(run.stderr || run.stdout).slice(-400)}`,
                  })
                }
              }
            }
            for (const r of results) if (r.css !== r.before) writeFileSync(r.path, r.css)
            if (themesCss !== themesBefore) writeFileSync(themesPath, themesCss)
            if (fonts) {
              const path = fileOf(FONTS_FILE)
              const css = fontsCss(fonts)
              if (readFileSync(path, 'utf8') !== css) writeFileSync(path, css)
            }
            return send(res, 200, { applied, installed })
          } catch (error) {
            return send(res, 400, { error: (error as Error).message })
          }
        })()
      })
    },
  }
}
