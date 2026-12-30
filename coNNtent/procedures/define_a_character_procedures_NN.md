---
level: 3
parent_spec:
  name: "procedures_V_0-14-0"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-2-0"
title: "Define a Character"
---

# NN Procedure

## NN Procedure: Define a Character
slug:: define-a-character
short_name:: Define a character
summary:: The wizard that produces `library/characters/<name>/` with `CHARACTER.md`, its source photo, its corrected master, its poses and avatar stills, optional avatar clips and any newly registered or cloned catalog Voice entries.
level:: domaiNN or series
inputs_required:: @domain-setup-changeset
outputs_expected:: @character-folder
Covers one character from its name and level to its applied proposal: `library/characters/<name>/`
(or `series/<s>/library/characters/<name>/`) with `CHARACTER.md`, the original source, the
corrected master, the avatar poses, the optional avatar clips and any new catalog Voice per
language. It does not cover the narration a character speaks, which Plan an Episode writes, nor
how a series or a scene uses the character. It starts when `domain-setup-changeset` is applied and the
character name is new at the chosen level.

**A character is independent of any Series or Episode.** Every step here runs with no series in
the domaiNN, including optional avatar model sampling via `sample-character.mjs`. Character
creation never creates an episode, never edits a Series document and never leaves scratch
episodes behind. A character is used through the cascade fields `character`, `pose` and
`background` and through `avatar` Layers. It adds no field of its own to a document.

Each step declares its `executor`: `agent`, `engine` or `human`, a person deciding or acting in
the console section the step names. Engine commands resolve from `<SKILL_DIR>`
(`~/.agents/skills/nn-conntent/` expanded via `$HOME` / `os.homedir()` on Windows).

### NN Step: Choose the character name and level
slug:: choose-the-character-name-and-level
next:: @collect-the-source-images
step_type:: decision
executor:: human
decision:: the character slug (kebab-case; it is the `character::` value) and whether it lives at the domaiNN (`library/characters/<slug>/`) or in one series (`series/<s>/library/characters/<slug>/`)
scope:: internal
The name becomes the `character::` value every series and scene uses. The level decides which
series see the character. A series-level character shadows a domaiNN-level one with the same
slug. Only two locations are read: `<domaiNN>/library/characters/<slug>/` and
`series/<s>/library/characters/<slug>/`. A bare `series/library/characters/` is read by nothing
and creating a `series/` folder unblocks nothing, because a series exists only as the anchor
document `series/<s>/<s>_coNNtent_NN.md` with `scope: true`. When no series exists, prefer the
domaiNN level: a scene or a Series still reaches it through the cascade. Changing the level
later moves the folder as it is (the bytes and shas do not change), but it invalidates every sha
already written into a pending proposal, so write a new proposal instead of editing its
notes.

### NN Step: Collect the source images
slug:: collect-the-source-images
next:: @ask-for-a-file-path
step_type:: decision
executor:: human
decision:: the image file for each pose (for example `front`, `semi-profile`, `profile`) and, optionally, each background
scope:: internal
Every pose is one image file on disk. A prompt-generated pose is produced first and saved as a
file before it becomes a pose. One frontal photo is enough to start: the other poses are
produced from it.

### NN Step: Ask for a file path
slug:: ask-for-a-file-path
next:: @choose-a-voice-per-language
step_type:: decision
executor:: human
decision:: the absolute file path of every image the person supplied in the chat, and whether a photo of a real person may be used for this character
scope:: internal
An image pasted in the chat is not a file on disk, and no script can read it. A photo supplied
in the chat needs the path of its original file, saved first. The image is never described,
recreated or guessed in place of the file. Without the answer about a real person's photo
nothing is copied.

### NN Step: Choose a voice per language
slug:: choose-a-voice-per-language
next:: @clone-the-character-voices
step_type:: decision
executor:: human
decision:: for each language the character speaks, clone a sample or select an existing Voice whose `language` matches
scope:: internal
A Voice of language `en` offered for an `es` slot is refused, and another is asked for. There
is no fallback voice: a character that cannot speak the episode language stops the draft
before any narration. Verify the selected Voice before the first episode depends on it: MiniMax
system voice IDs (`Friendly_Person`, `Deep_Voice_Man`) carry no language suffix (`_Es` fails
with HTTP 400), so confirm that any overlay override uses the provider's exact `voice_id`.

