# DOPPELTON DEV — LIE020

Independent development edition, V0.1, based on DOPPELTON V0.3. The stable instrument and its Render deployment are unchanged.

Play: https://christytaylor1988-netizen.github.io/doppelton-dev/

Open DEVELOPMENT OPTIONS to reorder ten interface sections, adjust dial diameter, typography, outline and spacing, or reveal secondary controls. Changes apply during playback. The menus retain Helvetica. Preferences are saved in this browser independently of the stable edition.

By default, only two channels appear; pan and individual source selectors are hidden. Effects are inserted directly under SPEED and LENGTH. MUTE is a text control. Optional effect rings use complementary accents with at least 3:1 contrast against the chosen background; they can be disabled.

MASTER keeps I, II and I + II side by side at 25% / 25% / 50%, including narrow phones. The first two channels use compact controls and keep playing. Hiding the master preserves its effects. The master toggle is the reorderable Master controls section; the processing strip stays with the channels to retain this relationship.

PLAY and accepted/loaded samples fade in over one second; STOP fades out over one second. The envelope filter now uses relative source dynamics to drive a wider, smoothed sweep. It remains unchanged at zero amount. Existing pitch/time, echo, room, WOOZE, chopper, recording, destructive trim, samples, undo and mix export are retained.

## Local use and source

Double-click START.command on a Mac with Python 3, or run `python3 preview.py`. Open http://127.0.0.1:4328/ . Use HTTP/HTTPS for the microphone, not a file URL. `python3 build.py` rebuilds the self-contained index.html from the included source modules. No JavaScript dependencies or external samples are loaded.

Run `npm test` with Node.js to run the focused checks; `npm run stress` renders five minutes of combined processing and verifies a three-minute final-output recording. The stress test writes a large WAV locally. No microphone audio is included in this repository.

`make_samples.py` regenerates the sample library from original synthesis and the retained CC0 excerpts in source-recordings/. See SAMPLE-LICENSES.txt and SAMPLE-MANIFEST.json for provenance; synthesized source labels describe their character, not field recordings.

## Storage and limitations

Samples and mixes stay in this browser on this device. DEV uses separate storage keys and a separate database; stable saves are not automatically imported. DOWNLOAD WAV provides a portable backup. RESET LAYOUT and RESET APPEARANCE do not reset the composition. Dial diameter is an upper limit: dials fit their available strip width; compact master-focus channels retain their smaller controls.

This repository and Pages preview are public and shareable without authentication. The instrument includes noindex/nofollow. It is not linked from the main website.

Physical iPhone/Safari performance, real finger gestures, audio interruptions and subjective sound quality still need device testing. Active master pitch retains approximately 100 ms latency; extreme pitch and microscopic loops can add texture. The revised envelope detector has automated signal/dynamic checks, not a subjective listening guarantee. Read VALIDATION.txt for test results.
