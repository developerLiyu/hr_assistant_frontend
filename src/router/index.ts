import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { getToken } from '../utils/auth'

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/dashboard' },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { public: true },
  },
  {
    path: '/',
    name: 'Root',
    component: () => import('../layout/Layout.vue'),
    children: [
      { path: 'dashboard', name: 'Dashboard', component: () => import('../views/Dashboard.vue') },
      { path: 'position', name: 'Position', component: () => import('../views/PositionList.vue') },
      { path: 'position/create', name: 'PositionCreate', component: () => import('../views/PositionEdit.vue') },
      { path: 'position/edit/:id', name: 'PositionEdit', component: () => import('../views/PositionEdit.vue') },
      { path: 'resume', name: 'Resume', component: () => import('../views/ResumeList.vue') },
      { path: 'resume/upload', name: 'ResumeUpload', component: () => import('../views/ResumeUpload.vue') },
      { path: 'resume/detail/:id', name: 'ResumeDetail', component: () => import('../views/ResumeDetail.vue') },
      { path: 'screening', name: 'Screening', component: () => import('../views/Screening.vue') },
      { path: 'question', name: 'Question', component: () => import('../views/Question.vue') },
      { path: 'recording', name: 'Recording', component: () => import('../views/Recording.vue') },
      { path: 'summary/:recordingId', name: 'Summary', component: () => import('../views/InterviewSummary.vue') },
      { path: 'evaluation', name: 'Evaluation', component: () => import('../views/Evaluation.vue') },
      { path: 'comparison', name: 'Comparison', component: () => import('../views/Comparison.vue') },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  if (to.meta.public) return true
  if (getToken()) return true
  return { path: '/login', query: { redirect: to.fullPath } }
})

export default router

