# AGENTS.md

EON is a lightweight supplement to separate case management systems. The core workflow is: tab in, enter the fewest necessary details, inspect key calculated values, copy generated letter text, and tab out. Build for speed, confidence, and low friction rather than breadth.

Use `old-eon/` as the first draft reference for the workflow and domain logic. Keep `concepts/eon-app-concept.png` and `concepts/eon-app-concept-brutalist.png` as loose visual references only: the first for caseworker friendliness, the second for density, keyboard flow, and visible control. Letter texts will be supplied externally and are legally controlled; never rewrite them, paraphrase them, or "improve" their wording unless the user explicitly replaces the approved source text.

- Generated letter text is the primary output; copy-to-clipboard is the primary action.
- Minimize required input with smart defaults, derived values, forgiving date parsing, and Norwegian number/currency formatting.
- Treat approved letter text as immutable templates: the app may only substitute clearly specified variables and make rule-based choices about approved paragraphs or sentences.
- For any given circumstance, app output should match the manually drafted approved letter exactly.
- Keep a prominent `Calculated` section with key values so caseworkers can quickly verify their input.
- Keep a `Checks` section for missing required fields, validation warnings, and paragraph-selection confidence.
- Prioritize keyboard flow: predictable tab order, `Ctrl+Enter` to copy, and shortcuts such as `Alt+1` input, `Alt+2` preview, `Alt+3` checks.
- Make optional features earn their place by reducing time, preventing errors, or improving review confidence.
- Avoid landing pages, decorative imagery, nested cards, oversized typography, and UI that looks like a full case management system.
- Prefer compact layouts, clear labels, readable generated text, restrained color, and status areas that help without interrupting typing.
- Keep business rules, calculations, and text generation separate from presentation components.
- Keep helpers small, named, and testable; cover date parsing, award length, amount formatting, calculated values, and conditional paragraphs.
- Add golden-output tests comparing saved manually drafted letters against app output for the same variables.
- Preserve draft state where practical so accidental navigation does not lose work.
- Treat the concept images as intent, not specification; refine toward actual caseworker speed as the app becomes real.

## Pull request readiness

Do not open a pull request unless the user explicitly instructs you to do so.

Before opening any pull request, review the `Known limitations` section of `README.md`. If the proposed changes appear to affect or resolve a listed limitation, or if changes elsewhere may make that section inaccurate, pause and ask the user to confirm the limitation's status and any required README update before opening the pull request.

# Git workflow

These restrictions apply only when the destination repository is owned by
`hva1der`.

Before pushing, inspect the remote destination:

    git remote -v

If the relevant remote belongs to `hva1der`:

- Never commit while checked out on `main`.
- Never push directly to `main`.
- Never force-push to `main`.
- Never merge a pull request.
- Begin each task from an up-to-date `main`.
- Create a new feature or fix branch for each task.
- Push the task branch when instructed. Open a pull request targeting `main` only when the user explicitly instructs you to do so.
- Leave review, approval and merging to the repository owner.

For repositories owned by the AI account, this workflow is not required unless
the repository contains more specific instructions.
