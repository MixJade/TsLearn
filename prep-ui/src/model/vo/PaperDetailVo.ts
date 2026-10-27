import {ExamPaper} from "@/model/entity/ExamPaper";
import {QuestAndOptVo} from "@/model/vo/QuestAndOptVo";

/**
 * 试卷详情：试卷本体 + 整卷题目（每题带选项）
 * 对应后端 com.demo.model.vo.PaperDetailVo
 */
export interface PaperDetailVo {
    examPaper: ExamPaper;
    questList: QuestAndOptVo[];
}
