# Quiz results

This folder contains published practice results. The dashboard reads `day-NNN.json` files automatically after GitHub Pages deploys. A browser draft does not publish itself.

## Learner workflow

1. Open the quiz link at the end of a lesson or on the dashboard.
2. Submit your answers and honestly select the support you used. Multiple-choice questions are scored automatically. Written questions remain pending.
3. Download the result file. To get written work reviewed, give the JSON file to ChatGPT and ask: **Review my written answers against each included rubric criterion, explain any deductions, preserve all attempts, and update my GitHub result file.**
4. Alternatively, upload the JSON to this folder under the exact downloaded filename to publish the partial automatic score. Keep previous attempts in the same file. Never put credentials or private business data in public answers.
5. Retakes add a new attempt. Corrections are recorded separately and do not replace the original marks.

Regular lessons have four questions (two knowledge checks, one debugging task, one application task), with 30/30/40 points. Weekly reviews have ten questions: six knowledge checks, two debugging tasks and two application tasks, retaining the same 30/30/40 weighting. Written tasks allow equivalent correct approaches and award partial credit through the rubric. Expected study times are suggestions, not measured study time.

## Review procedure

- Fetch the latest GitHub file before editing. Merge by attempt ID; preserve all previous attempts, original answers, timestamps and support declarations.
- Read the full answer, question and rubric. If needed inputs or evidence are absent, identify that specifically. Do not fabricate executions, outputs, earlier answers or grades.
- For each written item, record criterion-level points and reasons under `review_details`. The item `earned` is the sum of those criterion points and must be between zero and its `points`. Set `method` to `AI-reviewed`, `human-reviewed`, or `self-reviewed` as appropriate. Add the explanation to `feedback` and an actual `reviewed_at` timestamp.
- A correct-looking output or code that runs without an exception is not automatically a correct solution. Check requirements, logic, edge cases and the learner's explanation. Do not penalize a valid alternative solely for differing from the example.
- Preserve automatic scores unless a demonstrated answer-key error requires a documented correction. Distinguish grading corrections from a learner's retake. Keep the original mark in the audit note.
- Do not label AI-reviewed or self-reviewed results as independently verified. If a response cannot yet be assessed, leave `earned: null` and explain what is missing.
- Validate the JSON schema and point totals before saving. Publish only the learner's authorized result file, not a model answer presented as their work.

## Gradebook rules

Each attempt totals 100 possible points. `earned: null` is pending, never zero. Fully graded first attempts contribute equally to the first-attempt average; fully graded latest attempts contribute equally to the latest-attempt and topic averages. No missing first attempt is silently replaced by a retake. There are no attendance points, letter-grade claims or inferred study hours. Support labels and reviewer types remain visible.

The legacy Day 1 quiz had 15 knowledge questions worth 60 points and five coding questions worth 40. Its recovered first coding grade is **33/40**, not 33/100 and not a completed 82.5% overall grade. Questions 1–15 are pending. Question 20's later **6/8** correction remains separate from its original **4/8**. Imported prompt summaries are explicitly labeled; the missing original quiz content is not reconstructed.

Quizzes are open-source practice assessments. Answers are hidden in the normal interface until submission, but answer keys exist in the public source. The site does not enforce identity, prevent source inspection, execute submitted code, or call an AI grading service. Written review is a separate explicit step.