### NN Step: Clone the character voices
slug:: clone-the-character-voices
next:: @choose-the-appearance-defaults
step_type:: task
executor:: agent
produces:: one catalog Voice per voice the person chose to clone
scope:: internal
For each voice chosen for cloning, run
`node ~/.agents/skills/nn-conntent/scripts/voice-clone.mjs <name> <sample-audio> --language <code> [--series <slug>]`
once (expanding `~` via `$HOME` / `os.homedir()` on Windows). Pass the voice's name, its sample
and its language, all decided in Choose a voice per language. Each clone writes a catalog Voice
carrying its `language`. One voice at a time, with its own sample, keeps each Voice traceable to
its recording. The command never edits `CHARACTER.md`; Build the character folder records each
Voice slug. A re-clone of an existing name needs `--force`, which is never assumed. If an
existing catalog Voice was chosen instead of cloning, skip cloning and do not add a duplicate
`Voice` element.

### NN Step: Choose the appearance defaults
slug:: choose-the-appearance-defaults
next:: @keep-the-character-original
step_type:: decision
executor:: human
decision:: `default_pose`, `avatar_model`, `avatar_resolution` and `default_background` for the character, and whether the stills are upscaled
scope:: internal
A scene that sets `character::` without `pose::` automatically selects the pose whose aspect
ratio matches the primary output format `output_formats[0]` (`16:9` -> `front`, `1:1` ->
`front-square`, `9:16` -> `front-vertical`), falling back to `default_pose` when that pose is
absent; an explicit `pose::` always wins. Declare `front-square` as `default_pose` so
square/vertical canvases never over-crop when no aspect-specific pose exists.

Upscaling changes only the paths that read a still at full size: a `media` Layer, an
`animation` and a thumbnail. It buys nothing for a lip-sync clip, because the avatar provider
caps the pixels it returns near 0.23 Mpx whatever the still is. In practice an edit model asked
for a 1.5k output already returns about 2048x1152, so a still reaches 1920x1080 by resampling
and no upscale call is needed at all. When one is needed the cheapest 2 MP upscale in the
shipped catalog is `pruna-ai/p-image/upscale`; a detail-reimagining upscaler is refused for a
photo of a real person. Quote the price before the call, and skip the upscale when the stills
already exceed the canvas that reads them.

### NN Step: Keep the character original
slug:: keep-the-character-original
next:: @correct-the-character-master
step_type:: task
executor:: agent
produces:: `Original/<original file name>`, the supplied source copied byte for byte, and its sha256 in the proposal
scope:: internal
The source is copied into `Original/` before anything is derived from it and is never edited,
cropped or overwritten afterwards. It is the only copy the person does not have to keep track
of, and the sha256 recorded by Deliver the character proposal proves which file every still
came from. A second supplied source gets its own file in the same folder.

### NN Step: Correct the character master
slug:: correct-the-character-master
next:: @describe-the-character-appearance
step_type:: task
executor:: agent
produces:: `avatars/front-square.png`, the corrected master at 1080x1080, plus the named derivatives `front-square-alpha.png`, `front-square-ring.png` and `front-square-frame.png`
scope:: internal
One still is the master; every other pose derives from it so the set shares one face and one
lighting. Deriving each pose from the original instead gives each one its own lighting and the
face drifts between them. Correct the master before anything else is generated: even soft
frontal light, the same exposure on both sides of the face, a uniform pure white background
with no vignette, no shadow behind the subject and no colour cast, and the gesture a talking
avatar needs: mouth closed with no teeth, jaw relaxed, eyes to the camera, head level and
centred with air above the scalp.

The master is square because the avatar stage warns on a non-square master and a 16:9 still
draws with `cover`, keeping about 56% of its frame on a square or vertical canvas.

Four frictions are known and each has a cheap answer:

The model resists large pose changes. Asked for a three-quarter view it returns a near-frontal
portrait; three of four attempts came back frontal. It does rotate when the prompt describes the
anatomy of the turn ("we see more of his left cheek, the right ear is partly hidden") instead of a
bare "35 degrees".

It invents wardrobe details. A red highlight on black glasses reappeared in three consecutive
attempts, including after explicitly forbidding it. Do not regenerate for this: send one localised
retouch prompt that names only that detail and says to change nothing else. That fixed it twice for
one call each.

A faint grey background defeats automatic centring. A bounding box of "not white" pixels
catches compression streaks at the frame edges and the head ends up off centre. Centre on the
centroid of strongly dark pixels in the top 40% of the frame, and clamp near-white (every channel
at or above the threshold) to pure white before measuring.

