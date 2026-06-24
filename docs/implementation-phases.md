# Smart Reasoning System Implementation Phases

## 1. Product Goal

Build a Next.js full-stack AI system that can:

- Break complex problems into smaller reasoning steps.
- Explain the reasoning path in a clear, user-facing way.
- Critique and validate its own outputs.
- Analyze codebases for vulnerabilities, bugs, risky patterns, and maintainability issues.
- Process bulk repository scans using background workers and processors.
- Produce auditable reports with severity, confidence, affected files, and remediation steps.

The project should feel like a serious AI engineering portfolio project, not just a chatbot wrapper.

## 2. Product Pillars

### Reasoning Engine

The app should use a structured reasoning pipeline:

1. Intake the user problem.
2. Decompose it into subproblems.
3. Solve each subproblem.
4. Critique the answer.
5. Synthesize a final response.

### Codebase Security Analyzer

The advanced direction is a codebase analyzer inspired by agentic security tools:

1. Map the repository.
2. Scan for vulnerabilities and risky patterns.
3. Review context to reduce false positives.
4. Explain exploitability and impact.
5. Recommend fixes.
6. Verify findings.
7. Generate a prioritized report.

### Trust Layer

Borrow the serious reliability ideas from enterprise AI operators:

- Ground findings in actual files, functions, dependencies, and routes.
- Keep audit trails for every run.
- Use evals to measure quality and false-positive rate.
- Add guardrails for unsafe requests and destructive actions.
- Mark uncertain findings for human review.
- Allow automation only after approval.

## 3. High-Level Architecture

```mermaid
flowchart TD
    ui[Next.js UI] --> api[API Routes]
    api --> jobCreator[Scan Job Creator]
    jobCreator --> queue[Job Queue]
    queue --> workers[Workers And Processors]
    workers --> llm[LLM Provider]
    workers --> scanners[Static Analysis Tools]
    workers --> database[(Database)]
    database --> api
    api --> ui
```

## 4. Recommended Stack

### App

- Next.js App Router.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Zod for schema validation.
- React Hook Form if forms become complex.

### AI

- Provider abstraction in `lib/llm`.
- Start with one provider: OpenAI, Anthropic, or OpenRouter.
- Structured JSON outputs validated by Zod.
- Prompt templates versioned in code.

### Background Jobs

Recommended MVP choice: **Inngest**.

Why:

- Works well with serverless and Vercel-style apps.
- Good developer experience for event-driven workflows.
- Supports long-running multi-step jobs better than a single API request.
- Avoids managing Redis early.

Alternatives:

- **Trigger.dev** for a strong hosted workflow experience.
- **BullMQ + Redis** if you want more control and are comfortable managing infrastructure.

### Database

Start options:

- Local storage for simple reasoning history.
- Postgres for scan jobs, findings, audit logs, and repo metadata.

Recommended serious MVP:

- Supabase or Neon Postgres.
- Drizzle or Prisma.

## 5. Core Data Model

### `reasoning_runs`

Stores normal reasoning assistant runs.

Fields:

- `id`.
- `input`.
- `mode`.
- `status`.
- `intake`.
- `plan`.
- `sub_answers`.
- `critique`.
- `final_answer`.
- `created_at`.
- `updated_at`.

### `scan_jobs`

Stores codebase analysis jobs.

Fields:

- `id`.
- `source_type`: `paste`, `upload`, or `github`.
- `repository_name`.
- `status`: `queued`, `mapping`, `scanning`, `reviewing`, `reporting`, `completed`, `failed`.
- `current_stage`.
- `total_files`.
- `processed_files`.
- `error_message`.
- `created_at`.
- `updated_at`.

### `scan_files`

Stores indexed files for a scan.

Fields:

- `id`.
- `scan_job_id`.
- `path`.
- `language`.
- `size_bytes`.
- `content_hash`.
- `risk_tags`.
- `summary`.

### `findings`

Stores security, bug, and quality findings.

Fields:

