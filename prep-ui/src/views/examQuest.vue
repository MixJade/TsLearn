<template>
  <div class="paper-page">
    <div class="paper-toolbar">
      <span class="paper-tip">点击题目可编辑内容与选项，悬停题目右上角可进入题目 / 改属性 / 删除</span>
    </div>

    <article class="paper">
      <header class="paper-head">
        <h1>{{ paperData.paperName || "试卷" }}</h1>
        <p class="paper-meta">
          <span>总分 {{ paperData.totalScore }} 分</span>
          <span>时长 {{ formatDuration(paperData.duration) }}</span>
          <span>共 {{ questList.length }} 题</span>
        </p>
      </header>

      <p v-if="questList.length === 0" class="paper-empty">
        这份试卷还没有题目，点击右下角「新增题目」开始录入。
      </p>

      <section v-for="item in questList" :key="item.examQuest.questId" class="quest">
        <p class="quest-line">
          <span class="quest-title" title="编辑题目与选项"
                @click="enterChild(`/dealQuest?questId=${item.examQuest.questId}`)">
            <span class="quest-no">{{ item.examQuest.questNo }}.</span><span
              class="quest-text">{{ (item.examQuest.questContent || "（题目内容未录入）").trim() }}</span>
          </span>
          <span class="quest-score">（{{ item.examQuest.score }}分）</span>
        </p>

        <!--选项：默认多行一列；选项排序方式为2时强制两列网格（选项多了自动继续往下排两列）-->
        <div v-if="item.examQuestOpts && item.examQuestOpts.length" class="opt-list"
             :class="{ 'is-two-col': item.examQuest.optLayout === 2 }">
          <p v-for="(opt, oi) in item.examQuestOpts" :key="opt.optId" class="opt"><span
              class="opt-label">{{ genOptLabel(oi) }}.</span><span class="opt-text">{{ opt.optCont }}</span></p>
        </div>

        <div class="quest-actions">
          <!--进入题目：绿底白图标，直接跳题目详情页-->
          <button class="icon-btn" type="button" title="编辑题目与选项"
                  @click="enterChild(`/dealQuest?questId=${item.examQuest.questId}`)">
            <img src="/quest.svg" alt="进入">
          </button>
          <button class="icon-btn" type="button" title="编辑题目属性"
                  @click="openUpdForm(item.examQuest)">
            <img src="/editBtn.svg" alt="编辑">
          </button>
          <button class="icon-btn" type="button" title="删除题目"
                  @click="deleteById(item.examQuest.questId)">
            <img src="/delBtn.svg" alt="删除">
          </button>
        </div>
      </section>
    </article>

    <!--底部操作：固定在右下角，避免打断纸面阅读-->
    <div class="bottom-actions">
      <MyBtn text="＋ 新增题目" type="success" @click="openAddForm"/>
      <MyBtn text="返回上级" type="secondary" @click="toBack"/>
    </div>
  </div>

  <!--添加修改的对话框-->
  <MyDialog ref="myShow">
    <form class="myForm">
      <fieldset>
        <legend>{{ isAddForm ? "新增" : "修改" }}题目</legend>
        <div class="form-row">
          <label for="questNo">序号</label>
          <input id="questNo" v-model="questData.questNo" type="number">
        </div>
        <div class="form-row">
          <label for="questType">类型</label>
          <select id="questType" v-model="questData.questType">
            <option :value="1">选择</option>
            <option :value="2">填空</option>
            <option :value="3">大题</option>
          </select>
        </div>
        <div class="form-row">
          <label for="score">分值</label>
          <input id="score" v-model="questData.score" type="number">
        </div>
        <div class="form-row">
          <label for="optLayout">选项排列</label>
          <select id="optLayout" v-model="questData.optLayout">
            <option :value="1">一列</option>
            <option :value="2">两列</option>
          </select>
        </div>
      </fieldset>
      <div class="form-footer">
        <MyBtn text="关闭" type="secondary" @click="closeDialog"/>
        <MyBtn text="确认提交" type="primary" @click="submitForm"/>
      </div>
    </form>
  </MyDialog>
  <!-- 吐司组件-->
  <ToastBox ref="childRef"/>
  <SureDelModal ref="sureDelModal"/>
</template>

<script lang="ts" setup>
import ToastBox from "@/components/message/ToastBox.vue";
import {onMounted, reactive, ref} from "vue";
import MyDialog from "@/components/message/MyDialog.vue";
import MyBtn from "@/components/button/MyBtn.vue";
import {Result} from "@/model/vo/Result";
import SureDelModal from "@/components/message/SureDelModal.vue";
import {ExamQuest} from "@/model/entity/ExamQuest";
import {reqAddQuest, reqDelQuest, reqUpdQuest} from "@/request/examQuestApi";
import {QuestAndOptVo} from "@/model/vo/QuestAndOptVo";
import {ExamPaper} from "@/model/entity/ExamPaper";
import {reqPaperDetail} from "@/request/examPaperApi";
import {useRoute, useRouter} from "vue-router";

