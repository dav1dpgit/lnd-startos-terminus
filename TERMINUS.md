# LND (Terminus) for StartOS

Start9's [`lnd-startos`](https://github.com/Start9Labs/lnd-startos) package (full history) with one change: the `lnd`
and `lncli` binaries are built from LND's own release tag with three patches:
[`patches/lnd-terminus.patch`](patches/lnd-terminus.patch), from `0.21.8-beta:8.2` on
[`patches/lnd-terminus-async.patch`](patches/lnd-terminus-async.patch) and, from `0.21.8-beta:10.3` on,
[`patches/lnd-terminus-offline-payer.patch`](patches/lnd-terminus-offline-payer.patch). Everything else is Start9's package. Current version: **`0.21.8-beta:10.3`** (LND `v0.21.8-beta`). Built for StartOS
0.4.3 or later, as Start9's `0.21.8-beta:10` is.

**Status: running on an operator's server since 2026-11-19.**

## Why

A LiJ wallet asks its LIJOX provider for a zero-conf channel with the static-remote-key commitment type and no anchors:
the wallet's side of a force-close then pays a plain P2WPKH output its 12 words reach in any wallet. Stock LND accepts
that channel when the peer opens it, but will not open one itself: the explicit channel-type list pairs zero-conf only
with anchors, and `OpenChannel` drops `zero_conf` / `scid_alias` for `STATIC_REMOTE_KEY`. The patch adds the three
missing cases and carries the two flags. It is additive: a node never asked for that channel type behaves as stock LND.
Proposed upstream: `terminus/upstream-pr.md` (branch `funding-zero-conf-tweakless` on dav1dpgit/lnd). When it lands in a
release Start9 ships, this repository retires and operators go back to Start9's build.

## The second patch: the two async payments messages

New in `0.21.8-beta:8.2`. Async payments (BOLT 12) use two onion messages: "a payment is waiting" (final field 72)
and "send it now" (final field 74). LND 0.21.8 as released refuses an onion message whose final field has an even
number it does not know, and it knows 64, 66 and 68 only, so such a message never reaches a program that listens for
onion messages. The patch makes 72 and 74 known in `lnwire/onion_msg_payload.go` and hands the message on as it came.
LND itself does nothing with it: the LIJOX adapter's offers helper answers it. No channel, no payment and nothing LND
has stored is touched, and a node whose operator never turns async payments on behaves as before. The same change
runs on standalone LND nodes as the branch `v0.21.8-beta-terminus-2` of dav1dpgit/lnd. Its test is
[`patches/lnd-terminus-async-tests.patch`](patches/lnd-terminus-async-tests.patch).

You need a build with this patch for the LIJOX adapter's two "Async payments" switches. Everything else the adapter
does works on the earlier builds too.

## The third patch: a held payment let go while the payer is offline

New in `0.21.8-beta:10.3`. With async payments the payer's provider holds the payment (the LIJOX adapter's hold,
through LND's HTLC interceptor) until the payee's wallet opens, and the payer's wallet need not stay open meanwhile.
When LND forwards a payment it looks up the incoming link to check that link's exposure to dust, and fails the payment
back if the link is not found; a link is in LND's switch only while its peer is connected. So LND 0.21.8 as released
fails every held payment that is let go after the paying wallet has closed: the payment goes back to the payer and the
payee gets nothing. The patch (`htlcswitch`) forwards such a payment when both of these hold: an interceptor held it
and let it go, and its incoming channel is in the database's list of open channels, which leaves out a channel that is
waiting for a close. The incoming link's dust check is skipped, because it cannot be made without the link; the link
made its own check when the payment arrived, and the outgoing link's check stays. The settle or the fail that comes
back waits in the incoming link's mailbox until the peer returns, as for any forward whose incoming peer goes offline
after the payment was forwarded. A payment that no interceptor held, and one whose incoming channel is closing, are
failed back as in stock LND. The same change runs on standalone LND nodes as the branch `v0.21.8-beta-terminus-3` of
dav1dpgit/lnd. Its test is
[`patches/lnd-terminus-offline-payer-tests.patch`](patches/lnd-terminus-offline-payer-tests.patch): on LND's own code
it fails; with the patch it and LND's own tests of the whole `htlcswitch` package pass.

