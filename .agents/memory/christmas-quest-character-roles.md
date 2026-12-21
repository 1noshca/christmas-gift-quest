---
name: Christmas Quest character roles
description: Persistent story and character-role requirements for the Christmas Quest game.
---

Shlawin is the playable character. The girl's name is spelled exactly Inoshca. She meets him at the beginning and gives him Samurott as his partner. Samurott battles wild Pokémon, lowers their HP, and throws Poké Balls to catch them. Show EXP and levels instead of caught-count progress. The game is about Pokémon, not presents or quests.

Keep the overworld strictly 3D. Do not replace it with a 2D map when WebGL fails; show a concise retry message instead.

**Why:** the user rejected the 2D fallback and wants the actual 3D game.

**How to apply:** keep Shlawin playable, give Samurott at the start, use battle damage and capture actions, show earned EXP/levels, and keep the 3D world as the only rendered map. If WebGL fails, offer retry guidance without drawing a 2D substitute.
