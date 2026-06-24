import { runEvalSuite } from "@/lib/evals/runner";
import { saveEvalRun } from "@/lib/storage/eval-runs";

async function main() {
  const run = runEvalSuite();
  await saveEvalRun(run);

  console.log(`Evaluation run ${run.id}`);
  console.log(`Scanner: ${run.scannerVersion} · Prompt: ${run.promptVersion}`);
  console.log(
    `Baseline score: ${run.metrics.baselineScore} (P=${run.metrics.precision.toFixed(2)}, R=${run.metrics.recall.toFixed(2)}, F1=${run.metrics.f1Score.toFixed(2)})`,
  );
  console.log(
    `TP=${run.metrics.truePositives} FP=${run.metrics.falsePositives} FN=${run.metrics.falseNegatives}`,
  );

  for (const result of run.caseResults) {
    const status = result.passed ? "PASS" : "FAIL";
    console.log(
      `[${status}] ${result.caseName} (${result.kind}) · TP=${result.truePositives.length} FP=${result.falsePositives.length} FN=${result.falseNegatives.length}`,
    );

    if (result.falseNegatives.length > 0) {
      console.log(
        `  missed: ${result.falseNegatives.map((finding) => finding.ruleId).join(", ")}`,
      );
    }

    if (result.falsePositives.length > 0) {
      console.log(
        `  extra: ${result.falsePositives.map((finding) => `${finding.ruleId}@${finding.filePath}`).join(", ")}`,
      );
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
