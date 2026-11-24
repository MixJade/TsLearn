import {createRouter, createWebHashHistory, RouteRecordRaw} from "vue-router"

const routes: RouteRecordRaw[] = [
    {
        path: '/',
        component: () => import('@/views/main.vue')
    }, {
        path: '/sourceCate',
        component: () => import('@/views/sourceCate.vue')
    }, {
        path: '/sourceImg',
        component: () => import('@/views/sourceImg.vue')
    }, {
        path: '/examPaper',
        component: () => import('@/views/examPaper.vue')
    }, {
        path: '/examQuest',
        component: () => import('@/views/examQuest.vue')
    }, {
        path: '/dealQuest',
        component: () => import('@/views/dealQuest.vue')
    }, {
        path: '/practicePapers',
        component: () => import('@/views/practicePapers.vue')
    }, {
        path: '/practiceRun',
        component: () => import('@/views/practiceRun.vue')
    }, {
        path: '/practiceResult',
        component: () => import('@/views/practiceResult.vue')
    },
]
export const router = createRouter({
    history: createWebHashHistory(),
    routes: routes
})

export default router