onMounted(() => {
  setRouteData()
  loadPaper()
})

/**
 * ===================================[吐司消息]=======================================
 */
// 引用子组件
const childRef = ref<InstanceType<typeof ToastBox> | null>(null);
// 调用子组件暴露的方法
const tesTus = (type: "suc" | "err", msg: string) => {
  if (childRef.value) {
    childRef.value.showToast(type, msg);
  }
};

// 删改增操作通用解析
const commonResp = (resp: Result): void => {
  if (resp.code === 1) {
    tesTus("suc", resp.msg);
    loadPaper();
  } else if (resp.code === 0) {
    tesTus("err", resp.msg);
  } else {
    tesTus("err", "服务器无响应");
  }
}

/**
 * ===================================[纸面数据]============================================
 */
// 试卷头部信息
const paperData = ref<ExamPaper>({
  categoryId: 0, createDate: "", duration: 0, paperId: 0, paperName: "", totalScore: 0
})

// 整份试卷：试卷本体 + 题目 + 各自的选项
const questList = ref<QuestAndOptVo[]>([])
const loadPaper = () => {
  reqPaperDetail(paperId).then(resp => {
    if (!resp) return
    if (resp.examPaper) paperData.value = resp.examPaper
    const list = resp.questList ?? []
    // 存量题目如果没写排序方式，按常规列表（1）兜底
    list.forEach(item => {
      if (item.examQuest.optLayout !== 2) item.examQuest.optLayout = 1
    })
    questList.value = list
  })
}

// 按下标生成选项名：A、B、C…（> 26 时回落字母 + 数字），与题目编辑页保持同一规则
const genOptLabel = (idx: number): string =>
    idx < 26
        ? String.fromCharCode(65 + idx)
        : `${String.fromCharCode(65 + (idx % 26))}${Math.floor(idx / 26)}`

// 时长为 0 时不显示 0 秒这种无意义文案
const formatDuration = (seconds: number): string => {
  if (!seconds || seconds <= 0) return "未设置"
  const min = Math.floor(seconds / 60)
  const sec = seconds % 60
  if (min === 0) return `${sec} 秒`
  return sec === 0 ? `${min} 分钟` : `${min} 分 ${sec} 秒`
}

// 确认删除框
const sureDelModal = ref<InstanceType<typeof SureDelModal> | null>(null);
const deleteById = (id: number): void => {
  sureDelModal.value?.confirmDel("确定删除？删除后数据无法找回").then((resp: boolean) => {
    if (resp) reqDelQuest(id).then(resp => commonResp(resp))
  })
}

/**
 * ===================================[表单数据]============================================
 */
// 添加的实体类
const questData: ExamQuest = reactive({
  haveImg: false,
  imgName: "",
  paperId: 0,
  optLayout: 1,
  questAnalysis: "",
  questContent: "",
  questId: 0,
  questNo: 0,
  questType: 1,
  score: 0
})
// 表单弹出框
const myShow = ref<InstanceType<typeof MyDialog> | null>(null)
const isAddForm = ref<boolean>(false)
const openAddForm = () => {
  isAddForm.value = true;
  questData.questId = 0
  questData.questType = 1
  // 新增时序号默认接在最后一题之后，省得每次手填
  questData.questNo = questList.value.length + 1
  questData.score = 0
  questData.optLayout = 1
  myShow.value?.showMe();
}
const openUpdForm = (data: ExamQuest) => {
  isAddForm.value = false;
  questData.questId = data.questId
  questData.questType = data.questType
  questData.questNo = data.questNo
  questData.score = data.score
  questData.optLayout = data.optLayout === 2 ? 2 : 1
  myShow.value?.showMe();
}
const closeDialog = () => myShow.value?.closeMe();

// 提交表单
const submitForm = (): void => {
  // 校验
  if (questData.questType === 0) {
    tesTus("err", "请填写题目类型");
    return;
  } else if (questData.questNo === 0) {
    tesTus("err", "请填写题目顺序");
    return;
  }
  // 开始提交
  closeDialog()
  if (isAddForm.value)
    reqAddQuest(questData).then(resp => commonResp(resp))
  else
    reqUpdQuest(questData).then(resp => commonResp(resp))
}

/**
 * ===================================[路由跳转]============================================
 */
