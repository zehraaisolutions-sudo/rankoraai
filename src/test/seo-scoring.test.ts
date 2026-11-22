import { describe, expect, it } from "vitest";
import { scoreContent } from "@/lib/seo-scoring";

describe("transparent content scoring rules", () => {
  const longArticle = [
    "A useful opening about indoor gardening gives readers a clear start. This guide shares practical steps and examples.",
    "## Prepare a bright growing area\nChoose a safe place with steady light. [Read our growing guide](/growing).",
    "## Choose a suitable plant\nStart with an easy variety and water carefully. [University extension reference](https://example.org/plants).",
    "## Frequently Asked Questions\nAnswer common questions with useful, short advice.",
    ...Array.from({ length: 60 }, (_, index) => `A practical reader-friendly paragraph about indoor gardening introduces useful care steps and thoughtful examples. Section ${index + 1}.`),
  ].join("\n\n");

  it("awards 10 points for each of its 10 passing checks", () => {
    const score = scoreContent({ title: "Indoor gardening for beginners", metaDescription: "Learn how to start an indoor garden with simple care tips and thoughtful beginner-friendly guidance.", slug: "/indoor-gardening/", content: longArticle, keyword: "indoor gardening" });

    expect(score.wordCount).toBeGreaterThanOrEqual(600);
    expect(score.checks).toHaveLength(10);
    expect(score.checks.every((check) => check.points === 10)).toBe(true);
    expect(score.score).toBe(100);
  });

  it("subtracts exactly 10 points when a keyword is missing from the title", () => {
    const score = scoreContent({ title: "A beginner guide to growing", metaDescription: "A clear description of indoor gardening for new growers.", slug: "/indoor-gardening/", content: longArticle, keyword: "indoor gardening" });

    expect(score.score).toBe(90);
    expect(score.checks.find((check) => check.id === "title")?.passed).toBe(false);
  });

  it("scores empty content as zero and reports the missing 600-word minimum", () => {
    const score = scoreContent({ title: "", metaDescription: "", slug: "", content: "", keyword: "indoor gardening" });

    expect(score.wordCount).toBe(0);
    expect(score.score).toBe(0);
    expect(score.checks.find((check) => check.id === "length")?.recommendation).toContain("600 words");
  });
});