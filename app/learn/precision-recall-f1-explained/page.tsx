import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout } from "@/components/tools/ArticleLayout";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { buildMetadata } from "@/lib/seo/metadata";
import { getArticleBySlug } from "@/content/learn";

const article = getArticleBySlug("precision-recall-f1-explained")!;
const PATH = "/learn/precision-recall-f1-explained";

export const metadata: Metadata = buildMetadata({
  title: article.title,
  description: article.description,
  path: PATH,
});

export default function Page() {
  return (
    <ArticleLayout article={article}>
      <p>
        Precision, recall, and F1 all summarize a classifier&apos;s confusion matrix — the
        counts of true positives (TP), true negatives (TN), false positives (FP), and false
        negatives (FN) — but each answers a different question.
      </p>

      <h2>Precision: of what you flagged, how much was correct?</h2>
      <FormulaBlock>{"Precision = TP / (TP + FP)"}</FormulaBlock>
      <p>
        High precision means few false alarms. Prioritize precision when a false positive is
        costly — for example, flagging a legitimate transaction as fraud.
      </p>

      <h2>Recall: of what actually matters, how much did you catch?</h2>
      <FormulaBlock>{"Recall = TP / (TP + FN)"}</FormulaBlock>
      <p>
        High recall means few misses. Prioritize recall when a false negative is costly — for
        example, missing an actual case of fraud or a serious defect.
      </p>

      <h2>F1: the balance between them</h2>
      <FormulaBlock>{"F1 = 2 × Precision × Recall / (Precision + Recall)"}</FormulaBlock>
      <p>
        F1 is the harmonic mean of precision and recall — it penalizes an extreme imbalance
        between the two more than a simple average would. It&apos;s a useful single number when
        you need to compare models without picking a side between precision and recall, but it
        hides the underlying trade-off, so it&apos;s worth reporting alongside precision and
        recall rather than instead of them.
      </p>

      <h2>Why these can be undefined</h2>
      <p>
        Precision is undefined when a model never predicts positive (TP + FP = 0); recall is
        undefined when there are no actual positives in the data (TP + FN = 0). A good
        calculator should show &quot;undefined&quot; in these cases rather than silently
        returning zero, which would misrepresent an unmeasurable result as a measured one.
      </p>
      <p>
        Try the{" "}
        <Link href="/tools/confusion-matrix-calculator">Confusion Matrix Calculator</Link> to
        compute all of these — plus specificity and negative predictive value — from your own
        TP/TN/FP/FN counts.
      </p>
    </ArticleLayout>
  );
}