The cutout is a matte job, not a threshold. A white-key threshold eats the hair edge; use a
background-removal model and keep the alpha. The white border and the circular avatar are
composites of that cutout, done locally at no cost.

**Named image derivatives.** Each is a local composite of the master's matte cutout, made at no
cost, and none is ever a pose:

`-alpha`: the cutout, the subject on a transparent background.

`-ring`: a circular avatar, head and shoulders inside a circle with a white ring around it (the profile-picture and thumbnail style).

`-frame`: a padded card, the still on a white rectangular margin.

When a request for a derivative matches none of these names (for example "with a white border"), ask which one is meant, showing the three definitions, before producing anything.

**Acceptance checklist.** Every still (the master, each pose and each derivative) is checked against
this list before it is proposed. A still that fails one item is retouched or regenerated, never
delivered with a note:

no invented wardrobe colour or detail: compare the glasses, hinges and garment with the original;

mouth closed, no teeth, jaw relaxed;

head centred and level, with air above the scalp;

pure-white background: no vignette, gradient, shadow, colour cast or stray dot.

### NN Step: Describe the character appearance
slug:: describe-the-character-appearance
next:: @produce-the-character-stills
step_type:: task
executor:: agent
produces:: the appearance block of `CHARACTER.md`, the physical traits observed in the master
scope:: internal
Write down what the master shows, not what the character "would be": age range, build, skin,
scalp and hair, brow, nose, mouth, the glasses and their frame, the garment and its colour, and
the posture. It is the text every later image prompt reuses, so an episode cannot change the
face, and it is the record the person reads to confirm the character is the person they meant.
It is observed from the master and never invented: anything the master does not show is left
out instead of guessed, and a trait taken from the original photograph rather than from the
generated master says so.

### NN Step: Produce the character stills
slug:: produce-the-character-stills
next:: @sample-the-character-models
step_type:: task
executor:: agent
produces:: `avatars/<pose>.png` at 1920x1080 on a white background for `front`, `semi-profile` and `profile`, all derived from `avatars/front-square.png`
scope:: internal
Every pose is generated from the corrected master, never from the original and never from each
other: that is what keeps one lighting and one face across the set. The engine has no
image-editing stage, so a still is produced and saved as a file before it becomes a pose,
exactly like a prompt-generated pose. Produce it with the domaiNN's `image_model` (catalog
`capability:: image`) or by hand, and prompt it with the appearance block rather than with a
fresh description. Keep the white background pure, the head centred with air above the scalp
and the mouth unobstructed. A generated `semi-profile` or `profile` is an invention of that face
seen from the side: it is listed in the proposal as a generated still, never as a supplied
photograph. Always look at what came back: every pose passes the acceptance checklist of
Correct the character master before it is recorded.

### NN Step: Sample the character models
slug:: sample-the-character-models
next:: @build-the-character-folder
step_type:: task
executor:: agent
produces:: optional `avatars/<model>_<measuredRes>_<billedSec>s_<usd>usd.mp4`, one short clip per allowed avatar model and declared resolution
scope:: internal
**Sampling is optional and independent of any Series or Episode.** A character is complete and
approvable without a single clip. When the person wants to compare allowed avatar models before
choosing `avatar_model` and `avatar_resolution`, run the guarded sampler from the domaiNN root,
always as a dry run first, and wait for the person to confirm the quoted budget before the same
command without `--dry-run`:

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
`infinitetalk-fast_480p_7s_0.105usd.mp4`). Never create a scratch Episode or edit a Series just
to sample a character, and never call the avatar provider directly outside guarded scripts.

The sampler's default sentence, used verbatim across every model/resolution pair:

```
Este es el talking avatar del personaje <name> para poder generar vídeos utilizando Cognitive
```

Check these operational notes before spending:

Quote real prices per resolution from the merged catalog (`prices_by_resolution`, e.g.
`infinitetalk-fast` 480p `$0.015/s`, `p-video-2-pro/avatar` 480p `$0.02/s` / 768p `$0.04/s`,
`infinitetalk` 480p `$0.03/s` / 720p `$0.06/s`, `longcat-avatar-1.6` 480p `$0.04/s` / 720p `$0.08/s`).

**`avatar_resolution` cascades across `Video Defaults`, `Series`, `Preset`, `Video`, `Scene`, and
`Layer`** so a quality Preset can bind both `avatar_model` and `avatar_resolution`.

