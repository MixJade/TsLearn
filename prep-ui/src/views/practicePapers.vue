<template>
  <header class="page-head">
    <div class="head-left">
      <MyBtn text="返回首页" type="secondary" @click="toHome"/>
      <h1 class="head-tit">开始刷题</h1>
    </div>
    <div class="head-right">
      <MyBtn text="全部记录" type="warning" @click="openHistory()"/>
      <MyBtn text="随机一套" type="primary" @click="randomPaper"/>
    </div>
  </header>

  <main class="paper-grid">
    <div v-for="p in papers" :key="p.paperId" class="paper-card">
      <div class="card-top">
        <h3 class="card-title">{{ p.paperName }}</h3>
        <span class="card-cate">{{ p.categoryName || "未分类" }}</span>
      </div>

      <div class="card-meta">
        <span>{{ p.questCount }} 题</span>
        <span>满分 {{ p.totalScore }}</span>
        <span>限时 {{ fmtDuration(p.duration) }}</span>
      </div>

      <!-- 做过几次 -->
      <div class="card-history">
        <span v-if="p.practiceCount > 0" class="h-item">已做 {{ p.practiceCount }} 次</span>
        <span v-else class="h-empty">还没有做过这套卷子</span>
      </div>

      <div class="card-foot">
        <MyBtn text="开始刷题" type="success" @click="startPractice(p)"/>
        <MyBtn text="做题记录" type="secondary" @click="openHistory(p.paperId)"/>
      </div>
    </div>

    <p v-if="papers.length === 0" class="empty">还没有试卷，先去「试卷编辑」录入吧</p>
  </main>

  <!--历史记录弹窗-->
  <MyDialog ref="historyDialog">
    <div class="history-box">
      <h3 class="history-tit">{{ historyTit }}</h3>
      <div class="history-list">
        <div v-for="h in historyList" :key="h.recordId" class="history-item" @click="toResult(h.recordId)">
          <span class="h-time">{{ fmtTime(h.finishTime) }}</span>
          <span class="h-score">{{ h.finishScore }} / {{ h.totalScore }} 分</span>
          <span class="h-count">{{ h.correctCount }}/{{ h.questCount }} 题</span>
          <span class="h-dur">{{ fmtDuration(h.duration) }}</span>
          <span class="h-link">看错题</span>
        </div>
        <p v-if="historyList.length === 0" class="empty">还没有做题记录</p>
      </div>
    </div>
  </MyDialog>
</template>

<script lang="ts" setup>
import MyBtn from "@/components/button/MyBtn.vue";
import MyDialog from "@/components/message/MyDialog.vue";
import {onMounted, ref} from "vue";
import {useRouter} from "vue-router";
import {PracticePaperVo} from "@/model/vo/PracticePaperVo";
import {RecordHistoryVo} from "@/model/vo/RecordHistoryVo";
import {reqRecordPaperHistory, reqRecordPaperList} from "@/request/recordPaperApi";

/**
 * ===================================[试卷列表]============================================
 */
const papers = ref<PracticePaperVo[]>([]);
const loadPapers = () => reqRecordPaperList().then(resp => papers.value = resp);

onMounted(loadPapers)

/**
 * ===================================[进入刷题]============================================
 */
const router = useRouter();
const toHome = () => router.push("/");

// 指定试卷开刷
const startPractice = (p: PracticePaperVo) => {
  router.push(`/practiceRun?paperId=${p.paperId}&paperName=${encodeURIComponent(p.paperName)}`);
};

// 随机一套：没试卷时直接返回，避免跳一个空卷子
const randomPaper = () => {
  if (papers.value.length === 0) return;
  const idx = Math.floor(Math.random() * papers.value.length);
  startPractice(papers.value[idx]);
};

/**
 * ===================================[历史记录]============================================
 */
const historyDialog = ref<InstanceType<typeof MyDialog> | null>(null);
const historyList = ref<RecordHistoryVo[]>([]);
const historyTit = ref<string>("");

