# Taifoon × Didit: the announcement kit

Everything for one announcement: the proposal, an X thread, a LinkedIn post, the quotes, the images and the commands behind every
line. Nothing here is posted by itself. Handles are left as `{@didit}` for the poster to confirm, and both quotes are placeholders
until their speakers write them.

## 1. The proposal

- **Angle: the announcement is a command.** Every post carries one `npx` line the reader can run in seconds, and the image shows what
  that line printed. Nobody has to take a claim on trust.
- **The one claim:** an AI agent can screen a person or a company by name with Didit (sanctions, PEP and adverse-media hits) and pay
  per check on the network it already holds, from one npx line that holds no key.
- **Who it is for:** agent builders who pay, hire or onboard someone they do not know yet; x402 developers; then Didit's community of
  compliance and identity builders, and the Didit team, whose quote post carries it to their followers.
- **Why it travels:** it is runnable (`npx -y @taifoon/didit terms`), it is visual (one price, one ring of networks), and it answers a
  question every agent that moves money has: who is on the other side.
- **One call to action:** run `npx -y @taifoon/didit terms`. The post and the npm page close the thread.

## 2. X thread

Lead post with `card-x-1600x900.png`. Each post is under 280 as X counts it (a link counts 23).

**1/ (lead)**

```text
Taifoon × {@didit}: an AI agent can now screen a person or a company by name with Didit, and pay per check on the network it already holds.

One line, no key, no sign-up:

npx -y @taifoon/didit terms

It prints the price of a check and every network it takes.
```

