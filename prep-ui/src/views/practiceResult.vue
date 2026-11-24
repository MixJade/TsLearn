<template>
  <div class="result-page">
    <header class="res-head">
      <h1 class="res-tit">{{ result.paperName }} · 成绩单</h1>
      <div class="head-right">
        <span class="res-time">{{ fmtTime(result.finishTime) }}</span>
        <MyBtn text="返回刷题" type="secondary" @click="toPapers"/>
        <MyBtn text="再做一遍" type="primary" @click="again"/>
      </div>
    </header>

    <!-- 成绩概览 -->
    <section class="score-card">
      <div class="score-main">
        <span class="score-num">{{ result.finishScore }}</span>
        <span class="score-total">/ {{ result.totalScore }} 分</span>
      </div>
      <div class="score-meta">
        <div class="meta-item">
          <span class="m-val">{{ result.correctCount }} / {{ result.questCount }}</span>
          <span class="m-lab">答对题数</span>
        </div>
        <div class="meta-item">
          <span class="m-val">{{ fmtDuration(result.duration) }}</span>
          <span class="m-lab">总耗时</span>
        </div>
        <div class="meta-item">
          <span class="m-val">{{ accuracy }}%</span>
          <span class="m-lab">正确率</span>
        </div>
      </div>
    </section>

    <!-- 题目序号节点：答对绿底白字，答错红底白字 -->
    <section class="node-row">
      <div v-for="(r, i) in result.questResults" :key="r.questId" class="node"
           :class="r.correct ? 'is-right' : 'is-wrong'">{{ i + 1 }}
      </div>
    </section>
    <p class="legend">
      <span class="dot dot-right"></span>答对
      <span class="dot dot-wrong"></span>答错
    </p>

    <!-- 错题回顾 -->
    <section class="wrong-list">
      <h2 class="list-tit">错题回顾（{{ wrongList.length }} 题）</h2>
      <div v-for="r in wrongList" :id="`q-${r.questNo}`" :key="r.questId" class="wrong-item">
        <div class="w-head">
          <span class="w-no">第 {{ r.questNo }} 题</span>
          <span class="w-type">{{ typeName(r.questType) }}</span>
          <span class="w-score">得 {{ r.score }} / {{ r.fullScore }} 分</span>
          <button class="detail-btn" type="button" @click="toggleDetail(r.questId)">
            {{ opened[r.questId] ? "收起详情" : "查看详情" }}
          </button>
        </div>
        <pre class="w-content">{{ r.questContent }}</pre>
        <div class="w-answer">
          <span class="my-ans">我的答案：<b>{{ r.myAnswer || "未作答" }}</b></span>
          <span class="right-ans">正确答案：<b>{{ r.correctAnswer || "未设置" }}</b></span>
        </div>

        <!--详情：全部选项（标出正确答案与我的选择）+ 题目解析-->
        <div v-if="opened[r.questId]" class="w-detail">
          <div v-if="r.questType === 1 && r.optList.length" class="d-opts">
            <p v-for="(opt, oi) in r.optList" :key="opt.optId" class="d-opt"
               :class="{'is-right': isRightOpt(r, oi), 'is-mine': isMineOpt(r, opt.optId)}">
              <span class="d-label">{{ label(oi) }}</span>
              <span class="d-text">{{ opt.optCont }}</span>
              <span v-if="isRightOpt(r, oi)" class="d-tag tag-right">正确答案</span>
              <span v-if="isMineOpt(r, opt.optId)" class="d-tag tag-mine">我的选择</span>
            </p>
          </div>
          <div class="d-analy">
            <span class="d-t">题目解析</span>
            <pre class="d-c">{{ r.questAnalysis || "暂无解析" }}</pre>
          </div>
        </div>
      </div>
      <p v-if="wrongList.length === 0" class="all-right">全部答对，这套卷子已经拿下了</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import MyBtn from "@/components/button/MyBtn.vue";
import {computed, onMounted, reactive, ref} from "vue";
import {useRoute, useRouter} from "vue-router";
import {QuestResultVo, SubmitResultVo} from "@/model/vo/SubmitResultVo";
import {reqRecordPaperDetail} from "@/request/recordPaperApi";

/**
 * ===================================[成绩数据]============================================
 */
