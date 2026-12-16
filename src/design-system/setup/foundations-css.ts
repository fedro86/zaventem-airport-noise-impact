/**
 * Reads token declarations out of the foundations CSS and resolves `var()` chains.
 * Used by the contrast test, which checks the real files rather than a copy.
 */

export type TokenMap = Record<string, string>

/** Every `--token: value;` inside rule blocks whose selector matches `selector`. */
export function declarations(css: string, selector: (sel: string) => boolean): TokenMap {
  const out: TokenMap = {}
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const [, sel, body] of withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selector(sel!.trim())) continue
    for (const [, name, value] of body!.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      out[name!] = value!.trim()
    }
  }
  return out
}

/** Follows `var(--x)` references until a literal value (or throws on a missing token or loop). */
export function resolveToken(tokens: TokenMap, name: string, seen: string[] = []): string {
  if (seen.includes(name)) throw new Error(`Token loop: ${[...seen, name].join(' -> ')}`)
  const value = tokens[name]
  if (value === undefined) throw new Error(`Token ${name} is not declared`)
  const ref = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value)
  return ref ? resolveToken(tokens, ref[1]!, [...seen, name]) : value
}
