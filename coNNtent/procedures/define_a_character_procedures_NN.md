---
level: 3
parent_spec:
  name: "procedures_V_0-9-0"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-1-0"
blueprint_version: "V_0-37-1"
title: "Define a Character"
---

# NN Procedure

## NN Procedure: Define a Character
slug:: define-a-character
short_name:: Define a character
summary:: The wizard that produces `library/characters/<name>/`, its source photo, its avatar stills, optional avatar clips and any newly registered or cloned catalog Voice entries.
level:: domaiNN or series
outputs_expected:: @character-folder
Covers one character from its name and level to its applied proposal: `library/characters/<name>/`
and any newly registered or cloned catalog Voice entries. It does not cover how a series or a scene
uses the character. It starts when Set up the Domain is applied: a character is completely
independent of any Series or Episode, including optional avatar model sampling via
`sample-character.mjs`.

### NN Work: Choose the character name and level
slug:: choose-the-character-name-and-level
next:: @choose-a-voice-per-language
step_type:: decision
executor:: human
decision:: the name and whether the character belongs to the domaiNN or to a series
scope:: internal
The name becomes the `character::` value every series and scene uses. The level decides which
series see the character.

### NN Work: Choose a voice per language
slug:: choose-a-voice-per-language
next:: @clone-the-character-voices
step_type:: decision
executor:: human
decision:: for each language the character speaks, clone a sample or select an existing Voice whose `language` matches
scope:: internal
A Voice of language `en` offered for an `es` slot is refused, and another is asked for. There
is no fallback voice: a character that cannot speak the episode language stops the draft
before any narration.

### NN Work: Clone the character voices
slug:: clone-the-character-voices
next:: @choose-the-appearance-defaults
step_type:: task
executor:: agent
produces:: one catalog Voice per voice the person chose to clone
scope:: internal
For each voice chosen for cloning, run
`node ~/.agents/skills/nn-conntent/scripts/voice-clone.mjs <name> <sample-audio> --language <code>`
once (expanding `~` via `$HOME` / `os.homedir()` on Windows). Pass the voice's name, its sample
and its language, all decided in Choose a voice per language. Each clone writes a catalog Voice
carrying its `language`. One voice at a time, with its own sample, keeps each Voice traceable to
its recording. If an existing catalog Voice was chosen instead of cloning, skip cloning and do not
add a duplicate `Voice` element.

### NN Work: Choose the appearance defaults
slug:: choose-the-appearance-defaults
next:: @keep-the-character-original
step_type:: decision
executor:: human
decision:: `default_pose`, `avatar_model`, `avatar_resolution` and `default_background` for the character
scope:: internal
A scene that sets `character::` without `pose::` automatically selects the pose whose aspect ratio
matches the primary output format `output_formats[0]` (`16:9` -> `front`, `1:1` -> `front-square`,
`9:16` -> `front-vertical`), falling back to `default_pose` when that pose is absent; an explicit
`pose::` always wins. The person also states whether a photo of a real person may be used for this
character before any file is copied, and whether the stills are upscaled.

### NN Work: Keep the character original
slug:: keep-the-character-original
next:: @correct-the-character-master
step_type:: task
executor:: agent
produces:: `Original/<original file name>`, the supplied source copied byte for byte
scope:: internal
The source is copied before anything is derived from it and is never edited afterwards. See
Author a Character, "Keep the original", for the file rules.

### NN Work: Correct the character master
slug:: correct-the-character-master
next:: @describe-the-character-appearance
step_type:: task
executor:: agent
produces:: `avatars/front-square.png`, the corrected master at 1080x1080, plus the named derivatives `front-square-alpha.png`, `front-square-ring.png` and `front-square-frame.png`
scope:: internal
One still is the master; every other pose derives from it so the set shares one face and one
lighting. The master is corrected for even, soft frontal light, a pure white background with no
vignette or gradient, and the gesture a talking avatar needs: mouth closed with no teeth, jaw
relaxed, eyes to the camera, head level and centred. See Author a Character, "Correct the master
still", for the correction rules and the cheap fix for a wardrobe detail the model keeps inventing.

**Named image derivatives.** Each is a local composite of the master's matte cutout, made at no
cost, and none is ever a pose:

- `-alpha`: the cutout, the subject on a transparent background.
- `-ring`: a circular avatar, head and shoulders inside a circle with a white ring around it (the profile-picture and thumbnail style).
- `-frame`: a padded card, the still on a white rectangular margin.

When a request for a derivative matches none of these names (for example "with a white border"), ask which one is meant, showing the three definitions, before producing anything.

**Acceptance checklist.** Every still (the master, each pose and each derivative) is checked against
this list before it is proposed. A still that fails one item is retouched or regenerated, never
delivered with a note:

- no invented wardrobe colour or detail: compare the glasses, hinges and garment with the original;
- mouth closed, no teeth, jaw relaxed;
- head centred and level, with air above the scalp;
- pure-white background: no vignette, gradient, shadow, colour cast or stray dot.