What comes with it: once the payee is paid while the payer's wallet is closed, your node holds the settled payment for
the payer. If the payer's wallet stays closed, LND closes that wallet's channel on-chain to collect, at a block number
16 lower than the payment's expiry block. The LiJ wallet tells its user at the send to open the wallet again within
a day. The LIJOX adapter also has a wake push for it; in the first tests of a held payment that push did not arrive,
and the cause is being looked for, so do not count on it yet. A payment below the dust limit cannot be collected
on-chain.

You need this build for a payment held at your node to go through when the paying wallet is closed. On an earlier
build such a payment comes back to the payer when it is let go.

## Download

[Releases](../../releases): `lnd_x86_64.s9pk` for Intel/AMD servers, `lnd_aarch64.s9pk` for ARM, and `SHA256SUMS` with
each file's fingerprint. Check your file before installing:

- Windows (PowerShell): `Get-FileHash .\lnd_x86_64.s9pk -Algorithm SHA256`
- Mac / Linux: `shasum -a 256 lnd_x86_64.s9pk`

## Install

1. Your LND may be Start9's build or an earlier Terminus build, at any number up to this one: this build installs over
   it.
2. Make a StartOS backup. It is for the worst case only: restoring LND from a backup goes through channel recovery,
   which closes its channels.
3. StartOS → **Sideload** → the `.s9pk`. LND keeps its data, its channels and the apps that use it.

**Going back:** install Start9's LND of the same number from the Start9 Registry. It is the same data; nothing is lost.

## The version

Start9's number plus `.3` (Start9's `0.21.8-beta:10` → `0.21.8-beta:10.3`). Same package id (`lnd`), same data, no-op
migrations both ways. The number after the dot is the count of patches: the builds numbered `.1`, up to
`0.21.8-beta:8.1`, carry the first patch alone; the builds numbered `.2`, `0.21.8-beta:8.2` and `0.21.8-beta:9.2`,
carry the first two; every build from `0.21.8-beta:10.3` on carries the three.

- Every LND app's version rule accepts it (BTCPay, RTL and others name plain LND version ranges).
- Start9's next LND release shows in Updates. Taking it puts the stock binaries back — same data, nothing lost — and
  the LIJOX adapter's "LND (Terminus)" check turns red until the matching Terminus build is installed.
- How to tell the builds apart: `lncli getinfo` → `"version": "… commit=v0.21.8-beta-terminus-3"`. Start9's reads
  `commit=v0.21.8-beta`. The number at the end is the count of patches: the builds numbered `.2` end in `-terminus-2`,
  the builds numbered `.1` in `-terminus` with no number. The LIJOX adapter reads this line: its "LND (Terminus)" check
  is green on any of these builds, and its two "Async payments" switches need a build with the second patch.

## What it changes in LND's settings

When this build is installed, or replaces another LND build, it turns on `protocol.zero-conf` and
`protocol.option-scid-alias` (LND → Actions → Channel Settings) — `startos/init/terminusDefaults.ts`. Nothing else.

## How it is made

`terminus/follow-start9.sh` merges a Start9 release tag, checks the three patches against LND's tag, in order
(`git apply --check`), and runs `terminus/apply.py`, which writes the builder stage into Start9's Dockerfile (LND's own
Go image, `make release-install COMMIT=<tag>-terminus-3`), moves Start9's current version into the version list, and
sets ours.
`.github/workflows/release.yml` builds both architectures with Start9's shared build workflow and publishes them as a
release. Each CI build is signed with a one-time key.

Security reports: dp@modulo.network.
