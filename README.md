<a href="https://papyrus-of-you.vercel.app"><img src="./docs/sample.svg" width="100%" alt="The weighing of the pull request, for the made-up account ani. Anubis kneels at the scales. In the left pan, pull request #1503 (+4,812 −12 lines) sinks against the feather labelled LGTM. Thoth writes: needs work. and a nap. Ammit snaps her jaws beside him."></a>

# The Papyrus of You

[![CI](https://github.com/sk11001100/papyrus-of-you/actions/workflows/ci.yml/badge.svg)](https://github.com/sk11001100/papyrus-of-you/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-b8863b)](./LICENSE)

Type a GitHub username and get a personal scroll in the style of an ancient Egyptian papyrus,
drawn from that account's public activity.

**Live site:** <https://papyrus-of-you.vercel.app>

The first scene is **the weighing of the pull request**. The account's heaviest pull request goes on
the scales against a feather. Anubis steadies the beam, Thoth writes the verdict, and Ammit eats
whatever fails.

The scroll above is a sample for a made-up account. It is animated: the beam tips, the verdict is
written letter by letter, and Ammit snaps twice.

## Contents

- [Put one in your README](#put-one-in-your-readme)
- [No two scrolls are the same](#no-two-scrolls-are-the-same)
- [How a pull request is judged](#how-a-pull-request-is-judged)
- [The site](#the-site)
- [How it works](#how-it-works)
- [Decisions worth knowing about](#decisions-worth-knowing-about)
- [Run it locally](#run-it-locally)
- [Tests](#tests)
- [Deploying](#deploying)
- [Limits](#limits)
- [Credits and licence](#credits-and-licence)

## Put one in your README

Replace `YOUR-USERNAME` twice:

```md
[![The weighing of the pull request.](https://papyrus-of-you.vercel.app/api/papyrus/YOUR-USERNAME)](https://papyrus-of-you.vercel.app/u/YOUR-USERNAME)
```

Better: open `https://papyrus-of-you.vercel.app/u/YOUR-USERNAME` and copy the line from there.
It comes with a full description of your own scroll as alt text, for people who can't see the picture.

The scroll redraws itself as your pull requests change. It is cached for a few hours.

## No two scrolls are the same

Everything that could be random comes from the username instead, so a scroll is always the same
for the same account and different from everyone else's.

| Part of the scroll | Where it comes from |
|---|---|
| The frieze of hieroglyphs | 18 developer signs (braces, coffee cup, bug, git branch, floppy disk and more) in three pigments, arranged by the username. No sign touches a copy of itself. |
| The cartouche | The username spelled out: every letter, digit and hyphen has its own sign and colour. |
| The torn edge and the stains | Seeded by the username. |
| The beam, the jar and Ammit | The size of the heaviest pull request. |
| What Thoth writes | The verdict, in one of several wordings. He notices when a failed pull request was merged anyway. |
| The story under the picture | The account's name, its number of pull requests, the year it joined and the repository. |

<table>
  <tr>
    <td width="50%"><img src="./docs/samples/light.svg" alt="A sample scroll for a 35-line pull request. The pan rises against the feather and Thoth writes: approved. barely felt it."></td>
    <td width="50%"><img src="./docs/samples/balanced.svg" alt="A sample scroll for a 410-line pull request. The beam is level and Thoth writes: LGTM."></td>
  </tr>
  <tr>
    <td align="center"><em>Lighter than the feather</em></td>
    <td align="center"><em>True of voice</em></td>
  </tr>
  <tr>
    <td><img src="./docs/samples/devoured.svg" alt="A sample scroll for a pull request of over two million lines. The pan has hit the floor, Ammit snaps her jaws and Thoth writes: merged on a Friday."></td>
    <td><img src="./docs/samples/empty.svg" alt="A sample scroll for an account with no pull requests. The left pan is empty, the feather's pan has sunk, Thoth writes: nothing to weigh, and Ammit is asleep."></td>
  </tr>
  <tr>
    <td align="center"><em>Devoured</em></td>
    <td align="center"><em>Nothing to weigh</em></td>
  </tr>
</table>

When a scroll can't be drawn, the answer is still a scroll:

<img src="./docs/samples/lost.svg" width="60%" alt="A shorter scroll titled: This scroll is lost. The scribes searched every shelf for the name. GitHub knows no user by that name. Thoth stands at the left with his pen and Ammit sleeps at the right.">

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

## The site

<a href="https://papyrus-of-you.vercel.app"><img src="./docs/site-home.webp" width="100%" alt="The home page: the title The Papyrus of You in blackletter on a dark background, a username field shaped like a cartouche, a red button labelled Unroll the scroll, and the sample scroll below."></a>

| Address | What is there |
|---|---|
| `/` | The username field, a sample scroll and the table of verdicts. |
| `/u/{username}` | That account's scroll, with the Markdown and HTML lines to copy, and links to star the project or share the page. |
| `/api/papyrus/{username}` | The scroll itself, as an SVG image. |
| `/api/card/{username}` | The same scroll as a share card: a still JPEG, 1200 by 630. |
| `/sample.svg`, `/card.jpg` | The sample scroll and its share card, drawn at build time. |

The username field is a plain form, so it works before any script loads. It also accepts
`@name` and a pasted profile link.

A link to a scroll, pasted into a chat or a post, shows the scroll:

<img src="./docs/card.jpg" width="600" alt="The share card of the sample account: the top of the scroll on a dark background, with the name ani, the row of hieroglyphs and the weighing scene, the beam tilted towards the pull request.">

## How it works

```
username ──▶ GitHub API ──▶ Chronicle ──▶ Judgement ──▶ SVG scroll
             src/lib/github   (the facts)  src/lib/judgement   src/lib/papyrus
```

| Path | What it does |
|---|---|
| `src/lib/github` | Reads the public record: one GraphQL request with a token, a few REST requests without. |
| `src/lib/judgement` | Turns a pull request into a verdict, a beam angle and Thoth's line. Pure functions. |
| `src/lib/papyrus` | Draws everything as SVG strings: the sheet, the hieroglyphs, the figures, the scales, the text. |
| `src/lib/seed.ts` | The seeded random generator behind every per-account choice. |
| `src/lib/scribe.ts` | Validates the name, asks GitHub once per account, caches, and draws a notice when something fails. |
| `src/app/api/papyrus/[login]` | Serves the scroll as an image. |
| `src/lib/card-image.ts`, `src/app/api/card/[login]` | Turn the scroll's share card into a JPEG and serve it. |
| `src/app` | The home page and one page per account. |
| `scripts` | Builds the font subsets and draws sample scrolls. |

Built with Next.js 16 (App Router), React 19 and TypeScript. The drawing code has no dependencies:
it is functions that return strings. Only the share card needs help, from
[resvg](https://github.com/thx/resvg-js) to draw the SVG and [sharp](https://sharp.pixelplumbing.com/)
to save it as a JPEG.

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

**A link preview is a second picture of the same scroll.** Chats and social sites show photographs
only, so each scroll is also drawn as a card: one still frame, with the beam at its verdict, on the
site's dark background. The card is cut where previews are cut, 1200 by 630, so the name and the
whole weighing scene show and the text below runs off the bottom. It is a JPEG because the paper's
grain is noise, and the same card as a PNG is seven times the size.

**Errors are scrolls too.** The image endpoint always answers `200` with a picture. Image proxies,
GitHub's included, drop the body of an error response, which would leave a broken image and no
explanation. The real outcome is in the `X-Papyrus-Outcome` header, and failures aren't cached.

**Every scroll describes itself.** The same data that draws the picture writes its alt text: who
stands where, what is in the pan, which way the beam went and what Thoth wrote.

**Nothing a user controls reaches the SVG unescaped.** The username is validated against GitHub's
own rules before anything else happens. Display names and repository names are escaped, and the
image is served with a content security policy that allows no scripts and no requests.

**Only public data.** With a token, pull requests in private repositories are filtered out before
anything is weighed. Nothing about a visitor or an account is stored.

## Run it locally

Requires Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local   # optional: add a GitHub token
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server. |
| `npm test` | Unit tests (Vitest). |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript. |
| `npm run preview` | Draws sample scrolls to `.preview/` without calling GitHub, and refreshes the pictures in `docs/`. |
| `npm run fonts` | Rebuilds the embedded font subsets. |
| `npm run build` | Production build. |

### Environment variables

| Variable | Purpose |
|---|---|
| `GITHUB_TOKEN` | Optional. A token with read access to public repositories. Without it GitHub allows 60 requests an hour for each server address. |
| `SITE_URL` | Optional. The public address used in the README lines the site shows. Defaults to the address of the request. |

## Tests

262 unit tests, run on every push and pull request together with lint, type check and a production build.

- **GitHub data:** both the GraphQL and the REST path against a fake GitHub, including missing
  users, organisations, rate limits, broken replies and private repositories.
- **Judgement:** every verdict boundary, and that the beam angle always matches the verdict.
- **Drawing:** every sign, figure and sample scroll is well-formed XML, refers only to definitions
  it contains, has no script, link or outside request, and escapes hostile names.
- **Serving:** caching, expiry, one GitHub request for many simultaneous visitors, and a drawn
  notice for every kind of failure.
- **Share cards:** the card is a real JPEG of the right size, with papyrus where papyrus should be
  and the name lettered on it.

## Deploying

The live site runs on Vercel. Any host that runs Next.js works.

```bash
vercel deploy --prod
```

Set `GITHUB_TOKEN` in the host's environment. Without it the site still works, but GitHub's limit
of 60 requests an hour is shared with every other site on the same server address, and visitors
will often see "The scribes are resting".

## Limits

- One scene so far. The gods who suit an account, and its year told as a story, are not drawn yet.
- "Heaviest" means the heaviest of the most recent pull requests, not of all time.
- Generated files such as lockfiles count as weight. Ammit does not read diffs.
- There is no rate limiting per visitor. Caching protects the GitHub quota for repeat views of the
  same account, but not against many requests for different accounts.

## Credits and licence

The scene is drawn after Plate 3 of the Papyrus of Ani (Book of the Dead, c. 1250 BC).
The typefaces are IM Fell English and UnifrakturMaguntia, under the SIL Open Font License.
See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

The code and artwork are released under the [MIT License](./LICENSE), © 2026 kai. Use them, change
them and run your own copy. The scrolls the site draws are yours to display and share. The embedded
typefaces keep their own licence, as above.

This project is not affiliated with GitHub.