// paperId 不传时查全部
const openHistory = (paperId?: number) => {
  const paper = papers.value.find(item => item.paperId === paperId);
  historyTit.value = paper ? `${paper.paperName} · 做题记录` : "全部做题记录";
  reqRecordPaperHistory(paperId).then(resp => {
    historyList.value = resp;
    historyDialog.value?.showMe();
  });
};

const toResult = (recordId: number) => {
  historyDialog.value?.closeMe();
  router.push(`/practiceResult?recordId=${recordId}`);
};

/**
 * ===================================[时间格式化]============================================
 */
// 秒 -> 「x分y秒」
const fmtDuration = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}分${s}秒` : `${s}秒`;
};

// 后端 LocalDateTime 直接序列化成 2026-11-24T10:35:18，这里换成看得懂的写法
const fmtTime = (time: string): string => {
  const [date, clock] = time.split("T");
  return `${date} ${clock.slice(0, 8)}`;
};
</script>

<style lang="sass" scoped>
$theme: #5BBFA3
$theme-deep: #3f9c83
$danger: #e45959

// 顶部标题栏
.page-head
  display: flex
  align-items: center
  justify-content: space-between
  padding: 10px 20px
  border-bottom: 1px solid rgba(91, 191, 163, 0.35)
  background: #fff

  .head-left
    display: flex
    align-items: center
    gap: 12px

    .head-tit
      margin: 0
      font-size: 18px
      color: $theme-deep
      letter-spacing: 0.04em

  .head-right
    display: flex
    align-items: center

// 试卷卡片网格
.paper-grid
  display: grid
  grid-template-columns: repeat(auto-fill, 19rem)
  justify-content: start
  align-content: start
  gap: 20px
  padding: 24px

.paper-card
  display: flex
  flex-direction: column
  padding: 18px 18px 14px
  background: #fff
  border-radius: 14px
  border: 1px solid rgba(91, 191, 163, 0.3)
  box-shadow: 0 4px 18px rgba(91, 191, 163, 0.14)
  transition: transform 0.3s, box-shadow 0.3s

  &:hover
    transform: translateY(-4px)
    box-shadow: 0 12px 32px rgba(91, 191, 163, 0.28)

  .card-top
    display: flex
    align-items: baseline
    justify-content: space-between
    gap: 8px

    .card-title
      margin: 0
      font-size: 16px
      color: #34403f
      overflow: hidden
      text-overflow: ellipsis
      white-space: nowrap

    .card-cate
      flex-shrink: 0
      padding: 1px 8px
      font-size: 11px
      color: $theme-deep
      background: rgba(91, 191, 163, 0.12)
      border-radius: 10px

  .card-meta
    display: flex
    flex-wrap: wrap
    gap: 10px
    margin-top: 10px
    font-size: 12px
    color: #7b8b88

  // 历史概况区：固定高度，没做过时不留空洞
  .card-history
    display: flex
    flex-wrap: wrap
    gap: 8px
    margin-top: 12px
    padding: 8px 10px
    min-height: 34px
    box-sizing: border-box
    background: rgba(91, 191, 163, 0.07)
    border-radius: 8px
    font-size: 12px

    .h-item
      color: #4d6b64

    .h-empty
      color: #a6b3b0

  .card-foot
    display: flex
    align-items: center
    margin-top: 14px

.empty
  padding: 40px
  color: #a6b3b0

// 历史记录弹窗
.history-box
  width: 520px
  max-width: 80vw

  .history-tit
    margin: 0 0 14px
    font-size: 16px
    color: $theme-deep

  .history-list
    max-height: 50vh
    overflow-y: auto

  .history-item
    display: flex
    align-items: center
    gap: 12px
    padding: 10px 12px
    margin-bottom: 8px
    border-radius: 8px
    background: #f6faf9
    font-size: 13px
    color: #4d6b64
    cursor: pointer
    transition: background 0.2s

    &:hover
      background: rgba(91, 191, 163, 0.16)

    .h-time
      flex: 1
      color: #7b8b88

    .h-score
      font-weight: bold
      color: $theme-deep

    .h-count
      color: #7b8b88

    .h-dur
      color: #7b8b88

    .h-link
      color: $danger
      font-size: 12px
</style>
