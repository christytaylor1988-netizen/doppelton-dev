# BRUCK UP — V0.3.5

1. Choose a source from LIBRARY, RECORD, IMPORT or a DOPPELTON channel.
2. Drag either thin boundary, or drag inside the selected sound to move it. The opposite boundary stays anchored. Choose a duration, then PLAY to check it.
3. Set REPEAT, STRETCH, SPEED or REVERSE; ADD FRAGMENT retains your waveform view. Each repeated instance has its own coloured timeline block.
4. Select a block for EDIT, COPY, DELETE, INSERT or movement. Drag a block horizontally to reorder it. + SILENCE adds a deliberate gap; select it and EDIT to resize. Use timeline arrows, scrolling and zoom for longer sequences.
5. Select a sound block → ASSIGN KEY → press a letter, or tap a letter on screen. Coloured pads also work with a mouse or touchscreen. Reassign/remove an existing key beneath the pads; replacing an occupied key asks explicitly.
6. HOLD loops while held. TAP plays once. TOGGLE starts/stops on successive presses. MONO switches to the newest sound; POLY allows four simultaneous sounds. A fifth replaces the oldest with a short release. Typing in fields does not play notes.
7. PERFORMANCE RECORD captures your actual audio-clock timing. STOP creates a new sequence. MONO becomes editable note and silence blocks; POLY becomes one stereo block preserving overlaps. Original sources, event timings and assignments remain in the project. PLAY replays the latest take. Use SEQUENCE LOOP to repeat it.
8. NEW / SAVE / OPEN manages named sequences. ADD SEQUENCE places the current sequence in COMPOSITION. OUTPUT saves/opens/downloads the complete project, exports 24-bit stereo WAV or bounces to any existing DOPPELTON destination. Replacement requires confirmation; DOPPELTON UNDO restores replaced loops.

Sessions recover automatically on this device. Download a .bruck project for an independent, editable copy. Device storage is not a backup against clearing browser data.

## Practical limits

- A live take is limited to 60 seconds or 120 note events; it stops automatically. Existing DOPPELTON mix recording and three-minute sequence rendering are unchanged.
- Four simultaneous POLY voices, 26 letter assignments, 24 MB prepared pad audio, 64 MB project source audio. POLY reserves headroom and is quieter than MONO; no limiter is used to disguise overloaded sums.
- Restored pads prepare their sound on first use. Before a performance recording, assigned sounds are prepared first; the recording clock starts afterwards. Prepared playback uses native Web Audio nodes, not JavaScript interval timers.
- A brief internal entry/release fade avoids hard note cuts. Live input is scheduled about four milliseconds ahead; device/output latency remains browser dependent. Timing is unquantised, not a claim of zero latency.
- Switching away, hiding the app or losing focus stops live notes and finishes an active take. Save a completed take before closing the browser; an abruptly terminated tab cannot guarantee unfinished-take recovery.
- Very short fragments and extreme stretching can sound textured. Offline stress checks do not establish real-time iPhone performance.

## Included examples

`tests/examples/browser-live-poly.wav` and `browser-live-session.bruck` came from the actual Chrome keyboard workflow, using the bundled HUM source. The project contains both a MONO take and a two-note overlapping POLY take. `mono-unquantised.wav` and `poly-overlap.wav` are deterministic automated examples.