let paperId = 0;
// 如此获取路由传参
const route = useRoute();
const setRouteData = (): void => {
  if (Object.keys(route.query).length > 0) {
    paperId = parseInt(route.query.paperId as string)
  }
  questData.paperId = paperId
}
const router = useRouter();
// 返回上级页面
const toBack = () => {
  router.push("/examPaper")
}
const enterChild = (path: string) => {
  router.push(path)
}
</script>

<style lang="sass" scoped>
// 正文可读行宽，太宽会不像卷子
$paper-width: 860px
$paper-pad-x: 64px
$ink: #1a1a1a
$ink-soft: #5f6368

// 整页纸面：白底铺满视口
.paper-page
  min-height: 100vh
  padding: 0 16px
  box-sizing: border-box
  background-color: #ffffff

// 操作条
.paper-toolbar
  width: 100%
  max-width: $paper-width
  margin: 0 auto 12px
  padding: 24px $paper-pad-x 0
  box-sizing: border-box
  display: flex
  justify-content: space-between
  align-items: center

  .paper-tip
    font-size: 12px
    color: #9aa0a6

// 正文区：本身没有背景/投影
.paper
  width: 100%
  max-width: $paper-width
  margin: 0 auto 96px
  padding: 24px $paper-pad-x 72px
  box-sizing: border-box
  color: $ink
  font-size: 16px

.paper-head
  text-align: center
  margin-bottom: 44px

  h1
    margin: 0
    font-size: 26px
    font-weight: 700
    letter-spacing: 0.16em
    // 让标题的末位字距不把整体推偏
    text-indent: 0.16em

  .paper-meta
    margin: 14px 0 0
    display: flex
    justify-content: center
    flex-wrap: wrap
    gap: 8px 26px
    font-size: 13.5px
    color: $ink-soft
    letter-spacing: 0.04em

.paper-empty
  margin: 72px 0
  text-align: center
  color: #9aa0a6
  font-size: 14px

// 单道题：与下一题之间只留空隙
.quest
  position: relative
  margin-bottom: 30px

  &:last-child
    margin-bottom: 0

.quest-line
  margin: 0
  line-height: 1.95
  font-size: 16px

  // 分值跟在题目后面，不参与点击/变色
  .quest-score
    margin-left: 2px
    font-size: 14px
    color: $ink-soft

// 题号+题干：整块加粗、可点击，悬停变蓝提示可进入编辑页
.quest-title
  font-weight: 700
  cursor: pointer
  transition: color 0.15s ease

  &:hover
    color: #2f7fe0

  // 题号与题干之间不留固定列宽，紧跟正文
  .quest-no
    font-weight: 700

  // 题干里的换行按原文保留（OCR 结果常带换行），英文单词不硬断
  .quest-text
    white-space: pre-wrap
    word-break: break-word

// 选项区：与题干同一左边缘，选项之间只有行间距
.opt-list
  margin: 8px 0 0
  padding: 0
  display: grid
  grid-template-columns: minmax(0, 1fr)
  gap: 4px 32px

  // 选项排序方式 = 2：强制两列
  &.is-two-col
    grid-template-columns: repeat(2, minmax(0, 1fr))

.opt
  margin: 0
  line-height: 1.85
  font-size: 15.5px

  .opt-text
    white-space: pre-wrap
    word-break: break-word

// ========================[悬停浮出操作按钮]============================
// 默认完全隐藏，鼠标移入该题才浮现，纸面保持干净
.quest-actions
  position: absolute
  top: 2px
  right: 0
  display: flex
  gap: 4px
  padding: 2px 4px
  border-radius: 6px
  background-color: rgba(255, 255, 255, 0.92)
  opacity: 0
  visibility: hidden
  transition: opacity 0.2s ease, visibility 0.2s ease

.quest:hover
  background-color: #e9e9eb

  .quest-actions
    opacity: 1
    visibility: visible

.icon-btn
  width: 24px
  height: 24px
  padding: 0
  display: flex
  align-items: center
  justify-content: center
  border: none
  border-radius: 4px
  background-color: #ecf5ff
  cursor: pointer
  transition: background-color 0.2s, box-shadow 0.2s

  &:hover
    background-color: #d9ecff
    box-shadow: 0 1px 4px rgba(64, 158, 255, 0.35)

  &:active
    background-color: #c6e2ff

  img
    width: 16px
    height: 16px
    display: block
    -webkit-user-drag: none
    user-select: none

// ========================[底部操作]============================
// 返回 / 新增题目固定在右下角
.bottom-actions
  position: fixed
  right: 40px
  bottom: 32px
  display: flex
  align-items: center
  gap: 8px
  padding: 6px 10px
  border-radius: 24px
  background-color: rgba(255, 255, 255, 0.94)
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12)
</style>
