import { createRouter, createWebHistory } from 'vue-router';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/home' },
    { path: '/home', component: () => import('../features/settings/HomePage.vue') },
    { path: '/chat', component: () => import('../features/chat/ChatPage.vue') },
    { path: '/models', component: () => import('../features/model/ModelPage.vue') },
    { path: '/rag', component: () => import('../features/rag/RagPage.vue') },
    { path: '/agent', component: () => import('../features/agent/AgentPage.vue') },
    { path: '/media', component: () => import('../features/media/MediaPage.vue') },
    { path: '/prompts', component: () => import('../features/prompt/PromptPage.vue') },
    { path: '/plugins', component: () => import('../features/plugin/PluginPage.vue') },
    { path: '/settings', component: () => import('../features/settings/SettingsPage.vue') },
    { path: '/developer', component: () => import('../features/developer/DeveloperPage.vue') },
  ],
});
