export interface IHelpArticleEntity {
    id: string;
    code: string;
    title: string;
    content: string;
    keywords: string[];
    createdAt: Date | string;
}
