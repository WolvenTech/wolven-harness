# Plain speech

The shared list of writing tells for every doc class. `docs-for-humans` runs it
as the last pass on a finished draft. `docs-for-agents` applies it while
writing. The word lists apply to English text; the rest applies in any language.

Adapted from the plainspoken tell catalog in `timharris707/skills` (MIT,
Copyright (c) 2026 Tim Harris), which builds on `blader/humanizer` (MIT,
Copyright (c) 2025 Siqi Chen).

## How to use it

- Judge passages, not words. One tell alone is rarely the problem; a cluster is.
- Redraft the whole sentence. Swapping one word leaves the sentence shape that
  gave it away.
- Never add a fact, name, number or anecdote while redrafting.
- Two tells always fire alone: an em dash, and any invented fact.

## Punctuation

- No em dashes (U+2014) anywhere. Split the sentence, use a comma, or cut the
  aside. Swapping in an en dash, a spaced hyphen or parentheses keeps the same
  rhythm, so restructure instead.
- Colons go before a list or an example, not as a mid-sentence connector.
- Straight quotes, not curly quotes.

## Content tells

- Puffery: "pivotal moment", "testament to", "evolving landscape", "plays a
  vital role", "setting the stage for".
- Promotional words: seamless, robust, comprehensive, cutting-edge,
  groundbreaking, powerful, stunning.
- Vague attribution: "experts believe", "industry reports suggest".
- Trailing -ing clauses that add a claim: "..., ensuring reliability",
  "..., highlighting the need for".
- Generic sentences that could appear unchanged in another project's docs.
  Cut them.

## Language tells

- AI vocabulary: additionally, crucial, delve, enhance, foster, garner,
  intricate, journey, landscape, leverage, pivotal, showcase, tapestry,
  underscore, unlock, utilize, vibrant.
- Fancy "is": "serves as", "stands as", "boasts". Write "is".
- "Not just X, but Y" and "more than a tool".
- Forced groups of three.
- Synonym cycling: one name per thing, used every time.
- False ranges: "from X to Y" with no real scale between them.

## Style tells

- Uniform rhythm: every sentence the same length. Vary it.
- Inline-header lists ("**Performance:** Performance improved...").
- Title Case headings. Use sentence case.
- Bold on every proper noun. Bold marks the one thing to notice.
- Emojis in headings or bullets.
- Formatting litter: a heading over two sentences, bullets where one sentence
  would do.

## Filler

| Write this | Not this |
|------------|----------|
| to | in order to |
| because | due to the fact that |
| (delete) | it is important to note that |
| may | could potentially possibly |
| if | in the event that |
| use | utilize, leverage |
| many | numerous |

- Empty transitions opening paragraphs: moreover, furthermore, additionally.
- Generic endings: "in conclusion", "ultimately", "the future looks bright".
- Chatbot phrases: "I hope this helps", "let me know if", "certainly",
  "let's dive in", "great question".

## Plain speech

- Say what it does, not how it feels.
- One idea per sentence.
- Active voice with a named actor: "the hook blocks the command", not "the
  command is blocked".
- Cut adverbs, or pick a stronger verb.
- Plain nouns over metaphors: base, not substrate; way, not vector; last
  step, not endgame.
