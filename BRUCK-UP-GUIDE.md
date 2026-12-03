# BRUCK UP — DOPPELTON V0.3.4

1. Choose LIBRARY, RECORD, IMPORT, or USE CHANNEL. Selecting a source is silent. Original audio remains available throughout the project. The small overview covers the whole source; the larger waveform shows the current magnified area.
2. Choose a duration, drag the WINDOW to an interesting sound, then SELECT. Drag its start/end handles to refine it. START, END and LENGTH also accept milliseconds. ZERO SNAP is optional. FREEHAND draws a selection; PAN moves the view without changing it.
3. Pinch to zoom, use + / −, or SELECTION to fit your fragment. FULL shows the whole source; the arrow buttons pan. HEIGHT changes only visual gain. At extreme zoom the display shows individual PCM samples. On a keyboard, handle arrows move 1 ms; Shift+arrow moves one sample.
4. REPEAT gives the number of copies. STRETCH changes duration while approximately preserving pitch; SPEED changes duration and pitch together. GAP inserts silence between repeats; BREAK inserts silence after the group. Both default to zero. REVERSE reverses the source fragment. EDGE adds an optional 0–2 ms edge fade, without changing duration; zero preserves exact hard cuts.
5. ADD FRAGMENT builds a sequence. Choose other regions of the same source and keep adding. EDIT updates an existing group; INSERT puts the next fragment or explicit silence before it. COPY, arrows and DELETE edit the order. UNDO / REDO restore construction edits.
6. Name and SAVE SEQUENCE for reuse. NEW starts another sequence; DUPLICATE SEQUENCE makes an independent copy. LOAD SEQUENCE adds a saved sequence, with its original sources, to the current project.
7. ADD SEQUENCE places the current sequence into the composition. Expand a block for repeats, break, ordering and removal. Reused blocks share their sequence: EDIT SEQUENCE changes all its occurrences. MAKE INDEPENDENT separates one occurrence. COPY duplicates an arrangement block.
8. AUDITION FRAGMENT, PLAY SEQUENCE and PLAY COMPOSITION render and play their corresponding material. LOOP repeats that preview. STOP stays available while scrolling. Editing is silent and never required to trigger playback. Edits made during playback take effect on the next PLAY; the playing render remains stable.
9. Select the output target and BOUNCE TO any single channel, either pair or ALL FOUR. Occupied destinations require CONFIRM REPLACE. The existing DOPPELTON UNDO restores replaced channels. A pair starts at 50% per channel; all four start at 25%. The editable BRUCK UP project stays intact. Normal PLAY returns control to the performance instrument.
10. Name and SAVE the whole composition. OPEN restores a saved project; RECOVER LAST SESSION offers the latest automatic save. DOWNLOAD PROJECT exports a portable .bruck file containing all original audio and edits. OPEN FILE imports it. EXPORT WAV makes a 24-bit stereo audio render. Local saves belong to this browser/device; keep a downloaded copy for independent recovery.

## Optional transforms

ADVANCED is collapsed initially. DRIFT moves the source start by the specified milliseconds on each repeat, stopping at source boundaries. DECAY reduces each successive copy by the selected fraction. ALTERNATE REVERSE flips every other repetition. TAPER changes duration progressively: −0.5 finishes at half length, +1 at double length. Originals remain unchanged; these are construction operations, not new live effects.

## Included studies

Open BRUCK-EXAMPLES.bruck through OPEN FILE. Its one-second source is an original synthesized stereo chime texture, created for these demonstrations, with no third-party recording.

- A — EXACT 530 ms: 30 ms × 4 + 50 ms × 5 + 20 ms × 8. No gaps, breaks, fades or timing grid. The matching WAV has exactly 25,440 frames at 48 kHz.
- B — STRETCH AND SPACE: pitch-preserving stretch, reverse tape speed and deliberate gaps/breaks.
- C — DRIFT AND DECAY: source drift, alternating direction, progressively shorter fragments and falling level.

The composition arranges A, B, C, then A again. All three sequences and every group remain editable. BRUCK-EXAMPLE-A/B/C.wav are the corresponding audio exports.

## Practical limits

Each offline render is limited to three minutes or 20,000 audio/silence events. A project holds up to 64 sequences, 256 groups per sequence, 256 arrangement blocks and 64 MB of original stereo PCM. One render runs at a time; the worker keeps the interface responsive. The live instrument retains its existing 5 ms minimum loop, so repeat a smaller fragment before bouncing it. Imports retain the existing 30-second/20 MB limit; microphone recording retains its five-second limit and recording review.

Time stretching very short material cannot recover musical information that is absent. Extreme ratios and fragments shorter than a few pitch periods can sound textured, smeared or synthetic. Hard cuts can deliberately click when endpoints differ; zero snapping or a small EDGE value can soften them. There is no implicit fade, gap or tempo grid. Audio is rendered at 48 kHz with integer frame boundaries; other-rate originals are retained and resampled for output. Waveform thumbnails show the source group, not an extra effects render.

Physical iPhone/Safari performance, microphone acoustics and subjective musical quality have not been verified. Tests and measured limitations are in VALIDATION.txt.