**2/** with `terminal-returns.png`

```text
What comes back: a status (Approved, In Review or Declined), each sanctions, PEP and adverse-media hit with its match and risk scores, and the count of hits.

npx -y @taifoon/didit returns

prints the fields from the check's own schema.
```

**3/** with `terminal-terms.png`

```text
Pay on the network you hold. The check answers HTTP 402 with one price and an entry for every network it takes.

npx -y @taifoon/didit plan base 0x…

builds the payment your own wallet signs. The package never holds a key.
```

**4/** with `terminal-prove.png`

```text
Every answer is checked by code before the seller is paid, and the payment's block sits under the Taifoon root, one hash over every chain Taifoon reads.

npx -y @taifoon/didit prove base

ends with the public proof link.
```

**5/**

```text
{QUOTE: Didit, name and role, one or two sentences, written by Didit}
```

**6/**

```text
One package, the CLI and the library. Your wallet signs, the network's payment service settles.

npm: https://www.npmjs.com/package/@taifoon/didit
Post: https://www.taifoon.io/blog/taifoon-on-didit-identity-checks

#x402 #AIAgents #KYC
```

On X, `@taifoon` inside `npx -y @taifoon/didit` is read as a mention of the X account `@taifoon`. Confirm that account is Taifoon's
before posting; if it is not, the image still carries the exact line.

## 3. LinkedIn post

One post with `card-linkedin-1200x627.png` (or the partnership card, `card-partner-linkedin-1200x627.png`, which carries no code).

```text
Taifoon × {@Didit}

Any AI agent can now screen a person or a company by name with Didit, and pay per check on the network it already holds.

Try it in a terminal (Node 18 or newer; no key, no sign-up):

npx -y @taifoon/didit terms

Each answer ends with one line and a public link:
→ the price of a check, and every network it takes
→ what the check takes and returns (npx -y @taifoon/didit returns)
→ the payment's block, proven under the Taifoon root (npx -y @taifoon/didit prove)

What agent builders get:
• Didit's AML screening as one paid call: sanctions, PEP and adverse-media hits, each with its match and risk scores, and a status.
• No account and no contract: the agent pays per check over x402, from the wallet it already has.
• Checked answers: code checks every answer against the check's rule before the seller is paid.

{QUOTE: Didit, name and role, written by Didit}

{QUOTE: Taifoon, name and role, written by Taifoon}

The package never holds a key: your wallet signs, the network's payment service settles.

Read the post: https://www.taifoon.io/blog/taifoon-on-didit-identity-checks
Package: https://www.npmjs.com/package/@taifoon/didit

#x402 #AIAgents #KYC
```

## 4. Images

Made by `node press/render.mjs`: it runs each command of [`words.json`](words.json) as written (the published command as this
checkout's own CLI), saves the output under [`output/`](output/), draws the SVGs in [`src/`](src/) and renders each to PNG with
headless Chrome. The terminal images are the commands' own output, drawn line by line. Run it again right before posting, so the
figures in the images are the ones the commands print that day. Taifoon's mark comes from [`../assets/banner.svg`](../assets/banner.svg);
Didit's mark, [`marks/didit.svg`](marks/didit.svg), is Didit's white logo from didit.me/brand.

The film is made by Taifoon's promo engine (film `didit`, 19 s), in [`film/`](film/): `taifoon-didit-1920x1080.mp4`,
`taifoon-didit-848x464.mp4` (and its `.gif` for X) and `taifoon-didit-1080x1080.mp4`, with their poster frames.

| File | Size | Use | Alt text |
|---|---|---|---|
| [`card-x-1600x900.png`](card-x-1600x900.png) | 1600 × 900 | X lead post | Taifoon and Didit logos. Your AI agent screens a name with Didit, from one npx line. A dial: one price in USDC per check, the ring cut into one arc per network the check takes. Below, a terminal running npx -y @taifoon/didit terms and its answer line. |
| [`card-linkedin-1200x627.png`](card-linkedin-1200x627.png) | 1200 × 627 | LinkedIn post | The same card for LinkedIn. |
| [`card-square-1080x1080.png`](card-square-1080x1080.png) | 1080 × 1080 | square feeds, quote posts | The same card, square, the dial below the headline. |
| [`card-partner-x-1600x900.png`](card-partner-x-1600x900.png) | 1600 × 900 | the partnership post | Taifoon and Didit logos. Taifoon and Didit team up on identity checks for AI agents. Three boxes: check, pay, prove. No code. |
| [`card-partner-linkedin-1200x627.png`](card-partner-linkedin-1200x627.png) | 1200 × 627 | LinkedIn, the partnership post | The partnership card for LinkedIn. |
| [`card-partner-square-1080x1080.png`](card-partner-square-1080x1080.png) | 1080 × 1080 | square feeds | The partnership card, square. |
| [`terminal-terms.png`](terminal-terms.png) | 1600 wide | X post 3 | Terminal: npx -y @taifoon/didit terms prints every network the check takes, each with its price. |
| [`terminal-returns.png`](terminal-returns.png) | 1600 wide | X post 2 | Terminal: what the check returns, from its own schema. |
| [`terminal-prove.png`](terminal-prove.png) | 1600 wide | X post 4 | Terminal: npx -y @taifoon/didit prove base prints the newest Base block proven under the Taifoon root, with its proof link. |

## 5. Try it in seconds

Node 18 or newer. Each command is public, signs nothing and ends with one line to share.

| Run | It prints |
|---|---|
| `npx -y @taifoon/didit` | the price and networks, then what the check returns |
| `npx -y @taifoon/didit terms` | the check's 402: one price, every network it takes |
| `npx -y @taifoon/didit returns` | what the check takes and returns |
| `npx -y @taifoon/didit plan base 0xYOUR_ADDRESS` | the payment your wallet signs, with your balance read from the chain |
| `npx -y @taifoon/didit prove base` | the newest Base block proven under the Taifoon root, with the proof link |
| `npx -y @taifoon/didit help` | every verb |

## 6. The commands behind each line

Saved by the last `node press/render.mjs`, in [`output/`](output/) with each exit code: [`lines.txt`](output/lines.txt) (the cards'
terminal), [`terms.txt`](output/terms.txt), [`returns.txt`](output/returns.txt), [`prove.txt`](output/prove.txt),
[`check-returns.txt`](output/check-returns.txt) and [`check-help.txt`](output/check-help.txt).
