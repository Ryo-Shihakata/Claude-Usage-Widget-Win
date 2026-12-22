import type { ModelTokens } from '../../shared/types'
import { modelFamily, type ModelFamily } from '../../shared/usage'

/**
 * モデル別の公開単価（USD / 100万トークン = MTok）。
 * 出典: https://platform.claude.com/docs/en/about-claude/pricing （2026-12-22 確認）。
 * cacheWrite(5分TTL) = input × 1.25。cacheRead の倍率はモデルごとに違う（0.025〜0.1）。
 * Haiku 5.5 は入力 100K トークン以下の単価（超えると5倍だが、集計後の値からは判別できない）。
 * サブスクリプション利用では実際の請求は発生しないため、表示は「参考値」。
 */
interface ModelRate {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
}

const RATES: Record<string, ModelRate> = {
  'claude-fable-5-2': { input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10 },
  'claude-mythos-5-2': { input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10 },
  'claude-fable-5-1': { input: 10, output: 50, cacheRead: 0.25, cacheWrite: 12.5 },
  'claude-mythos-5-1': { input: 10, output: 50, cacheRead: 0.25, cacheWrite: 12.5 },
  'claude-fable-5': { input: 10, output: 50, cacheRead: 1.0, cacheWrite: 12.5 },
  'claude-mythos-5': { input: 10, output: 50, cacheRead: 1.0, cacheWrite: 12.5 },
  'claude-opus-5-6': { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  'claude-opus-5': { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  'claude-opus-4-8': { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  'claude-opus-4-7': { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  'claude-opus-4-6': { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  'claude-sonnet-5-6': { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  'claude-sonnet-5': { input: 2, output: 10, cacheRead: 0.2, cacheWrite: 2.5 },
  'claude-sonnet-4-6': { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
  'claude-sonnet-4-5': { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
  'claude-haiku-4-5': { input: 1, output: 5, cacheRead: 0.1, cacheWrite: 1.25 }
}

/** 完全一致が無いときに使う族ごとの代表モデル（例: 将来の fable / opus / sonnet / haiku 派生） */
const FAMILY_FALLBACK: Record<ModelFamily, string> = {
  fable: 'claude-fable-5-2',
  mythos: 'claude-mythos-5-2',
  opus: 'claude-opus-5-6',
  sonnet: 'claude-sonnet-5-6',
  haiku: 'claude-haiku-5-5'
}

function resolveRate(model: string): ModelRate | null {
  if (RATES[model]) return RATES[model]
  const family = modelFamily(model)
  return family ? RATES[FAMILY_FALLBACK[family]] : null
}

const PER_TOKEN = 1 / 1_000_000

/** 1モデル分のトークン内訳から推定コスト(USD)を算出。単価不明なら 0。 */
export function estimateCost(model: string, t: ModelTokens): number {
  const rate = resolveRate(model)
  if (!rate) return 0
  return (
    t.inputTokens * rate.input * PER_TOKEN +
    t.outputTokens * rate.output * PER_TOKEN +
    t.cacheReadTokens * rate.cacheRead * PER_TOKEN +
    t.cacheCreationTokens * rate.cacheWrite * PER_TOKEN
  )
}
