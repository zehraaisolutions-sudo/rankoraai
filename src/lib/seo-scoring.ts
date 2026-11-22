export type SeoCheck = {
  id: string;
  label: string;
  points: number;
  passed: boolean;
  detail: string;
  recommendation: string;
};

export type SeoScore = { score: number; wordCount: number; checks: SeoCheck[] };

const countWords = (text: string) => text.trim().match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function scoreContent(input: {
  title: string;
  metaDescription: string;
  slug: string;
  content: string;
  keyword: string;
}): SeoScore {
  const { title, metaDescription, content, keyword } = input;
  const keywordPattern = keyword.trim() ? new RegExp(escaped(keyword.trim()), "i") : null;
  const wordCount = countWords(content);
  const headings = Array.from(content.matchAll(/^#{2,3}\s+.+|^(.+)\n(?:={3,}|-{3,})$/gm)).length;
  const links = Array.from(content.matchAll(/\[[^\]]+\]\((https?:\/\/[^\s)]+)\)/g), (match) => match[1]);
  const mentionCount = keyword.trim() ? (content.match(new RegExp(escaped(keyword.trim()), "gi"))?.length ?? 0) : 0;
  const density = wordCount > 0 ? mentionCount / wordCount : 0;
  const earlyText = content.split(/\s+/).slice(0, 100).join(" ");
  const sentences = content.split(/[.!?]+/).filter((sentence) => sentence.trim().length > 0);
  const avgSentenceWords = sentences.length ? sentences.reduce((total, sentence) => total + countWords(sentence), 0) / sentences.length : 0;

  const checks: SeoCheck[] = [
    { id: "title", label: "Keyword in title", points: 10, passed: !!keywordPattern?.test(input.title), detail: "The target phrase appears in the article title.", recommendation: "Add your target phrase naturally to the article title." },
    { id: "meta", label: "Search description", points: 10, passed: metaDescription.trim().length > 0 && metaDescription.trim().length <= 160, detail: "A description is present and no longer than 160 characters.", recommendation: "Write a clear meta description between 1 and 160 characters." },
    { id: "opening", label: "Keyword in opening", points: 10, passed: !!keywordPattern?.test(earlyText), detail: "The target phrase appears within the first 100 words.", recommendation: "Introduce the target phrase within the first 100 words." },
    { id: "headings", label: "Section structure", points: 10, passed: headings >= 2, detail: "The article has at least two second- or third-level headings.", recommendation: "Break the article into at least two clearly named H2 or H3 sections." },
    { id: "length", label: "Substantial content", points: 10, passed: wordCount >= 600, detail: "The article includes at least 600 words of editable body copy.", recommendation: "Build out useful examples and answers until the article reaches 600 words." },
    { id: "coverage", label: "Natural keyword coverage", points: 10, passed: !!keywordPattern && mentionCount >= 2 && density <= 0.015, detail: "The target phrase appears at least twice without exceeding 1.5% of body words.", recommendation: "Use the target phrase where it helps, but keep its frequency below 1.5% of body words." },
    { id: "internal-links", label: "Internal links", points: 10, passed: links.some((href) => href && !/^https?:\/\/(?:www\.)?[^/]+\.[^/]+\/.+/i.test(href)), detail: "At least one linked destination appears to point within your own site.", recommendation: "Add a relevant internal link to another page on your own site." },
    { id: "external-links", label: "External references", points: 10, passed: links.some((href) => !!href), detail: "At least one linked web destination is present.", recommendation: "Add a trustworthy external reference where it supports a factual claim." },
    { id: "faq", label: "Reader questions", points: 10, passed: /(^|\n)#{1,3}\s+(faq|frequently asked questions|common questions)/im.test(content), detail: "A FAQ or reader-questions section is included.", recommendation: "Add a short FAQ that answers real questions a reader would ask." },
    { id: "readability", label: "Sentence readability", points: 10, passed: avgSentenceWords <= 24 && wordCount > 0, detail: "Average sentence length is no more than 24 words.", recommendation: "Shorten long sentences so the average stays at 24 words or fewer." },
  ];

  return { score: checks.filter((check) => check.passed).reduce((total, check) => total + check.points, 0), wordCount, checks };
}