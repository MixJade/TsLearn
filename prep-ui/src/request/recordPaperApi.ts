import {myReq} from "@/request/myReq";
import {PracticePaperVo} from "@/model/vo/PracticePaperVo";
import {PracticeQuestVo} from "@/model/vo/PracticeQuestVo";
import {RecordHistoryVo} from "@/model/vo/RecordHistoryVo";
import {SubmitPaperVo, SubmitResultVo} from "@/model/vo/SubmitResultVo";

/**
 * 刷题选择界面：试卷列表 + 各卷的题数与已做次数
 */
export const reqRecordPaperList = (): Promise<PracticePaperVo[]> =>
    myReq.get<PracticePaperVo[]>('/api/recordPaper/papers')

/**
 * 取整卷题目（不含答案）
 */
export const reqRecordPaperQuests = (paperId: number): Promise<PracticeQuestVo[]> =>
    myReq.get<PracticeQuestVo[]>(`/api/recordPaper/${paperId}/quests`)

/**
 * 交卷：判分并落库本次记录
 */
export const reqSubmitRecordPaper = (data: SubmitPaperVo): Promise<SubmitResultVo> =>
    myReq.post<SubmitResultVo>('/api/recordPaper/submit', data)

/**
 * 历史做题记录，不传 paperId 时查全部
 */
export const reqRecordPaperHistory = (paperId?: number): Promise<RecordHistoryVo[]> =>
    myReq.get<RecordHistoryVo[]>(`/api/recordPaper/history${paperId ? `?paperId=${paperId}` : ''}`)

/**
 * 回看某一次做题的详情
 */
export const reqRecordPaperDetail = (recordId: number): Promise<SubmitResultVo> =>
    myReq.get<SubmitResultVo>(`/api/recordPaper/record/${recordId}`)