A *talking avatar* is a Layer with `type:: avatar`, a paid lip-sync clip of the character
speaking the Scene narration; it is a concept, not a model name. Quality is chosen by
**avatar quality tier** (`high`, `medium`, `low` in the catalog, aliases `alta`, `media`, `baja`), each
naming one `avatar_model` + `avatar_resolution` pair. A person saying "high quality" (or its
equivalent in their own language, such as "calidad alta") names the tier, never a model to
search for.

`resolution` is advisory on fast models. The clip name carries the measured resolution (the
short side of the returned pixels), not the declared one.

Verify required model inputs before batching (some models require a `prompt` field); test one
clip before running a full sweep.

### NN Step: Build the character folder
slug:: build-the-character-folder
next:: @deliver-the-character-proposal
step_type:: task
executor:: agent
output:: @character-folder
produces:: `CHARACTER.md` (frontmatter `name`, `voices: {<lang>: <Voice slug>}`, `default_pose`, `avatar_model`, `avatar_resolution`, `default_background`) plus `Original/`, `avatars/` with the master and the aspect-matched poses (`front` for 16:9, `front-square` for 1:1, optional `front-vertical` for 9:16) and any sample clips, optional `backgrounds/<name>.<ext>`, `voice/` holding the voice samples, and the prose
scope:: internal
`CHARACTER.md` frontmatter declares `name`, equal to the folder slug. `voices` is a map of ISO
639-1 language code to the Voice slug chosen for that language. It also declares `default_pose`,
a file name in `avatars/` without extension. Optionally it declares `avatar_model`,
`avatar_resolution` and `default_background`, a file name in `backgrounds/` without extension.
Never write a field the engine does not read: there is no `variant`. Write the prose: the
speaking and narrative style, the things the character never says, a few examples and the
appearance block. Plan an Episode reads that prose before writing any narration. Copy the
images from the paths supplied for them. Store derived non-pose variants (`-alpha`, `-frame`,
`-ring`) clearly named or in a dedicated exports folder so they are never selected as lip-sync
poses.

The character is used by the series or scene that references it, never by this procedure, which
writes nothing there. The character supplies the voice for the episode language, the pose
(matched to `output_formats[0]` unless `pose::` overrides it) and the avatar model through the
cascade. With a host character, `voice` and `avatar` stay out of every Preset. An `avatar`
Layer is a paid lip-sync job, takes no `placement::` and needs the Scene's narration: the
pre-compile guard refuses one in a Scene with no narration (`avatar-requires-narration`). A
character who appears but does not speak is a `type:: media` Layer with `asset::` pointing at the
pose file, `placement:: full` and `timing:: scene`.

### NN Step: Deliver the character proposal
slug:: deliver-the-character-proposal
next:: @approve-the-character-proposal
step_type:: task
executor:: agent
produces:: a sealed `proposed` changeset written with `writeProposedChangeset` covering any newly registered or cloned catalog Voice entries and one `produce_artifact` record with the sha256 of each created file
scope:: internal
Only add `Voice` elements when registering a new or cloned voice (never duplicate an existing
catalog Voice that the character reuses). One `produce_artifact` records one file: the source in
`Original/`, the master and each pose and variant in `avatars/`, each sample clip and
`CHARACTER.md`, each with its sha256 in the notes, and states which images are photographs and
which are generated. A file supplied by a person is recorded apart from a still or clip the
agent produced, and a clip's record repeats the model, resolution, duration and cost its name
states. Never record any `specs/` file (bluepriNNt procedures, skills, catalog) in a domaiNN changeset: they
belong to the bluepriNNt, not to the domaiNN, and every `produce_artifact` path lies inside the
character folder.

Before calling `propose_changeset`, ensure every `produce_artifact` path already exists inside
the domaiNN (write the files first), and pass UTF-8 strings directly (never rely on PowerShell
5.1 default encoding). If a file changes after proposing, withdraw or supersede the proposal and
write a new one instead of patching its notes. Dry-run the changeset. When a Series or episode
already uses the character, you may also verify resolution with
`node ~/.agents/skills/nn-conntent/scripts/produce.mjs <episode> --dry-run`. The changeset is
never applied inside this step.

### NN Step: Approve the character proposal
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
kind:: file
at:: library/characters/<name>/
verify:: file:library/characters/*/CHARACTER.md
One character folder: `CHARACTER.md` (frontmatter `name`, `voices`, `default_pose`,
`avatar_model`, `avatar_resolution`, `default_background`, plus the prose and the appearance
block), `Original/`, `avatars/` with the master and the aspect-matched poses, optional
`backgrounds/` and `voice/`. At the series level the same folder lives under
`series/<s>/library/characters/<name>/`.

