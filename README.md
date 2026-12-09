# Godkiller Automation

A Foundry VTT module for Godkiller, a transforming artifact weapon for Dungeons & Dragons 5th Edition (2014 rules).

## Weapon mechanics

- **Adaptive scaling:** +4 to attack and damage, using the wielder's highest ability modifier and existing weapon proficiency.
- **Soul Fracture:** twice the maximum base weapon damage (including modifiers), plus a normal weapon damage roll. Unrelated bonus damage is not intended to be multiplied.
- **Harbinger:** hits require a Constitution save (DC 8 + proficiency bonus + highest ability modifier) unless the target already has maximum stacks. Failed saves add a shared target stack, reducing the critical threshold by one.
- **Life Rend:** a hit against a target already at maximum stacks consumes those stacks after damage application and reduces maximum HP to remaining current HP. Long rests clear Harbinger; Life Rend recovery requires a long rest and spiritual cleansing. Cleansing preserves current HP.
- **Soul Reap:** confirmed kills heal the wielder by the target's true maximum HP, or fully heal if that maximum exceeds the wielder's. Temporary HP equals one quarter of the smaller true maximum HP, rounded down, subject to normal non-stacking rules. GM confirmation is required.
- **Transformation:** the included macro supports standard melee and ranged dice presets and custom dice outside combat. Forms determine base dice and proficiency classification; other properties and artwork are manual. No attunement is required.
- **Extra Attack:** two attacks with the Attack action, or the greater number granted by another feature; manually adjudicated.

| Level | Base dice multiplier | Stack cap | Minimum critical threshold |
| --- | ---: | ---: | ---: |
| 1–5 | 1 | 2 | 18 |
| 6–10 | 2 | 3 | 17 |
| 11–15 | 3 | 4 | 16 |
| 16–20+ | 4 | 5 | 15 |

## Requirements and installation

Foundry VTT 13, D&D 5e 5.3.3, Midi-QOL and SocketLib. Install using the manifest URL in Foundry Setup and enable the module in your world.

https://raw.githubusercontent.com/Sevro96/Godkiller-Automation/main/module.json

## Registration and operation

A GM explicitly registers a compatible embedded Godkiller weapon using `await GodkillerStage10.register(item)`. Registration enables automation; it does not configure the weapon's native damage formulas. Import Godkiller.json into a world weapon item and drag a copy to the character inventory before registration. The transformation macro operates on a selected token with exactly one registered Godkiller. Only character wielders are supported in this release; PC and NPC targets can be linked or unlinked. One registered Godkiller per character is the supported configuration. NPC wielders are not supported; scaling caps at level 20. Registered weapons may be renamed; registration requires the exact name Godkiller.

Players roll attacks and damage; the GM applies damage and confirms deaths. Chat-card verification assumes cooperative players and is not a tamper-proof security boundary. Pending death candidates are session-dependent. See GitHub releases for version-specific changes and testing instructions.

## GM and player controls

Create Script macros from the included text files. RegistrationMacro registers a single configured weapon named Godkiller on the selected character and updates its description after confirmation. CleansingMacro cleanses the selected target after its long rest. TransformationMacro changes the selected owned registered weapon's dice and classification outside combat. ItemDescription.html contains the rules separately. Registration is not a weapon builder.

Failed Harbinger saves produce a GM-whispered chat card. Undo Applied Stack reverses only that card's latest stack, before damage is applied and before the target's stacks change again. Old cards expire on reload. The active GM alone can undo. Ordinary attacks need no GM approval. Forced save modes are disabled. Life Rend at zero HP consumes stacks without reducing maximum HP to zero; this is an approved rule.
