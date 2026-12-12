import { VersionInfo } from '@start9labs/start-sdk'

// LND (Terminus) — written by terminus/apply.py from Start9's current version (0.21.8-beta:10); do not edit by hand.
// A plain version just above Start9's, so every LND app's version rule (BTCPay, RTL, ...) accepts it. The data is
// Start9's 0.21.8-beta:10 data unchanged, so both directions are no-ops: Start9's 0.21.8-beta:10 installs back over it, and Start9's
// next release migrates from it as from 0.21.8-beta:10.
const notes = "LND (Terminus) 0.21.8-beta:10.3: Start9's LND package 0.21.8-beta:10 with three additive patches to LND v0.21.8-beta. The first lets this node open zero-conf, scid-alias channels with the static-remote-key commitment type (no anchors) \u2014 the channel LiJ-class wallets ask their LIJOX provider for. A node never asked for that channel type behaves exactly as Start9's build. The second (from the builds numbered .2) hands the two async payments onion messages, \"a payment is waiting\" and \"send it now\", to the programs that listen for onion messages (the LIJOX adapter's offers helper); stock LND refuses them. It changes no channel, no payment and nothing LND has stored. The third (new in the builds numbered .3) forwards a payment that the LIJOX adapter held for a closed payee and lets go while the paying wallet is closed, as long as that wallet's channel is open; stock LND fails such a payment back to the payer. A payment that was never held, and one whose incoming channel is closing, are handled as in Start9's build. Installing or updating this build turns on zero-conf and option-scid-alias (Channel Settings). The LND version line reads \"commit=v0.21.8-beta-terminus-3\". Update LND only from the LND (Terminus) download page: Start9's own LND update puts the stock build back (same data, no loss)."

export const current = VersionInfo.of({
  version: '0.21.8-beta:10.3',
  releaseNotes: {
    en_US: notes,
    es_ES: notes,
    de_DE: notes,
    pl_PL: notes,
    fr_FR: notes,
  },
  migrations: {
    up: async () => {},
    down: async () => {},
  },
})
