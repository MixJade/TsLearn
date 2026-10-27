export interface ExamQuest {
    questId: number;
    paperId: number;
    questType: number;
    optLayout: number; // 选项排序方式,1常规列表(多行一列),2两行两列
    questContent: string;
    questAnalysis: string;
    questNo: number;
    haveImg: boolean;
    imgName: string;
    score: number;
}
