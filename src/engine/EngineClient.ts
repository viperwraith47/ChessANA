import type { EngineLine, EngineScore, PositionEvaluation } from '../analysis/types'

export interface EvaluateOptions {
  depth: number
  multipv?: number
  signal?: AbortSignal
  onProgress?: (progress: { depth: number; nodes?: number; nps?: number }) => void
}

interface EngineJob {
  fen: string
  depth: number
  lines: Map<number, EngineLine>
  resolve: (evaluation: PositionEvaluation) => void
  reject: (error: Error) => void
  aborted: boolean
  cleanup: () => void
  timer: number | null
  onProgress?: EvaluateOptions['onProgress']
}

interface ControlWaiter {
  terminator: string
  resolve: () => void
  reject: (error: Error) => void
}

function createAbortError(): DOMException {
  return new DOMException('Analysis cancelled', 'AbortError')
}

/**
 * Minimal UCI client for the Stockfish WASM worker.
 *
 * The engine is loaded as its own worker (no bundling): the JS loader finds the
 * matching .wasm next to it. Searches are serialized because a UCI engine only
 * handles one `go` at a time. Cancelling sends `stop` and waits for `bestmove`
 * so the next search starts from a clean state.
 */
export class EngineClient {
  private worker: Worker | null = null
  private job: EngineJob | null = null
  private control: ControlWaiter | null = null
  private lock: Promise<unknown> = Promise.resolve()
  private initPromise: Promise<void> | null = null
  private ready = false
  private lastProgressAt = 0

  get isReady(): boolean {
    return this.ready
  }

  async init(options?: { hashMb?: number }): Promise<void> {
    if (this.ready) return
    if (!this.initPromise) {
      const hashMb = Math.max(1, Math.round(options?.hashMb ?? 32))
      const attempt = this.runExclusive(async () => {
        if (this.worker) return
        const workerUrl = new URL('engine/stockfish-19-lite-single.js', document.baseURI).toString()
        const worker = new Worker(workerUrl)
        this.worker = worker
        worker.onmessage = (event: MessageEvent<unknown>) => this.handleMessage(event.data)
        worker.onerror = (event: ErrorEvent) => {
          this.fail(new Error(event.message || 'The Stockfish worker crashed.'))
        }

        await this.sendAndWait('uci', 'uciok', 45_000)
        this.post(`setoption name Hash value ${hashMb}`)
        this.post('setoption name MultiPV value 2')
        await this.sendAndWait('isready', 'readyok', 45_000)
        this.ready = true
      })

      this.initPromise = attempt
      try {
        await attempt
      } catch (error) {
        this.initPromise = null
        this.resetWorker()
        throw error
      }
    } else {
      await this.initPromise
    }
  }

  /** Evaluate one FEN. Scores come back from the side-to-move point of view. */
  async evaluate(fen: string, options: EvaluateOptions): Promise<PositionEvaluation> {
    return this.runExclusive(() => {
      if (!this.worker) return Promise.reject(new Error('Stockfish is not loaded.'))
      if (options.signal?.aborted) return Promise.reject(createAbortError())

      const multipv = options.multipv ?? 2
      return new Promise<PositionEvaluation>((resolve, reject) => {
        const job: EngineJob = {
          fen,
          depth: options.depth,
          lines: new Map(),
          resolve,
          reject,
          aborted: false,
          cleanup: () => undefined,
          timer: null,
          onProgress: options.onProgress,
        }
        this.job = job

        const onAbort = () => {
          job.aborted = true
          try {
            this.post('stop')
          } catch {
            // The timeout / worker error path handles a dead engine.
          }
        }
        if (options.signal) {
          options.signal.addEventListener('abort', onAbort, { once: true })
          job.cleanup = () => options.signal?.removeEventListener('abort', onAbort)
        }

        job.timer = window.setTimeout(() => {
          if (this.job !== job) return
          this.finishJob(job)
          job.reject(new Error('Stockfish did not answer in time. Try a lower depth.'))
          this.resetWorker()
        }, 180_000)

        try {
          this.post(`setoption name MultiPV value ${multipv}`)
          this.post(`position fen ${fen}`)
          this.post(`go depth ${options.depth}`)
        } catch (error) {
          this.finishJob(job)
          job.reject(error instanceof Error ? error : new Error(String(error)))
        }
      })
    })
  }

  dispose(): void {
    this.ready = false
    this.initPromise = null
    this.resetWorker()
  }

