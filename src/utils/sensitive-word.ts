import { SENSITIVE_WORDS } from './sensitive-words'

interface DfaNode {
  isEnd: boolean
  depth: number
  fail: DfaNode | null
  children: Map<string, DfaNode>
}

const createNode = (depth = 0): DfaNode => ({
  isEnd: false,
  depth,
  fail: null,
  children: new Map(),
})

// 全角转半角并转小写，保持字符一一对应，便于定位替换
function normalizeChar(ch: string): string {
  const code = ch.charCodeAt(0)
  if (ch.length === 1 && code >= 0xff01 && code <= 0xff5e) {
    return String.fromCharCode(code - 0xfee0).toLowerCase()
  }
  return ch.toLowerCase()
}

// 匹配时忽略空白、零宽字符、标点和符号，防止「傻 逼」「傻*逼」这类绕过
const IGNORED_RE = /[\s\u200b-\u200d\ufeff\p{P}\p{S}]/u

class DfaFilter {
  private root: DfaNode = createNode()

  constructor(words: string[]) {
    for (const word of words) {
      const normalized = Array.from(word).map(normalizeChar).join('')
      if (normalized) this.add(normalized)
    }
    this.buildFail()
  }

  private add(word: string) {
    let node = this.root
    for (const ch of word) {
      let next = node.children.get(ch)
      if (!next) {
        next = createNode(node.depth + 1)
        node.children.set(ch, next)
      }
      node = next
    }
    node.isEnd = true
  }

  private buildFail() {
    const queue: DfaNode[] = []
    for (const child of this.root.children.values()) {
      child.fail = this.root
      queue.push(child)
    }
    let head = 0
    while (head < queue.length) {
      const node = queue[head++]
      for (const [ch, child] of node.children) {
        let fail = node.fail!
        while (fail !== this.root && !fail.children.has(ch)) {
          fail = fail.fail!
        }
        child.fail = fail.children.get(ch) ?? this.root
        queue.push(child)
      }
    }
  }

  private scan(chars: string[]): Array<[number, number]> {
    const hits: Array<[number, number]> = []
    let node = this.root
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i]
      while (node !== this.root && !node.children.has(ch)) {
        node = node.fail!
      }
      node = node.children.get(ch) ?? this.root
      let cursor: DfaNode | null = node
      while (cursor && cursor !== this.root) {
        if (cursor.isEnd) {
          hits.push([i - cursor.depth + 1, i])
        }
        cursor = cursor.fail
      }
    }
    return hits
  }

  contains(text: string): boolean {
    const normalized = Array.from(text).map(normalizeChar)
    if (this.scan(normalized).length > 0) return true
    const compact = normalized.filter((ch) => !IGNORED_RE.test(ch))
    return this.scan(compact).length > 0
  }

  replace(text: string, mask = '*'): string {
    const chars = Array.from(text)
    const normalized = chars.map(normalizeChar)

    for (const [start, end] of this.scan(normalized)) {
      for (let i = start; i <= end; i++) chars[i] = mask
    }

    // 去掉干扰字符后再扫一遍，处理「傻 逼」「傻*逼」这类绕过，并映射回原下标
    const compact: string[] = []
    const indexMap: number[] = []
    normalized.forEach((ch, idx) => {
      if (!IGNORED_RE.test(ch)) {
        compact.push(ch)
        indexMap.push(idx)
      }
    })
    for (const [start, end] of this.scan(compact)) {
      for (let i = indexMap[start]; i <= indexMap[end]; i++) chars[i] = mask
    }

    return chars.join('')
  }
}

export const sensitiveFilter = new DfaFilter(SENSITIVE_WORDS)

export function hasSensitiveWord(text: string): boolean {
  return sensitiveFilter.contains(text)
}

export function maskSensitiveWord(text: string): string {
  return sensitiveFilter.replace(text, '*')
}
