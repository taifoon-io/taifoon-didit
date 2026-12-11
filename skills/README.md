# Skills

Agent skills for Taifoon's identity check (`SKILL.md` with `name`, `description`, `metadata`, then when to use it and its steps as
commands).

| Skill | Use it to |
|---|---|
| [`read-the-identity-check-terms`](read-the-identity-check-terms/SKILL.md) | read the check's price on every network, what it takes and returns, and a block proof |
| [`pay-for-an-identity-check`](pay-for-an-identity-check/SKILL.md) | pay for one check from the network your wallet holds and prove the payment |

Each skill's steps live in its `steps.json`: its SKILL.md is written from that list (`node skills/run.mjs --render`), and CI runs it
against the live endpoints every day and on every change (`.github/workflows/skills.yml`). A step that writes, spends or signs is shown
and named, not run. Nothing here holds a key or sends a transaction.