- `id`.
- `scan_job_id`.
- `file_path`.
- `title`.
- `description`.
- `category`.
- `severity`: `critical`, `high`, `medium`, `low`, `info`.
- `confidence`: `high`, `medium`, `low`.
- `status`: `open`, `needs_review`, `false_positive`, `fixed`.
- `evidence`.
- `remediation`.
- `created_at`.

### `audit_events`

Stores the trace of what happened.

Fields:

- `id`.
- `scan_job_id`.
- `event_type`.
- `agent_name`.
- `input_summary`.
- `output_summary`.
- `metadata`.
- `created_at`.

## 6. Worker And Processor Architecture

Bulk codebase scans should not run inside a single API request. Use a job queue and processors.

```mermaid
flowchart TD
    request[User Starts Scan] --> createJob[Create Scan Job]
    createJob --> enqueue[Enqueue scan.started Event]
    enqueue --> mapper[Repository Mapper Processor]
    mapper --> fileQueue[Enqueue File Scan Events]
    fileQueue --> staticScanner[Static Risk Processor]
    staticScanner --> contextualReview[Contextual Review Processor]
    contextualReview --> severity[Severity Processor]
    severity --> report[Report Processor]
    report --> complete[Mark Job Complete]
```

### Processor 1: Repository Mapper

Responsibilities:

- Detect framework and language.
- Identify package manager.
- Find routes, API handlers, auth files, middleware, config files, and environment examples.
- Exclude irrelevant directories such as `node_modules`, `.next`, build outputs, and lockfile-heavy noise.
- Store file metadata.

Output:

- Project summary.
- Important files.
- Scan plan.
- File list for downstream processors.

### Processor 2: Static Risk Scanner

Responsibilities:

- Run deterministic checks first.
- Look for exposed secrets.
- Detect unsafe redirects.
- Detect missing auth checks in sensitive routes.
- Detect insecure file uploads.
- Detect risky dependency patterns.
- Detect direct SQL or command execution risks.

Output:

- Candidate findings.
- Evidence snippets.
- Initial severity.
- Initial confidence.

### Processor 3: Contextual Reviewer

Responsibilities:

- Read surrounding files and related call paths.
- Decide whether a candidate finding is real.
- Reduce false positives.
- Mark uncertain findings as `needs_review`.

Output:

- Confirmed findings.
- Rejected false positives.
- Review notes.

### Processor 4: Exploitability Analyst

Responsibilities:

- Explain impact in defensive terms.
- Identify affected routes or user flows.
- Describe realistic preconditions.
- Avoid generating harmful exploit instructions.

Output:

- Impact summary.
- Abuse scenario summary.
- Severity adjustment.

### Processor 5: Remediation Planner

Responsibilities:

- Suggest specific fixes.
- Explain where the fix should be applied.
- Rank by severity and effort.
- Suggest tests to prevent regression.

Output:

- Remediation plan.
- Suggested test cases.
- Fix priority.

### Processor 6: Report Generator

Responsibilities:

- Build the final security report.
- Group findings by severity and category.
- Include confidence and false-positive notes.
- Include scanned file count and skipped files.
- Include audit summary.

Output:

- Final report object.
- Markdown export.
- UI-ready result.

## 7. Implementation Phases

### Phase 0: Product Definition

Goal: Make the project concrete before coding.

Tasks:

- Define the exact MVP: reasoning assistant plus codebase analyzer mode.
- Write 10 reasoning examples.
- Write 10 codebase/security examples.
- Decide the first scan input type: pasted files, zip upload, or GitHub import.
- Define what a good security finding looks like.
- Define what counts as a false positive.

Deliverables:

- Product brief.
- Example prompt set.
- Security finding rubric.

Exit criteria:

- You can explain the product in one sentence.
- You know the first demo workflow.
- You know what will not be built yet.

### Phase 1: Next.js Foundation

Goal: Create the app shell.

Tasks:

- Initialize a Next.js App Router project.
- Add TypeScript, Tailwind, and shadcn/ui.
- Create a landing page.
- Create base layout and navigation.
- Add environment variable handling.
- Add basic error and loading UI.

