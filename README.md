<img src="./docs/sample.svg" width="100%" alt="The weighing of the pull request, for the made-up account ani. Anubis kneels at the scales. In the left pan, pull request #1503 (+4,812 −12 lines) sinks against the feather labelled LGTM. Thoth writes: needs work. and a nap. Ammit snaps her jaws beside him.">

# The Papyrus of You

Type a GitHub username and get a personal scroll in the style of an ancient Egyptian papyrus,
drawn from that account's public activity.

The first scene is **the weighing of the pull request**. The account's heaviest pull request goes on
the scales against a feather. Anubis steadies the beam, Thoth writes the verdict, and Ammit eats
whatever fails. Every scroll is different: the hieroglyphs, the torn edge, the stains and the
wording all come from the username.

The scroll above is a sample for a made-up account. It is animated: the beam tips, the verdict is
written letter by letter, and Ammit snaps twice.

## Put one in your README

The site is not deployed to a public address yet. Once it is, the line looks like this:

```md
[![The weighing of the pull request.](https://YOUR-SITE/api/papyrus/YOUR-USERNAME)](https://YOUR-SITE/u/YOUR-USERNAME)
```

The page at `/u/YOUR-USERNAME` gives you the same line with a full description of your own scroll
as alt text, ready to copy.

## How a pull request is judged

Weight is added plus deleted lines. The feather weighs 200, about what a reviewer can hold in their head.

| Changed lines | Verdict | What happens |
|---|---|---|
| up to 80 | Lighter than the feather | The pan rises. Approved. |
| up to 500 | True of voice | The beam stays level. Approved. |
| up to 2,000 | Heavy | The pan sinks a little. Approved, with comments. |
| up to 10,000 | Grave | The pan sinks. Changes requested. |
| more | Devoured | The pan hits the floor. Ammit wakes. |

An account with no public pull requests has a light heart, and passes.

With a GitHub token the scroll looks at the account's 100 most recent public pull requests.
Without one it looks at the 6 most recent.

## How it works

```
username ──▶ GitHub API ──▶ Chronicle ──▶ Judgement ──▶ SVG scroll
             src/lib/github   (facts)     src/lib/judgement   src/lib/papyrus
```

| Path | What it does |
|---|---|
| `src/lib/github` | Reads the public record: one GraphQL request with a token, a few REST requests without. |
| `src/lib/judgement` | Turns a pull request into a verdict, a beam angle and Thoth's line. Pure functions. |
| `src/lib/papyrus` | Draws everything as SVG strings: the sheet, the hieroglyphs, the figures, the scales, the text. |
| `src/lib/scribe.ts` | Validates the name, asks GitHub once per account, caches, and draws a notice when something fails. |
| `src/app/api/papyrus/[login]` | Serves the scroll as an image. |
| `src/app` | The home page and one page per account. |

## Decisions worth knowing about

**The scroll is one self-contained file.** It is shown through an `<img>` tag, and a browser lets an
image load nothing from outside itself. So the three typefaces are subset to the characters the
scroll can use (`npm run fonts`) and embedded. The papyrus is drawn by SVG filters and gradients
instead of a photograph. A scroll is about 170 kB.

**The same username always draws the same scroll.** Every random choice comes from a generator
seeded with the login, with a separate stream for each detail, so adding a new detail later doesn't
reshuffle the old ones.

**A still picture shows the outcome.** The animation is CSS. Each moving part's resting position is
the verdict, so a renderer that doesn't animate, or a reader who asked for reduced motion, sees the
finished weighing rather than a level beam.

**The words and the picture can't disagree.** Each verdict owns a range of weights and a range of
beam angles. An earlier version computed them separately and once drew a tilted beam under the
caption "the beam stayed level".

**Errors are scrolls too.** The image endpoint always answers `200` with a picture. Image proxies,
GitHub's included, drop the body of an error response, which would leave a broken image and no
explanation. The real outcome is in the `X-Papyrus-Outcome` header, and failures aren't cached.

**Every scroll describes itself.** The same data that draws the picture writes its alt text: who
stands where, what is in the pan, which way the beam went and what Thoth wrote.

**Only public data.** With a token, pull requests in private repositories are filtered out before
anything is weighed.

## Run it locally

Requires Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local   # optional: add a GitHub token
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | Runs the unit tests (Vitest). |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript. |
| `npm run preview` | Draws sample scrolls to `.preview/` without calling GitHub. |
| `npm run fonts` | Rebuilds the embedded font subsets. |
| `npm run build` | Production build. |

### Environment variables

| Variable | Purpose |
|---|---|
| `GITHUB_TOKEN` | Optional. A token with read access to public repositories. Without it GitHub allows 60 requests an hour. |
| `SITE_URL` | Optional. The public address used in the README snippets the site shows. |

## Limits

- One scene so far. The gods who suit an account, and its year told as a story, are not drawn yet.
- "Heaviest" means the heaviest of the most recent pull requests, not of all time.
- Generated files such as lockfiles count as weight. Ammit does not read diffs.
- There is no rate limiting per visitor. Caching protects the GitHub quota for repeat views of the
  same account, but not against many requests for different accounts.
- Link previews on social sites need a PNG image, which the site does not make yet.

## Credits

The scene is drawn after Plate 3 of the Papyrus of Ani (Book of the Dead, c. 1250 BC).
The typefaces are IM Fell English and UnifrakturMaguntia, under the SIL Open Font License.
See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

This project is not affiliated with GitHub.
