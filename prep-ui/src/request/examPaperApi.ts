import {myReq} from "@/request/myReq";
import {Result} from "@/model/vo/Result";
import {ExamPaper} from "@/model/entity/ExamPaper";
import {ExamPaperVo} from "@/model/vo/ExamPaperVo";
import {PaperDetailVo} from "@/model/vo/PaperDetailVo";


export const reqPaperList = (): Promise<ExamPaperVo[]> =>
    myReq.get<ExamPaperVo[]>('/api/examPaper/list')

/**
 * 按主键查询试卷详情：试卷本体 + 整卷题目（每题带选项）
 */
export const reqPaperDetail = (id: number): Promise<PaperDetailVo> =>
    myReq.get<PaperDetailVo>(`/api/examPaper/${id}`)

export const reqAddPaper = (data: ExamPaper): Promise<Result> =>
    myReq.post<Result>(`/api/examPaper`, data)

export const reqUpdPaper = (data: ExamPaper): Promise<Result> =>
    myReq.put<Result>(`/api/examPaper`, data)

export const reqDelPaper = (id: number): Promise<Result> =>
    myReq.delete<Result>(`/api/examPaper/${id}`)
