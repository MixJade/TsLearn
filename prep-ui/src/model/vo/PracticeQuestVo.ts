/**
 * 刷题用的选项：只有内容，答案不随题目下发
 */
export interface PracticeOptVo {
    optId: number;
    optCont: string;
    imgName: string;
}

/**
 * 刷题用的题目
 */
export interface PracticeQuestVo {
    questId: number;
    questNo: number;
    questType: number; // 1选择,2填空,3大题
    optLayout: number; // 1一列,2两列
    questContent: string;
    score: number;
    opts: PracticeOptVo[];
}
