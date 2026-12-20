import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import { APP_NAME } from '@/config/app'

const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:'

const router = createRouter({
  history: isFileProtocol ? createWebHashHistory() : createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'qa',
      component: () => import('@/views/QaView.vue'),
      meta: { title: APP_NAME },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.afterEach((to) => {
  const title = typeof to.meta.title === 'string' ? to.meta.title : APP_NAME
  document.title = title
})

export default router