### NN Work: Describe the character appearance
slug:: describe-the-character-appearance
next:: @produce-the-character-stills
step_type:: task
executor:: agent
produces:: the `Apariencia` block of `CHARACTER.md`, the physical traits observed in the master
scope:: internal
Age range, build, skin, scalp and hair, brow, nose, mouth, glasses, garment and posture, observed
from the master and never invented. It is the text every later image prompt reuses, so the face
cannot change between episodes.

### NN Work: Produce the character stills
slug:: produce-the-character-stills
next:: @sample-the-character-models
step_type:: task
executor:: agent
produces:: `avatars/<pose>.png` at 1920x1080 on a white background for `front`, `semi-profile` and `profile`, plus `avatars/front-square.png` at 1080x1080
scope:: internal
Every pose is generated from the corrected master, never from the original. The engine has no
image-editing stage, so each still is produced and saved as a file before it becomes a pose. The face comes from the master. A generated `semi-profile` or `profile` is an
invention of that face and is proposed as generated, never as a supplied photograph. See Author
a Character, "Produce the avatar stills", for the framing rules.

### NN Work: Sample the character models
slug:: sample-the-character-models
next:: @build-the-character-folder
step_type:: task
executor:: agent
produces:: optional `avatars/<model>_<measuredRes>_<billedSec>s_<usd>usd.mp4`, one short clip per allowed avatar model and declared resolution
scope:: internal
This step is optional and independent of any Series or Episode: a character is complete and
approvable without a single clip. When the person wants to compare allowed avatar models before
picking `avatar_model` and `avatar_resolution`:

Run the guarded sampler from the domaiNN root, always as a dry run first, and wait for the person
to confirm the quoted budget before the same command without `--dry-run`:

```
node ~/.agents/skills/nn-conntent/scripts/sample-character.mjs <slug> --models all --dry-run
```

`<slug>` (or the character folder) is resolved at the domaiNN level and in every Series library
whose anchor document exists. `--models a,b` narrows the sweep, `--resolutions 480p,720p` narrows
the resolutions (default: every resolution each model declares) and `--text` replaces the test
sentence. The sentence is spoken once and cached, so only lip-sync is billed per clip. A model the
catalog blocks (`status:: blocked`, today `wavespeed-ai/infinitetalk`) is skipped and listed by the
sampler with its unlock; it is sampled only when the person names it, by adding
`--allow-model <api_id>`, quoted in the dry-run budget. Each clip is written as
`avatars/<model>_<measuredRes>_<billedSec>s_<usd>usd.mp4` (for example
`infinitetalk-fast_480p_7s_0.105usd.mp4`).

A *talking avatar* is a Layer with `type:: avatar`, a paid lip-sync clip of the character
speaking the Scene narration; it is a concept, not a model name. Quality is chosen by
**avatar quality tier** (`high`, `medium`, `low` in the catalog, aliases `alta`, `media`, `baja`), each
naming one `avatar_model` + `avatar_resolution` pair. "Calidad alta" names the tier, never a model
to search for.

Never create a scratch Episode or edit a Series just to
sample a character, and never call the avatar provider directly outside guarded scripts. Clips
name their model, measured resolution, billed seconds and USD cost. See Author a Character,
"Sample the avatar models", for the fixed narration and pricing notes.

### NN Work: Build the character folder
slug:: build-the-character-folder
next:: @deliver-the-character-proposal
step_type:: task
executor:: agent
produces:: `CHARACTER.md` (frontmatter `voices: {<lang>: <Voice slug>}`, `default_pose`, `avatar_model`, `avatar_resolution`, `default_background`) plus `Original/`, `avatars/` with the aspect-matched poses (`front` for 16:9, `front-square` for 1:1, optional `front-vertical` for 9:16) and any sample clips, `backgrounds/`, `voice/` and the prose
scope:: internal
Write the prose: the speaking and narrative style, the things the character never says, and a
few examples. Plan an Episode reads that prose before writing any narration. When no explicit
`pose::` is set on a scene, the engine selects the pose matching `output_formats[0]` and falls
back to `default_pose`.

### NN Work: Deliver the character proposal
slug:: deliver-the-character-proposal
next:: @approve-the-character-proposal
step_type:: task
executor:: agent
produces:: a sealed `proposed` changeset written with `writeProposedChangeset` covering any newly registered or cloned catalog Voice entries and the created character artifacts
scope:: internal
Only add `Voice` elements when registering a new or cloned voice (never duplicate an existing
catalog Voice that the character reuses). One `produce_artifact` record carries the sha256 of each
created file, and states which images are photographs and which are generated. A file supplied by
a person is recorded apart from a still or clip the agent produced. Never record any `specs/` file (bluepriNNt procedures, skills, catalog) in a domaiNN changeset: they belong to the bluepriNNt, not to the domaiNN, and every `produce_artifact` path lies inside the character folder. Dry-run the changeset. It is
never applied inside this step.

### NN Work: Approve the character proposal
slug:: approve-the-character-proposal
step_type:: decision
executor:: human
decision:: approve or reject the proposed changeset in the console (`Series > Config`) or by replying OK
scope:: internal
Approve once the folder and its Voices are complete. A character whose proposal is not applied
is not used by any episode.

# NN Artifact

## NN Artifact: Character Folder
slug:: character-folder