Suggested routes:

- `/`: Landing page.
- `/reason`: General reasoning assistant.
- `/scan`: Codebase scanner.
- `/scan/[id]`: Scan result page.
- `/evals`: Evaluation dashboard later.

Deliverables:

- Running local app.
- Basic UI shell.
- Placeholder pages.

Exit criteria:

- App runs locally.
- Navigation works.
- UI has a clear product direction.

### Phase 2: Static Prototype

Goal: Design the user experience with mock data before adding AI.

Tasks:

- Build the reasoning input form.
- Build the codebase scan form.
- Add mock reasoning result.
- Add mock security scan result.
- Create result cards for each reasoning stage.
- Create finding cards with severity, confidence, affected file, and remediation.
- Add empty states and loading states.

Deliverables:

- Clickable demo with mock data.
- Final report layout.
- Security finding UI.

Exit criteria:

- A user can understand the product without real backend logic.
- Mock reports look credible.

### Phase 3: Schemas And Types

Goal: Define stable contracts before wiring AI calls.

Tasks:

- Create Zod schemas for reasoning runs.
- Create Zod schemas for scan jobs.
- Create Zod schemas for files, findings, audit events, and reports.
- Create TypeScript types from schemas.
- Create mock fixtures that satisfy the schemas.
- Add validation helpers.

Suggested files:

- `lib/reasoning/schemas.ts`.
- `lib/security/schemas.ts`.
- `lib/jobs/schemas.ts`.
- `lib/fixtures/reasoning.ts`.
- `lib/fixtures/security-report.ts`.

Deliverables:

- Validated data model.
- Shared types for frontend and backend.

Exit criteria:

- Mock UI uses real schemas.
- Invalid data is rejected clearly.

### Phase 4: LLM Provider Layer

Goal: Integrate one model provider cleanly.

Tasks:

- Create `lib/llm/provider.ts`.
- Define a provider interface.
- Implement one provider adapter.
- Add structured response helper.
- Add timeout and retry behavior.
- Add safe error handling.
- Add prompt version metadata.

Deliverables:

- LLM wrapper.
- Test endpoint for a single structured response.

Exit criteria:

- The app can call an LLM from the server.
- Provider-specific code is isolated.

### Phase 5: Reasoning Pipeline

Goal: Build the normal reasoning assistant.

Tasks:

- Implement intake prompt.
- Implement decomposition prompt.
- Implement subproblem solver prompt.
- Implement critique prompt.
- Implement final synthesis prompt.
- Validate every stage with Zod.
- Save reasoning run output.

Deliverables:

- End-to-end reasoning mode.
- Structured result UI.

Exit criteria:

- A user can submit a complex problem and receive a structured answer.

### Phase 6: Persistence

Goal: Store runs, scan jobs, findings, and audit events.

Tasks:

- Choose Supabase or Neon.
- Add Drizzle or Prisma.
- Create database tables.
- Add repository methods.
- Store reasoning runs.
- Store scan jobs.
- Store findings.
- Store audit events.

Deliverables:

- Database-backed app state.
- History pages or panels.

Exit criteria:

- Results survive page refresh.
- Scan progress can be stored.

### Phase 7: Background Jobs

Goal: Add workers and processors for bulk events.

Tasks:

- Install and configure Inngest.
- Create event names such as `scan.started`, `scan.file.discovered`, `scan.finding.created`, and `scan.completed`.
- Create job status updates.
- Create processor functions for mapping, scanning, review, remediation, and reports.
- Add retry behavior for failed steps.
- Add idempotency keys so repeated events do not duplicate findings.

Deliverables:

- Working background job pipeline.
- Scan job progress tracking.

Exit criteria:

- A scan request returns quickly.
- Processing continues in the background.
- UI can show queued, running, failed, and completed states.

### Phase 8: Codebase Security Analyzer MVP

Goal: Analyze small code samples or small repositories.

Tasks:

