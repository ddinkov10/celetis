# The intent

The template that `intake` fills for a raw request, and that a lane fills when it gets free text
in place of an issue key (the lane start). Fill it from the source. Never invent a solution:
record the user's problem and wanted outcome in their own words.

## No secrets

The intent goes onto the issue, where each reader of the repository can read it. No field holds the
value of a password, a token, an API key, or another secret. The title, a quote, and a URL are no
exception.

- Replace only the secret value with `[redacted]`. Keep the words around it, also in a verbatim quote.
- In `Repro`, name the account or the access that the steps need, and the kind of its secret.
- Keep a username. It is not a secret.

## The template

```markdown
# Intent: <title>
**Who:** <user type>
**Problem:** <one paragraph, user's words, no solution>
**Repro:** <every replication input the source gives — site URL, script URL, account, steps — by "No secrets"; "n/a" if none>
**Done when:** <one observable outcome>
**Not now:** <one line>
**Source:** ticket / feedback / crash link
```

## Per type, still one template

- **bug / hotfix / quick** — `Problem` = impact (what broke, who is affected); `Repro` = every
  replication input the source gives, verbatim, by "No secrets".
- **feature / chore** — `Repro` = "n/a".
- **Vague ask** — when the user gives only a few words with no context ("improve X", "fix Y"),
  quote the request verbatim and label the gaps: `Problem: "The user said: 'Make the dashboard
  faster.' — no reproduction steps, impact, or desired outcome provided."` Do not invent
  symptoms, root causes, or consequences the user did not state.