const route = useRoute();
const router = useRouter();
const recordId = parseInt(route.query.recordId as string);
// 先给一份空壳，请求回来直接整体替换，模板不用再判空
const result = ref<SubmitResultVo>({
  correctCount: 0,
  duration: 0,
  finishScore: 0,
  finishTime: "",
  paperId: 0,
  paperName: "",
  questCount: 0,
  questResults: [],
  recordId: 0,
  totalScore: 0
});

const wrongList = computed<QuestResultVo[]>(() => result.value.questResults.filter(r => !r.correct));

// 还没加载完时 0/0 会得 NaN，回落 0
const accuracy = computed<number>(() =>
    Math.round(result.value.correctCount / result.value.questCount * 100) || 0);

onMounted(() => {
  reqRecordPaperDetail(recordId).then(resp => result.value = resp);
});

/**
 * ===================================[交互]============================================
 */
const toPapers = () => router.push("/practicePapers");

// 同一套卷子直接再刷一次
const again = () => {
  router.push(`/practiceRun?paperId=${result.value.paperId}&paperName=${encodeURIComponent(result.value.paperName)}`);
};

/**
 * ===================================[错题详情]============================================
 */
// questId -> 是否展开详情（选项 + 解析）
const opened = reactive<Record<number, boolean>>({});
const toggleDetail = (questId: number) => {
  opened[questId] = !opened[questId];
};

// 选项字母：与后端判分用同一套下标规则
const label = (idx: number): string => String.fromCharCode(65 + idx);

// 后端把正确选项拼成字母串（多选为 "AC"），我的选择直接看选项主键
const isRightOpt = (r: QuestResultVo, idx: number): boolean =>
    r.correctAnswer.toUpperCase().includes(label(idx));

const isMineOpt = (r: QuestResultVo, optId: number): boolean => r.opId === optId;

/**
 * ===================================[格式化]============================================
 */
const typeName = (questType: number): string =>
    questType === 1 ? "选择题" : questType === 2 ? "填空题" : "大题";

