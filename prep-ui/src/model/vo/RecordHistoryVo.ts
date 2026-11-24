/**
 * 历史做题记录
 */
export interface RecordHistoryVo {
    recordId: number;
    paperId: number;
    paperName: string;
    finishScore: number;
    totalScore: number;
    questCount: number;
    correctCount: number;
    duration: number; // 耗时(秒)
    startTime: string;
    finishTime: string;
}
