# Christmas Quest

A Christmas RPG for the browser. Play as the boy across Snowberry Village, Frostglass Lake, and Whisperpine Forest. Complete item-trading quests, battle four creatures for presents, and return to the girl beneath the village tree for the final Christmas message.

The boy is always playable. The girl appears only for the ending after all four presents are collected. The character sprite sheets and snowy ground texture were supplied by the project owner.

## Play on Replit

Open the project preview to play the game.

## Publish from GitHub Pages

This project includes a GitHub Actions workflow that builds the game and publishes it to GitHub Pages.

1. Upload or push the project to a GitHub repository.
2. In GitHub, open **Settings → Pages** and choose **GitHub Actions** as the build and deployment source.
3. Push to the repository's `main` branch, or run the **Deploy Christmas Quest** workflow from the Actions tab.
4. GitHub will show the published game link in the workflow run and Pages settings.

The workflow builds only the game and handles the repository URL prefix needed by GitHub Pages.

## Customize the ending

When the game is open, use its settings to change the recipient's name and the Christmas message. These settings are saved in the browser on that device.

## Run locally

From the workspace root:

```sh
pnpm install
PORT=23850 BASE_PATH=/ pnpm --filter @workspace/christmas-gift-quest run dev
```

To create a production build locally:

```sh
PORT=23850 BASE_PATH=/ pnpm --filter @workspace/christmas-gift-quest run build
```
