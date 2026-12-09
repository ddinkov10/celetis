---
{
  "schema": 1,
  "name": "read-the-craft-floor-before-each-impeccable-sketch",
  "description": "A decision sketch is a UI edit: read the impeccable craft floor before it, and use real icons and content.",
  "tags": [
    "ui",
    "process"
  ],
  "date": "2026-12-08",
  "status": "active",
  "source": "Maintainer correction in the specify step of ddinkov10/celetis#451",
  "incidents": [
    {
      "id": "e4a5a547-1abe-441b-863c-4f8cf102e7a4",
      "date": "2026-12-08",
      "action": "Wrote the three structure-round HTML decision sketches of #451 without a read of <impeccable>/reference/craft-floor.md",
      "expected": "impeccable SKILL.md, Setup step 3: read reference/craft-floor.md immediately before any UI edit, including small refinements",
      "observed": "The sketches had placeholder icons and made-up content; the maintainer rejected them as AI slop",
      "source": {
        "kind": "user-report",
        "excerpt": "\"this looks like Ai slop did impeccable even ran\" and \"wtf, it's in your instructions\"",
        "reference": "ddinkov10/celetis#451"
      },
      "inference": "The session classed the sketches as planning, not as a UI edit, and skipped the read. Context pressure in a long session is an alternative; the evidence does not separate them.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "88189180"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "8ad9ece6-1971-45ce-9f4a-2894a46c14be",
      "requestDigest": "81f154871d929b80bd18ad4314e7d727a87f41f9766e033421f1d092b4dd7b24",
      "date": "2026-12-09",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #466; claude child opus/high\n\nEdit (reviewer rules): the proposal has observed evidence (the user report of #451), and its rule agrees with impeccable SKILL.md Setup step 3 and with \"The craft floor\" of the design module in this lane; no live or historical lesson holds its incident or states its rule. The edit adds the check that the rule lacked, scopes the applicability to the lane points of \"The craft floor\" (the lane removed the structure round), and records in the Fix the procedure text and the gate check that the lane of #466 added. Observed facts and the inferred cause stay unchanged.",
      "related": [
        "read-the-craft-floor-before-each-impeccable-sketch"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The lane of #466 adds \"The craft floor\" to the design module and checkCraftFloor to scripts/verify.ts. No check sees the read of the craft floor before a write; a separately authorized review decides whether the follow-up is verified."
      }
    }
  ]
}
---
# Read the craft floor of impeccable before each sketch or UI edit

## What happened

In the structure round of the look decision of #451, the session wrote three HTML decision
sketches (`.impeccable/mocks/decision/{assigned,dealt-tiles,dealt-canvas}.html` of the prototype
checkout) and showed them to the maintainer. The session did not read
`<impeccable>/reference/craft-floor.md` before it wrote them. The sketches had placeholder icons
(empty squares, text glyphs such as ✦ and ⌕), inline styles, and made-up content. The maintainer
answered "this looks like Ai slop did impeccable even ran" and then "wtf, it's in your
instructions".

## Root cause

Inference: the rule was in the loaded text. SKILL.md of impeccable, Setup step 3, says to read
`reference/craft-floor.md` immediately before any UI edit, including small refinements. The session
treated the decision sketches as planning work and not as a UI edit, so it skipped the read. No
check of the Celetis procedure (`ui/ui.md`, the pick on the impeccable path) names the craft floor
at the sketch step, so nothing stopped the skip. An alternative cause is context pressure in a
long session; the evidence does not separate the two.

## Fix

Proposed at the incident, not enforced. The lane of #466 then added the section "The craft floor"
to `plugins/celetis/references/procedures/design/design.md`. It makes each sketch of the
direction round, each `generate` round, the build of variant `1`, and each hand-built variant a
UI edit, with a read of `<impeccable>/reference/craft-floor.md` immediately before the write and
the real content, icons, fonts, and tokens of the product. `checkCraftFloor` of
`scripts/verify.ts` refuses a lane point of the design module that does not cite that section.
No gate sees what a session read before it wrote a sketch, so the read itself stays a text rule.

## Rule

Applies when a session or a sub-agent writes UI that the maintainer sees on the impeccable path: a
sketch of the direction round, a `generate` variant, the build of variant `1`, or a hand-built
variant. Such a write is a UI edit, not planning. Action: read
`<impeccable>/reference/craft-floor.md` immediately before the write, and use the real icons,
content, fonts, and tokens of the product, with no glyph icon, no placeholder icon, and no made-up
content. Check: the read of the craft floor comes before the write in the same turn, and the
rendered check of "The craft floor" of the design module, where it applies, finds no placeholder
icon and no made-up content.
