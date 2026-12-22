import { createApp as createVueApp, defineComponent, h, type App as VueApp, type Plugin } from 'vue'
import { createRouter, createWebHashHistory, RouterView, type RouteRecordRaw } from 'vue-router'
import { ChatEngine, runtimeStore, type Transport } from '@local-seed/core'
import { SEED_RUNTIME_KEY } from '@local-seed/composables'
import { AppShell, ChatPane, HomePage, PlaceholderPane, ProviderPane, WorkspacePage } from '@local-seed/ui'

export interface CreateSeedAppOptions {
  transport: Transport
  appName: string
  mount: string | Element
  plugins?: Array<Plugin | [Plugin, ...unknown[]]>
}

export async function createSeedApp(options: CreateSeedAppOptions): Promise<VueApp> {
  const engine = new ChatEngine(options.transport)
  const capabilities = await options.transport.probe()
  runtimeStore.getState().setRuntime(options.transport.runtime)
  runtimeStore.getState().setCapabilities(capabilities)
  runtimeStore.getState().setProviders(await options.transport.invoke('provider_list'))
  await engine.refreshSessions()

  const routes: RouteRecordRaw[] = [
    { path: '/', name: 'home', component: HomePage },
    { path: '/workspace', name: 'workspace', component: WorkspacePage },
    { path: '/chat', component: ChatPane },
    { path: '/providers', component: ProviderPane },
    {
      path: '/knowledge',
      component: PlaceholderPane,
      props: { title: '知识库', description: 'RAG 全链路在 v0.5 接入。当前仅保留入口与能力探测。' },
    },
    {
      path: '/settings',
      component: PlaceholderPane,
      props: {
        title: '设置中心',
        description: `运行时 ${options.transport.runtime}；密钥保管 ${capabilities.keyVault}；本地推理 ${capabilities.localInference ? '可用' : '不可用'}。`,
      },
    },
  ]

  if (capabilities.localInference) {
    routes.push({
      path: '/models',
      component: PlaceholderPane,
      props: { title: '本地模型', description: '仅桌面端可见。MVP 默认对接本机 Ollama。' },
    })
  }

  const router = createRouter({
    history: createWebHashHistory(),
    routes,
  })

  const Root = defineComponent({
    name: 'LocalSeedRoot',
    render() {
      return h(AppShell, { appName: options.appName }, () => h(RouterView))
    },
  })

  const app = createVueApp(Root)
  app.provide(SEED_RUNTIME_KEY, { transport: options.transport, engine })
  app.use(router)
  for (const plugin of options.plugins ?? []) {
    if (Array.isArray(plugin)) app.use(plugin[0], plugin[1])
    else app.use(plugin)
  }
  app.mount(options.mount)
  return app
}