- Accept pasted files or uploaded project samples.
- Run repository mapper.
- Run static risk scanner.
- Run contextual review on candidates.
- Generate findings with severity and confidence.
- Generate remediation plan.
- Generate final report.
- Store audit trail.

Recommended first vulnerability categories:

- Exposed secrets.
- Missing auth checks.
- Unsafe redirects.
- Insecure file upload.
- Dangerous command execution.
- SQL injection risk.
- Dependency and package risks.

Deliverables:

- Working `/scan` flow.
- Security report page.
- Markdown export.

Exit criteria:

- The app can analyze a small Next.js codebase or pasted code sample.
- Findings cite specific files and explain why they matter.
- Low-confidence findings are marked for human review.

### Phase 9: Evaluation Harness

Goal: Measure quality instead of guessing.

Tasks:

- Create vulnerable sample projects.
- Create safe-but-suspicious sample projects.
- Define expected findings.
- Run repeated scans.
- Track true positives, false positives, and false negatives.
- Track prompt versions.
- Store eval results.

Deliverables:

- Evaluation dashboard or script.
- Baseline score for the analyzer.

Exit criteria:

- You can tell whether a prompt or scanner change improved results.

### Phase 10: Guardrails And Auditability

Goal: Make the analyzer trustworthy.

Tasks:

- Add unsafe request filtering.
- Prevent destructive file changes unless explicitly approved.
- Redact secrets in reports.
- Add audit events for every processor.
- Add confidence explanations.
- Add human review status.
- Add false-positive marking.

Deliverables:

- Safer report generation.
- Audit trail view.

Exit criteria:

- Every finding can be traced back to evidence and processor decisions.

### Phase 11: Workflow Automation

Goal: Move from analysis to controlled action.

Tasks:

- Generate GitHub issue drafts.
- Generate patch suggestions.
- Add human approval step before creating issues or PRs.
- Add status tracking for findings.
- Add verification scans after a fix.

Deliverables:

- Human-approved automation.
- Fix tracking loop.

Exit criteria:

- The system can help move a finding from detection to remediation without acting recklessly.

### Phase 12: Deployment And Demo Polish

Goal: Make the project public and portfolio-ready.

Tasks:

- Deploy on Vercel.
- Configure database and job provider.
- Add rate limits.
- Add demo data.
- Write public README.
- Add architecture diagrams.
- Record a demo video.
- Add limitations and safety notes.

Deliverables:

- Public demo.
- Portfolio-ready documentation.

Exit criteria:

- A reviewer can understand the product, run the demo, and see the technical depth.

## 8. MVP Build Order

Recommended order:

1. Static UI.
2. Schemas and mock data.
3. Reasoning pipeline.
4. Persistence.
5. Background jobs.
6. Security analyzer.
7. Evals.
8. Audit trail.
9. Workflow automation.

Do not start with GitHub import or autonomous PR creation. Start with pasted files or small sample repositories so the scanning pipeline is easier to control.

## 9. First Demo Workflow

The first strong demo should be:

1. User opens `/scan`.
2. User pastes a small Next.js API route and related auth helper.
3. App creates a scan job.
4. Worker maps the files.
5. Static scanner finds a possible missing auth check.
6. Contextual reviewer checks whether the route is public or sensitive.
7. Analyzer creates a finding with severity and confidence.
8. Remediation planner suggests a concrete fix.
9. UI shows a final report with evidence, impact, and next steps.

## 10. What To Avoid Early

- Full autonomous repo-wide PR creation.
- Massive repository indexing.
- Browser automation.
- Fine-tuning.
- Multi-tenant enterprise features.
- Billing.
- Complex permission systems.
- Too many vulnerability categories at once.

## 11. Success Criteria

The project is successful when:

- It feels more structured than a chatbot.
- It can process work asynchronously through workers.
- It finds real issues in small code samples.
- It explains false-positive uncertainty instead of hiding it.
- It cites evidence clearly.
- It produces practical remediation plans.
- It has evals that prove whether quality is improving.
