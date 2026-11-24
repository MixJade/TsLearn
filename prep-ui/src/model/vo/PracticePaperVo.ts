/**
 * 刷题选择界面：一套试卷 + 它的刷题概况
 */
export interface PracticePaperVo {
    paperId: number;
    paperName: string;
    categoryName: string;
    totalScore: number;
    duration: number;      // 考试时长(秒)
    questCount: number;    // 题目数量
    practiceCount: number; // 已做次数
}
