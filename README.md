# Christmas Quest

A Christmas browser RPG across Snowberry Village, Frostglass Lake, and Whisperpine Forest. Play as the boy, complete item-trading quests, battle four creatures for presents, then return to the girl beneath the village tree for a personal Christmas message.

The boy is always the playable character; the girl appears for the ending after all four presents are collected. The character sprite sheets and snowy ground texture were supplied by the project owner.

## Play on GitHub Pages

1. Push this repository to GitHub.
2. In the repository, open **Settings → Pages** and set the source to **GitHub Actions**.
3. Push to `main`, or run **Deploy Christmas Quest** from the Actions tab.
4. Open the published URL shown in the Pages settings or deployment run.

The included workflow builds and publishes the game from `artifacts/christmas-gift-quest`.

## Personalize and share

Open **Settings** in the game to edit the recipient and message. Choose **Copy share link** to send a link with that message included. Game progress and saved settings stay in the browser where they were entered.

## Replit preview and local development

Open the Christmas Quest artifact to play it in Replit. To run it locally from this workspace:

```sh
pnpm install
PORT=23850 BASE_PATH=/ pnpm --filter @workspace/christmas-gift-quest run dev
```

More details are in [`artifacts/christmas-gift-quest/README.md`](artifacts/christmas-gift-quest/README.md).