const fmtDuration = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}分${s}秒` : `${s}秒`;
};

const fmtTime = (time: string): string => {
  const [date, clock] = time.split("T");
  return `${date} ${(clock || "").slice(0, 8)}`;
};
</script>

<style lang="sass" scoped>
$theme: #5BBFA3
$theme-deep: #3f9c83
$danger: #e45959
$border: #e4ecea

.result-page
  min-height: 100vh
  box-sizing: border-box
  padding-bottom: 48px
  background: #f5f9f8

.res-head
  display: flex
  align-items: center
  justify-content: space-between
  padding: 12px 24px
  background: #fff
  border-bottom: 1px solid rgba(91, 191, 163, 0.35)

  .res-tit
    margin: 0
    font-size: 17px
    color: $theme-deep
    letter-spacing: 0.03em

  .head-right
    display: flex
    align-items: center
    gap: 12px

    .res-time
      font-size: 12px
      color: #a6b3b0

// 得分卡片
.score-card
  display: flex
  align-items: center
  justify-content: space-between
  max-width: 860px
  margin: 24px auto 0
  padding: 26px 32px
  background: #fff
  border-radius: 16px
  box-shadow: 0 6px 26px rgba(91, 191, 163, 0.14)

  .score-main
    display: flex
    align-items: baseline
    gap: 8px

    .score-num
      font-size: 56px
      font-weight: bold
      line-height: 1
      color: $theme-deep

    .score-total
      font-size: 15px
      color: #a6b3b0

  .score-meta
    display: flex
    gap: 34px

    .meta-item
      display: flex
      flex-direction: column
      align-items: center
      gap: 4px

      .m-val
        font-size: 18px
        font-weight: bold
        color: #34403f

      .m-lab
        font-size: 12px
        color: #a6b3b0

// 节点行
.node-row
  display: flex
  flex-wrap: wrap
  gap: 10px
  max-width: 860px
  margin: 22px auto 0
  padding: 16px 20px
  box-sizing: border-box
  background: #fff
  border-radius: 16px

  .node
    width: 40px
    height: 40px
    display: flex
    align-items: center
    justify-content: center
    border-radius: 50%
    font-size: 14px
    font-weight: bold
    color: #fff
    cursor: pointer
    user-select: none
    transition: transform 0.2s, box-shadow 0.2s

    &:hover
      transform: translateY(-2px)
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18)

    &.is-right
      background: $theme

    &.is-wrong
      background: $danger

.legend
  display: flex
  align-items: center
  gap: 8px
  max-width: 860px
  margin: 10px auto 0
  padding-left: 20px
  font-size: 12px
  color: #7b8b88

  .dot
    width: 12px
    height: 12px
    border-radius: 50%

    &.dot-right
      background: $theme

    &.dot-wrong
      background: $danger
      margin-left: 10px

// 错题列表
.wrong-list
  max-width: 860px
  margin: 26px auto 0

  .list-tit
    margin: 0 0 14px
    padding-left: 4px
    font-size: 15px
    color: #34403f

  .wrong-item
    padding: 20px 24px
    margin-bottom: 14px
    background: #fff
    border-radius: 14px
    border-left: 4px solid $danger
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05)

    .w-head
      display: flex
      align-items: center
      gap: 10px
      margin-bottom: 12px

      .w-no
        font-size: 14px
        font-weight: bold
        color: $danger

      .w-type
        padding: 1px 8px
        font-size: 11px
        color: #7b8b88
        background: #f2f5f4
        border-radius: 10px

      .w-score
        font-size: 12px
        color: #a6b3b0

    .w-content
      margin: 0 0 14px
      font-family: inherit
      font-size: 15px
      line-height: 1.7
      color: #34403f
      white-space: pre-wrap
      word-break: break-word

    .w-answer
      display: flex
      flex-wrap: wrap
      gap: 26px
      font-size: 13px
      color: #7b8b88

      .my-ans b
        color: $danger

      .right-ans b
        color: $theme-deep

    // 查看详情按钮：贴在标题行右侧
    .detail-btn
      margin-left: auto
      padding: 2px 10px
      font-size: 12px
      color: $theme-deep
      background: rgba(91, 191, 163, 0.12)
      border: 1px solid rgba(91, 191, 163, 0.4)
      border-radius: 10px
      cursor: pointer
      transition: background 0.2s, color 0.2s

      &:hover
        background: $theme
        color: #fff

    // 详情区：其它选项 + 解析
    .w-detail
      margin-top: 14px
      padding-top: 14px
      border-top: 1px dashed $border

    .d-opts
      display: flex
      flex-direction: column
      gap: 8px
      margin-bottom: 14px

    .d-opt
      display: flex
      align-items: center
      gap: 10px
      margin: 0
      padding: 8px 12px
      font-size: 14px
      line-height: 1.6
      color: #34403f
      background: #fafcfb
      border: 1px solid $border
      border-radius: 10px

      .d-label
        flex-shrink: 0
        width: 22px
        height: 22px
        display: flex
        align-items: center
        justify-content: center
        border-radius: 50%
        font-size: 12px
        font-weight: bold
        color: #7b8b88
        background: #eef2f1

      .d-text
        flex: 1
        word-break: break-word

      .d-tag
        flex-shrink: 0
        padding: 0 6px
        font-size: 11px
        border-radius: 8px

      .tag-right
        color: $theme-deep
        background: rgba(91, 191, 163, 0.16)

      .tag-mine
        color: $danger
        background: rgba(228, 89, 89, 0.14)

      // 正确答案：整行绿色描边
      &.is-right
        border-color: rgba(91, 191, 163, 0.7)
        background: rgba(91, 191, 163, 0.07)

        .d-label
          color: #fff
          background: $theme

      // 我选错的那一项：红色描边
      &.is-mine
        border-color: rgba(228, 89, 89, 0.7)
        background: rgba(228, 89, 89, 0.05)

        .d-label
          color: #fff
          background: $danger

    .d-analy
      .d-t
        display: inline-block
        margin-bottom: 6px
        font-size: 13px
        font-weight: bold
        color: $theme-deep

      .d-c
        margin: 0
        padding: 12px 14px
        font-family: inherit
        font-size: 14px
        line-height: 1.7
        color: #4d6b64
        background: #f6faf9
        border-radius: 10px
        white-space: pre-wrap
        word-break: break-word

  .all-right
    padding: 40px
    text-align: center
    color: $theme-deep
    background: #fff
    border-radius: 14px
</style>