  private runExclusive<T>(task: () => Promise<T> | T): Promise<T> {
    const result = this.lock.then(task, task)
    this.lock = result.then(
      () => undefined,
      () => undefined,
    )
    return result
  }

  private post(command: string): void {
    if (!this.worker) throw new Error('Stockfish is not loaded.')
    this.worker.postMessage(command)
  }

  private sendAndWait(command: string, terminator: string, timeoutMs: number): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        if (this.control?.terminator === terminator) this.control = null
        reject(new Error(`Stockfish did not send "${terminator}" in time.`))
      }, timeoutMs)

      this.control = {
        terminator,
        resolve: () => {
          window.clearTimeout(timer)
          this.control = null
          resolve()
        },
        reject: (error: Error) => {
          window.clearTimeout(timer)
          this.control = null
          reject(error)
        },
      }

      try {
        this.post(command)
      } catch (error) {
        this.control?.reject(error instanceof Error ? error : new Error(String(error)))
      }
    })
  }

  private handleMessage(data: unknown): void {
    const line = this.coerceLine(data)
    if (!line) return

    const trimmed = line.trim()
    if (this.control && trimmed === this.control.terminator) {
      this.control.resolve()
      return
    }

    if (trimmed.startsWith('info ')) {
      this.handleInfo(trimmed)
      return
    }

    if (trimmed.startsWith('bestmove')) {
      this.handleBestMove(trimmed)
    }
  }

  private coerceLine(data: unknown): string | null {
    if (typeof data === 'string') return data
    if (data && typeof data === 'object' && 'data' in data) {
      const inner = (data as { data: unknown }).data
      if (typeof inner === 'string') return inner
    }
    return null
  }

  private handleInfo(line: string): void {
    const job = this.job
    if (!job) return

    const scoreMatch = /\bscore (cp|mate) (-?\d+)\b/.exec(line)
    if (!scoreMatch) return

    const depth = Number.parseInt(/\bdepth (\d+)/.exec(line)?.[1] ?? '0', 10)
    const multipv = Number.parseInt(/\bmultipv (\d+)/.exec(line)?.[1] ?? '1', 10)
    const pvMatch = /\bpv (.+)$/.exec(line)
    const score: EngineScore = {
      type: scoreMatch[1] as 'cp' | 'mate',
      value: Number.parseInt(scoreMatch[2], 10),
    }

    job.lines.set(multipv, {
      multipv,
      score,
      pv: pvMatch ? pvMatch[1].trim().split(/\s+/) : [],
    })

    const now = performance.now()
    if (now - this.lastProgressAt > 120) {
      this.lastProgressAt = now
      const nodes = /\bnodes (\d+)/.exec(line)?.[1]
      const nps = /\bnps (\d+)/.exec(line)?.[1]
      job.onProgress?.({ depth, nodes: nodes ? Number(nodes) : undefined, nps: nps ? Number(nps) : undefined })
    }
  }

  private handleBestMove(line: string): void {
    const job = this.job
    if (!job) return

    const bestRaw = line.split(/\s+/)[1]
    const bestMove = bestRaw && bestRaw !== '(none)' ? bestRaw : null
    const evaluation: PositionEvaluation = {
      depth: job.depth,
      lines: [...job.lines.values()].sort((a, b) => a.multipv - b.multipv),
      bestMove,
    }

    const wasAborted = job.aborted
    this.finishJob(job)
    if (wasAborted) job.reject(createAbortError())
    else job.resolve(evaluation)
  }

  private finishJob(job: EngineJob): void {
    if (job.timer !== null) {
      window.clearTimeout(job.timer)
      job.timer = null
    }
    job.cleanup()
    if (this.job === job) this.job = null
  }

  private fail(error: Error): void {
    const job = this.job
    if (job) {
      this.finishJob(job)
      job.reject(error)
    }
    this.control?.reject(error)
    this.ready = false
    this.initPromise = null
    this.resetWorker()
  }

  private resetWorker(): void {
    this.ready = false
    this.initPromise = null
    if (this.worker) {
      this.worker.onmessage = null
      this.worker.onerror = null
      this.worker.terminate()
      this.worker = null
    }
    if (this.job) {
      this.finishJob(this.job)
      this.job = null
    }
    this.control = null
  }
}

let sharedEngine: EngineClient | null = null

/** One engine per tab, shared across React remounts. */
export function getSharedEngine(): EngineClient {
  if (!sharedEngine) sharedEngine = new EngineClient()
  return sharedEngine
}
