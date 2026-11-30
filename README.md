# DOPPELTON — LIE020

Experimental development edition V0.3. [Open the instrument](https://christytaylor1988-netizen.github.io/doppelton-dev/).

Five workspaces: original loops I/II; master effects and BOUNCE; bounced loops III/IV; four-channel mixer; Development Options. Performance pages use a fixed viewport. Drag bare workspace horizontally or use the five bottom symbols to change pages. Dial, slider and waveform gestures do not change pages.

I/II pass through the seven master effects. A bounce captures that stereo sound internally for up to five seconds; trim and explicitly USE it in III/IV. A replacement requires REPLACE III + IV in review. The original source and controls are retained, and UNDO restores the previous state. III/IV bypass the master effects because those effects are already captured. Overall volume applies once, after both buses. MUTE I + II is a reversible group gate independent of individual mutes and levels. At most four source readers and one master processor exist.

PITCH FOLLOW OFF preserves pitch when changing speed; ON behaves like tape. SPEED and LENGTH are the only channel dials. Master effects are always available: PITCH, ECHO, REVERB, WOOZE, ENVELOPE FILTER, THE CHOPPER and GAIN. Zero amount is transparent. Hidden controls and page changes never disable processing. Chopper variation I is smooth tremolo; II–IV retain their rhythms. GAIN adds compensated saturation; WOOZE combines independent slow stereo movements; the envelope filter adapts to source level and fast loop articulation.

Microphone: permission and preparation first, optional four-beat count-in, GO, ambient-relative sound detection with 60ms post-GO pre-roll, up to five seconds, then dry review. CANCEL is always available while waiting. SAVE and USE crop the actual buffer; unused audio disappears from the active waveforms. Named samples and three-minute stereo mix recordings remain in this browser on this device; DOWNLOAD WAV provides a portable copy. Private recordings are never uploaded.

Development Options retain Helvetica. Appearance, section order, layouts, dial/slider style, scope modes and height, colours, seven FX ring colours, waveform colours, fonts, dial size and secondary-control visibility are saved locally. Controls clamp to available space. Appearance resets do not alter the composition. Existing development recordings are retained; the stable website has separate storage and is unchanged.

## Mac preview and recovery

Double-click START.command with Python 3 installed, or run `python3 preview.py`. Localhost and HTTPS support microphones. No external samples or runtime dependencies are fetched. `python3 build.py` regenerates the self-contained index.html from the existing modules.

`npm test` runs regression tests; `npm run stress` renders five minutes and verifies a complete three-minute mix against the output PCM. The stress WAV is written to the system temporary directory. See VALIDATION.txt for evidence and limitations. Checkpoint ZIPs contain source, SHA-256 manifests and RECOVERY.bundle; `git clone RECOVERY.bundle recovered` restores history.

The repository and preview are public. noindex/nofollow and robots.txt discourage indexing but are not access control. No links are added to the main website. Sample provenance is retained in SAMPLE-LICENSES.txt and SAMPLE-MANIFEST.json.

Physical iPhone/Safari, real microphone acoustics, OS interruptions and subjective listening quality remain unverified. Extreme pitch/time stretching and tiny loops can produce texture. Master pitch retains its existing latency. Large settings necessarily shrink to fit small viewports. No GLIDE or manual extra-loop creation is present.
