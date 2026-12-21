---
name: Christmas Quest character roles
description: Persistent story and character-role requirements for the Christmas Quest game.
---

Shalwin is the playable character. The game's one recipient is Inoshca; her name is spelled exactly this way. She meets him at the beginning and gives him Samurott as his partner. Samurott battles wild Pokémon, lowers their HP, and throws Poké Balls to catch them. Show EXP and levels instead of caught-count progress. Keep the recipient and ending message fixed; do not add personalization controls. The game is about Pokémon, not presents or quests.

Keep the overworld strictly 3D. Do not replace it with a 2D map when WebGL fails; show a concise retry message instead.

**Why:** the user said the game is meant for one person and rejected the 2D fallback, wanting the actual 3D game.

**How to apply:** keep Shalwin playable, give Samurott at the start, use battle damage and capture actions, show earned EXP/levels, and keep the 3D world as the only rendered map. Keep Inoshca and the ending message fixed. If WebGL fails, offer retry guidance without drawing a 2D substitute.
