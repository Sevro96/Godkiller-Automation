# Godkiller Automation

A Foundry VTT module for Godkiller, a transforming artifact weapon for Dungeons & Dragons 5th Edition (2014 rules).

## Weapon mechanics

- **Adaptive scaling:** +4 to attack and damage, using the wielder's highest ability modifier and existing weapon proficiency.
- **Brutal Critical:** twice the maximum base weapon damage (including modifiers), plus a normal weapon damage roll. Unrelated bonus damage is not intended to be multiplied.
- **Harbinger:** hits require a Constitution save (DC 8 + proficiency bonus + highest ability modifier) unless the target already has maximum stacks. Failed saves add a shared target stack, reducing the critical threshold by one.
- **Life Rend:** a hit against a target already at maximum stacks consumes those stacks after damage application and reduces maximum HP to remaining current HP. Long rests clear Harbinger; Life Rend recovery requires a long rest and spiritual cleansing. Cleansing preserves current HP.
- **Soul Reap:** confirmed kills heal the wielder by the target's true maximum HP, or fully heal if that maximum exceeds the wielder's. Temporary HP equals one quarter of the smaller true maximum HP, rounded down, subject to normal non-stacking rules. GM confirmation is required.
- **Transformation:** the included macro supports standard melee and ranged dice presets and custom dice outside combat. Other weapon properties are adjusted manually.
- **Extra Attack:** two attacks with the Attack action, or the greater number granted by another feature; manually adjudicated.

| Level | Base dice multiplier | Stack cap | Minimum critical threshold |
| --- | ---: | ---: | ---: |
| 1–5 | 1 | 2 | 18 |
| 6–10 | 2 | 3 | 17 |
| 11–15 | 3 | 4 | 16 |
| 16–20 | 4 | 5 | 15 |

## Requirements and installation

Foundry VTT 13, D&D 5e 5.3.3, Midi-QOL and SocketLib. Install using the manifest URL in Foundry Setup and enable the module in your world.

https://raw.githubusercontent.com/Sevro96/Godkiller-Automation/main/module.json

## Development status

GM-side core mechanics have been tested. Multiplayer remains experimental. Current builds are restricted to designated test actors and weapons. The pilot verifies player hits against Midi-QOL chat-card flags automatically. GM-side damage application is the validated baseline; player-side application requires live testing. Chat-card validation assumes cooperative players and is not a tamper-proof security boundary. Pending death candidates are session-dependent. See GitHub releases for version-specific changes and testing instructions.
