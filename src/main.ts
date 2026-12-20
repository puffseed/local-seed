import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import codingUI from '@/coding-ui'
import { APP_NAME } from '@/config/app'

import './styles/app.scss'

const app = createApp(App)
app.use(codingUI, { appearanceStorageKey: 'puffseed.localseed:appearance-mode' })
app.use(router)
app.mount('#app')

document.title = APP_NAME
