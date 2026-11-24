<template>
  <div class="run-page">
    <header class="run-head">
      <div class="head-left">
        <!-- 当前总耗时 -->
        <span class="timer">{{ clockText }}</span>
        <span class="paper-name">{{ paperName }}</span>
      </div>
      <div class="head-right">
        <span class="progress">已答 {{ doneCount }} / {{ quests.length }}</span>
        <MyBtn text="退出" type="secondary" @click="quit"/>
        <MyBtn text="交卷" type="danger" @click="submitPaper"/>
      </div>
    </header>

    <!-- 题目序号节点：未做白底绿字，做过绿底白字 -->
    <div class="node-row">
      <div v-for="(q, i) in quests" :key="q.questId" class="node"
           :class="{'is-done': isDone(q), 'is-cur': i === curIdx}"
           @click="curIdx = i">{{ i + 1 }}
      </div>
    </div>

    <main class="quest-area">
      <div v-if="cur" class="quest-card">
        <div class="quest-head">
          <span class="q-no">第 {{ cur.questNo }} 题</span>
          <span class="q-type">{{ typeName(cur.questType) }}</span>
          <span class="q-score">{{ cur.score }} 分</span>
        </div>

        <pre class="q-content">{{ cur.questContent }}</pre>

        <!-- 选择题 -->
        <div v-if="cur.questType === 1" class="opt-list" :class="{'is-two-col': cur.optLayout === 2}">
          <div v-for="(opt, oi) in cur.opts" :key="opt.optId" class="opt"
               :class="{'is-active': picked[cur.questId] === opt.optId}"
               @click="picked[cur.questId] = opt.optId">
            <span class="opt-label">{{ label(oi) }}</span>
            <span class="opt-text">{{ opt.optCont }}</span>
          </div>
        </div>

        <!-- 填空题 / 大题 -->
        <div v-else class="blank-box">
          <input v-model="texts[cur.questId]" class="blank-input" type="text" placeholder="请输入答案">
        </div>
      </div>

      <p v-else class="empty">这套卷子还没有题目</p>
    </main>

    <footer class="run-foot">
      <MyBtn text="上一题" type="secondary" @click="prev"/>
      <MyBtn v-if="!isLast" :class="{'btn-disabled': !canNext}" text="下一题" type="primary"
             @click="next"/>
      <MyBtn v-else text="交卷" type="danger" @click="submitPaper"/>
    </footer>
  </div>
</template>

<script lang="ts" setup>
import MyBtn from "@/components/button/MyBtn.vue";
import {computed, onBeforeUnmount, onMounted, reactive, ref} from "vue";
import {useRoute, useRouter} from "vue-router";
import {PracticeQuestVo} from "@/model/vo/PracticeQuestVo";
import {SubmitPaperVo} from "@/model/vo/SubmitResultVo";
import {reqRecordPaperQuests, reqSubmitRecordPaper} from "@/request/recordPaperApi";

/**
 * ===================================[路由参数]============================================
 */
const route = useRoute();
const router = useRouter();
const paperId = parseInt(route.query.paperId as string);
const paperName = (route.query.paperName as string) || "刷题中";

/**
 * ===================================[做题状态]============================================
 */
const quests = ref<PracticeQuestVo[]>([]);
const curIdx = ref<number>(0);
// 开始时刻：交卷时上报给后端算耗时
const startTime = new Date();
// questId -> 选中的选项主键（选择题）、作答文本（填空 / 大题）
const picked = reactive<Record<number, number>>({});
const texts = reactive<Record<number, string>>({});

// 当前题
const cur = computed<PracticeQuestVo>(() => quests.value[curIdx.value]);
const isLast = computed(() => curIdx.value >= quests.value.length - 1);
// 已答题数（节点与进度都用它）
const doneCount = computed(() => quests.value.filter(q => isDone(q)).length);
// 只有当前题作答了才允许前进
const canNext = computed(() => isDone(cur.value));

const isDone = (q: PracticeQuestVo): boolean =>
    q.questType === 1 ? picked[q.questId] !== undefined : (texts[q.questId] || "").trim() !== "";

const typeName = (questType: number): string =>
    questType === 1 ? "选择题" : questType === 2 ? "填空题" : "大题";

// 选项字母：仅用于界面展示，判分走选项主键
const label = (idx: number): string => String.fromCharCode(65 + idx);

/**
 * ===================================[计时器]============================================
 */
const elapsed = ref<number>(0);
let timer = 0;

const pad = (n: number): string => (n < 10 ? "0" + n : "" + n);
const clockText = computed<string>(() => {
  const h = Math.floor(elapsed.value / 3600);
  const m = Math.floor((elapsed.value % 3600) / 60);
  const s = elapsed.value % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
});

/**
 * ===================================[翻页]============================================
 */
const prev = () => {
  if (curIdx.value > 0) curIdx.value--;
};

const next = () => {
  if (canNext.value && !isLast.value) curIdx.value++;
};

// 中途退出：不落任何记录，交卷时才写库
const quit = () => {
  window.clearInterval(timer);
  router.push("/practicePapers");
};

/**
 * ===================================[交卷]============================================
 */
// 后端要的是不带时区的本地时间串（LocalDateTime）
const fmtStartTime = (): string => {
  const p = (n: number) => (n < 10 ? "0" + n : "" + n);
  return `${startTime.getFullYear()}-${p(startTime.getMonth() + 1)}-${p(startTime.getDate())}`
      + `T${p(startTime.getHours())}:${p(startTime.getMinutes())}:${p(startTime.getSeconds())}`;
};

