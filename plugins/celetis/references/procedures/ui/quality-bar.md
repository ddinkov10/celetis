# The quality bar

The quality bar is the written floor of a UI change when the skill `impeccable` is missing. It lists what the rendered result must meet and what a change must not add. It is general text. It names roles, never a product.

## Contents

- **When it loads:** the lane points that read this file.
- **The product first:** what beats a line of this file.
- **Verify:** the checks on the rendered result, in the groups Layout and Look.
- **Refuse:** the generic defaults, in the groups Structure and Style.
- **The check:** the render, the findings, and the fixes.
- **The terminal:** the variant that this file does not cover.

## When it loads

Load this file at a lane point where the craft floor of `impeccable` would load and `impeccable` is missing. Each caller names its lane point. Never load this file and the craft floor in one write.

A look decision with `- unattended: yes` or `- chief: yes` in the header of the session also loads this file, also when `impeccable` loads. It compares the hand-built variants with this file (`<plugin>/references/procedures/stop/unattended.md`, "The steps", or `<plugin>/references/procedures/stop/chief.md`, "The look decision"). The build of each variant keeps its own floor.

## The product first

- Use the real content, icons, fonts, and tokens of the product.
- Use no glyph icon, no emoji icon, and no placeholder icon.
- Invent no content: no made-up people or brands, and no round invented numbers.
- The rules of `DESIGN.md` and the brief beat each item of "Refuse".
- An item of "Verify" that is an accessibility minimum is never beaten. A product rule that breaks one goes into the hand-over as a finding.

## Verify

Check the rendered result at each size of the row in `<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows".

**Layout**

- Spacing and alignment: use values of the spacing scale of the product. Align each element with another element on purpose.
- States: build the loading, empty, error, and disabled states of each part of the change. Long and short real content must not break the layout.
- Targets: a web target is at least 24 by 24 CSS px (WCAG 2.2 SC 2.5.8). An iOS or iPadOS target is at least 44 by 44 pt. An Android target is at least 48 dp.
- Keyboard and focus: each action works with keys. The focus is visible. Nothing covers it.
- Coverage: each line of `### Required behavior` and each part of the brief is on the screen.

**Look**

- Contrast: web text has a ratio of at least 4.5 to 1, or 3 to 1 for large text (WCAG 2.2 SC 1.4.3). A part that a person must see, and that is not text, has at least 3 to 1 (SC 1.4.11).
- Type: use the type scale and the weights of the product. Keep body lines under 80 characters. Balance the headings.
- Motion: handle reduced motion. Prefer `transform` and `opacity`. Never write `transition: all`. Motion answers an action of the person, or is one deliberate moment.
- Copy: a control names its action. An error says what failed and how to recover. Use sentence case. Write no filler.
- Desktop appearances: check each appearance that the product supports today, such as light, dark, and increased contrast.

## Refuse

The list judges only what the change adds or changes. A pattern that the screens of the product already use, and that the change keeps, is a convention of the product. It is no finding. A check can name it as a finding of today, as variant `0` does, and fixes nothing in it. For a new or replaced visual world, a world variant is the product for the palette and font items. Each item below is a finding, unless `DESIGN.md`, the brief, or such a convention asks for it.

**Structure**

- A page made of same-size cards with one radius and one soft shadow.
- A card in a card.
- The hero metric: a big number, a small label, stats, and an accent.
- Numbers such as 01, 02, and 03 when the content is no sequence.
- A modal that no task needs.

**Style**

- An ALL-CAPS label above each heading.
- One accented word in a heading.
- Gradient text, and gradient or glass as decoration.
- A purple-to-blue palette that the product does not have.
- Meta strings joined by middle dots, and an arrow on each link.
- Monospace type as a costume.
- A font that the product does not use.
- An entrance animation on each section.

## The check

1. Render the result.
2. Look at each item of "Verify" and "Refuse".
3. Write one line for each finding.
4. Fix each finding at the point that the caller names.

A finding that needs a new look goes into the report or the hand-over. Do not fix it.

## The terminal

A terminal variant does not use this file. It keeps `<plugin>/skills/prototype/PICKER.md`, "The terminal".
