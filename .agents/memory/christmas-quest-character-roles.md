---
name: Christmas Quest character roles
description: Persistent story and character-role requirements for the Christmas Quest game.
---

Shlawin is the playable character. Inoshca meets him at the beginning and gives him Samurott as his partner. Samurott battles wild Pokémon, lowers their HP, and throws Poké Balls to catch them. Show EXP and levels instead of caught-count progress. The game is about Pokémon, not presents or quests.

Keep the overworld 3D by default. Use the 2D map only as a recovery fallback when WebGL cannot initialize or is lost.

**Why:** the user explicitly wants the game to remain 3D, even when adding recovery for browsers that fail to create a WebGL context.

**How to apply:** keep Shlawin playable, give Samurott at the start, use battle damage and capture actions, show earned EXP/levels, and preserve the 3D world as the normal render path.