const submitPaper = () => {
  const payload: SubmitPaperVo = {
    paperId: paperId,
    startTime: fmtStartTime(),
    answers: quests.value.map(q => q.questType === 1
        ? {questId: q.questId, optId: picked[q.questId] ?? null, answer: ""}
        : {questId: q.questId, optId: null, answer: texts[q.questId] || ""})
  };
  reqSubmitRecordPaper(payload).then(resp => {
    window.clearInterval(timer);
    router.replace(`/practiceResult?recordId=${resp.recordId}`);
  });
};

/**
 * ===================================[初始化]============================================
 */
onMounted(() => {
  reqRecordPaperQuests(paperId).then(resp => quests.value = resp);
  timer = window.setInterval(() => elapsed.value++, 1000);
});

onBeforeUnmount(() => {
  window.clearInterval(timer);
});
</script>

<style lang="sass" scoped>
$theme: #5BBFA3
$theme-deep: #3f9c83
$danger: #e45959
$border: #e4ecea

.run-page
  display: flex
  flex-direction: column
  height: 100vh
  box-sizing: border-box
  background: #f5f9f8

// 顶部栏：左边耗时，右边进度与交卷
.run-head
  flex-shrink: 0
  display: flex
  align-items: center
  justify-content: space-between
  padding: 8px 20px
  height: 44px
  box-sizing: border-box
  background: #fff
  border-bottom: 1px solid rgba(91, 191, 163, 0.35)

  .head-left
    display: flex
    align-items: center
    gap: 14px

    .timer
      font-family: Consolas, monospace
      font-size: 20px
      font-weight: bold
      color: $theme-deep
      letter-spacing: 0.06em

    .paper-name
      font-size: 13px
      color: #7b8b88

  .head-right
    display: flex
    align-items: center
    gap: 12px

    .progress
      font-size: 12px
      color: #7b8b88

// 题目序号节点行
.node-row
  flex-shrink: 0
  display: flex
  flex-wrap: wrap
  gap: 10px
  padding: 14px 20px
  background: #fff
  border-bottom: 1px solid rgba(91, 191, 163, 0.18)

  .node
    width: 40px
    height: 40px
    display: flex
    align-items: center
    justify-content: center
    border-radius: 50%
    font-size: 14px
    font-weight: bold
    // 未做：白底绿字
    background: #fff
    color: $theme
    border: 2px solid $theme
    cursor: pointer
    user-select: none
    transition: background 0.25s, color 0.25s, box-shadow 0.25s

    &:hover
      box-shadow: 0 0 10px rgba(91, 191, 163, 0.5)

    // 做过：绿底白字
    &.is-done
      background: $theme
      color: #fff

    // 当前题多一圈外晕，避免与“已做”状态混淆
    &.is-cur
      box-shadow: 0 0 0 4px rgba(91, 191, 163, 0.25)

// 做题区
.quest-area
  flex: 1
  min-height: 0
  overflow-y: auto
  padding: 24px 20px

.quest-card
  max-width: 860px
  margin: 0 auto
  padding: 28px
  background: #fff
  border-radius: 16px
  box-shadow: 0 6px 26px rgba(91, 191, 163, 0.14)

  .quest-head
    display: flex
    align-items: center
    gap: 12px
    margin-bottom: 16px

    .q-no
      font-size: 15px
      font-weight: bold
      color: $theme-deep

    .q-type
      padding: 1px 8px
      font-size: 11px
      color: $theme-deep
      background: rgba(91, 191, 163, 0.12)
      border-radius: 10px

    .q-score
      font-size: 12px
      color: #a6b3b0

  .q-content
    margin: 0 0 22px
    font-family: inherit
    font-size: 16px
    line-height: 1.75
    color: #34403f
    white-space: pre-wrap
    word-break: break-word

// 选项：一列 / 两列
.opt-list
  display: flex
  flex-direction: column
  gap: 12px

  &.is-two-col
    display: grid
    grid-template-columns: 1fr 1fr

  .opt
    display: flex
    align-items: flex-start
    gap: 12px
    padding: 13px 16px
    border: 2px solid $border
    border-radius: 12px
    cursor: pointer
    transition: border-color 0.2s, background 0.2s

    &:hover
      border-color: rgba(91, 191, 163, 0.6)
      background: rgba(91, 191, 163, 0.05)

    .opt-label
      flex-shrink: 0
      width: 26px
      height: 26px
      display: flex
      align-items: center
      justify-content: center
      border-radius: 50%
      font-size: 13px
      font-weight: bold
      color: $theme-deep
      background: rgba(91, 191, 163, 0.14)
      transition: background 0.2s, color 0.2s

    .opt-text
      flex: 1
      font-size: 15px
      line-height: 1.6
      color: #34403f
      word-break: break-word

    // 选中态
    &.is-active
      border-color: $theme
      background: rgba(91, 191, 163, 0.12)

      .opt-label
        background: $theme
        color: #fff

// 填空题输入
.blank-input
  width: 100%
  padding: 14px 16px
  font-size: 15px
  color: #34403f
  border: 2px solid $border
  border-radius: 12px
  outline: none
  box-sizing: border-box
  transition: border-color 0.2s

  &:focus
    border-color: $theme

// 底部翻页
.run-foot
  flex-shrink: 0
  display: flex
  align-items: center
  justify-content: flex-end
  gap: 8px
  padding: 12px 24px
  background: #fff
  border-top: 1px solid rgba(91, 191, 163, 0.18)

// 未作答时“下一题”置灰
.btn-disabled
  opacity: 0.45
  pointer-events: none

.empty
  text-align: center
  padding: 60px
  color: #a6b3b0
</style>
