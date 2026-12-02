/**
 * High-Performance O(1) LRU (Least Recently Used) Cache Implementation
 * Uses a doubly-linked list with a hash map to achieve strict O(1) time complexity
 * for both get and put operations, modeling classic OS virtual memory paging and cache lines.
 */

class LruNode<K, V> {
  key: K
  value: V
  prev: LruNode<K, V> | null = null
  next: LruNode<K, V> | null = null

  constructor(key: K, value: V) {
    this.key = key
    this.value = value
  }
}

export class LruCache<K, V> {
  private capacity: number
  private map: Map<K, LruNode<K, V>>
  private head: LruNode<K, V> | null = null
  private tail: LruNode<K, V> | null = null
  private hits: number = 0
  private misses: number = 0

  constructor(capacity: number = 256) {
    if (capacity <= 0) {
      throw new Error('LRU Cache capacity must be a positive integer.')
    }
    this.capacity = capacity
    this.map = new Map<K, LruNode<K, V>>()
  }

  public get(key: K): V | undefined {
    const node = this.map.get(key)
    if (!node) {
      this.misses++
      return undefined
    }

    this.hits++
    this.moveToHead(node)
    return node.value
  }

  public put(key: K, value: V): void {
    const existing = this.map.get(key)
    if (existing) {
      existing.value = value
      this.moveToHead(existing)
      return
    }

    const newNode = new LruNode(key, value)
    this.map.set(key, newNode)
    this.addToHead(newNode)

    if (this.map.size > this.capacity) {
      this.evictTail()
    }
  }

  public has(key: K): boolean {
    return this.map.has(key)
  }

  public delete(key: K): boolean {
    const node = this.map.get(key)
    if (!node) return false

    this.removeNode(node)
    this.map.delete(key)
    return true
  }

  public clear(): void {
    this.map.clear()
    this.head = null
    this.tail = null
    this.hits = 0
    this.misses = 0
  }

  public size(): number {
    return this.map.size
  }

  public getCapacity(): number {
    return this.capacity
  }

  public getStats() {
    const total = this.hits + this.misses
    return {
      size: this.map.size,
      capacity: this.capacity,
      hits: this.hits,
      misses: this.misses,
      hitRatio: total > 0 ? (this.hits / total).toFixed(3) : '0.000',
    }
  }

  private addToHead(node: LruNode<K, V>): void {
    node.prev = null
    node.next = this.head

    if (this.head) {
      this.head.prev = node
    }
    this.head = node

    if (!this.tail) {
      this.tail = node
    }
  }

  private removeNode(node: LruNode<K, V>): void {
    if (node.prev) {
      node.prev.next = node.next
    } else {
      this.head = node.next
    }

    if (node.next) {
      node.next.prev = node.prev
    } else {
      this.tail = node.prev
    }

    node.prev = null
    node.next = null
  }

  private moveToHead(node: LruNode<K, V>): void {
    if (this.head === node) return
    this.removeNode(node)
    this.addToHead(node)
  }

  private evictTail(): LruNode<K, V> | null {
    if (!this.tail) return null
    const evicted = this.tail
    this.map.delete(evicted.key)
    this.removeNode(evicted)
    return evicted
  }
}

// Global Singleton Caches for ATS and Template Computations
const globalForCache = globalThis as unknown as {
  __kernelCvAtsKeywordCache?: LruCache<string, any>
  __kernelCvSkillsTaxonomyCache?: LruCache<string, any>
}

export const atsKeywordCache =
  globalForCache.__kernelCvAtsKeywordCache || new LruCache<string, any>(512)
if (!globalForCache.__kernelCvAtsKeywordCache) {
  globalForCache.__kernelCvAtsKeywordCache = atsKeywordCache
}

export const skillsTaxonomyCache =
  globalForCache.__kernelCvSkillsTaxonomyCache || new LruCache<string, any>(256)
if (!globalForCache.__kernelCvSkillsTaxonomyCache) {
  globalForCache.__kernelCvSkillsTaxonomyCache = skillsTaxonomyCache
}
