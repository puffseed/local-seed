import type { InjectionKey } from 'vue'
import type { Transport } from '@local-seed/core'
import type { ChatEngine } from '@local-seed/core'

export interface SeedRuntime {
  transport: Transport
  engine: ChatEngine
}

export const SEED_RUNTIME_KEY: InjectionKey<SeedRuntime> = Symbol('local-seed-runtime')
