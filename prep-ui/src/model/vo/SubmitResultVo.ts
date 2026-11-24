import {PracticeOptVo} from "@/model/vo/PracticeQuestVo";

/**
 * 单题判分结果
 */
export interface QuestResultVo {
    questId: number;
    questNo: number;
    questType: number;
    questContent: string;
    questAnalysis: string;
    optList: PracticeOptVo[];
    correct: boolean;
    opId: number | null; // 选择题选中的选项主键
    myAnswer: string;
    correctAnswer: string;
    score: number;
    fullScore: number;
}

/**
 * 交卷结果 / 历史记录详情
 */
export interface SubmitResultVo {
    recordId: number;
    paperId: number;
    paperName: string;
    finishScore: number;
    totalScore: number;
    questCount: number;
    correctCount: number;
    duration: number; // 耗时(秒)
    finishTime: string;
    questResults: QuestResultVo[];
}

/**
 * 单题作答
 */
export interface AnswerItemVo {
    questId: number;
    optId: number | null; // 选择题选中的选项主键
    answer: string;       // 填空 / 大题的文本
}

/**
 * 交卷请求
 */
export interface SubmitPaperVo {
    paperId: number;
    startTime: string; // 开始做题的时刻，后端用来算耗时
    answers: AnswerItemVo[];
}
