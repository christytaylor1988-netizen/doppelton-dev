# V0.3.5 verification

Continued V0.3.4 (published fcf8e09; identical recovered local tree aaf7c05). Existing looping/effects engine retained. Stable christytaylor.co.uk and other projects were not edited.

- Full existing/new test run: 18 test files passed. The subsequent browser-take test also passed (19 test files now present).
- Focused BRUCK suite rerun after final timeline changes: 7 files passed; browser take subsequently validated separately.
- Exact mono note/silence render equality, portable .bruck roundtrip, unquantised onset/end frames, poly overlap/headroom, voice limits and HOLD/TAP/TOGGLE checked.
- Repeat-instance splitting preserves exact stereo PCM, drift, taper, direction, decay, gaps and persistent identity. Reordering within/between repeat groups tested.
- Real Chrome UI: restore previous session; assign A/B; hold/release; simultaneous toggle notes; record mono/poly; convert to timeline; export WAV/project; save; reload; text-entry exclusion; stop notes on page change. No console errors observed.
- 375 × 640 responsive viewport: independently dragged both boundaries; opposite edge remained fixed (end 976.875 ms stayed fixed while start moved to 315.125 ms). No workspace horizontal overflow (355/355 px). Bottom navigation remains accessible. This is browser viewport testing, not a physical iPhone.
- Desktop: source and timeline/performance columns, contextual editing, coloured pads and timeline; performance workspace remains alongside source while scrolling.
- Existing five-minute offline four-channel stress passed with finite bounded PCM, peak approximately 0.752 and exact recorded-mix PCM. Heavy simultaneous effects exceeded a nominal 128-frame callback budget in some Node measurements; this pre-existing engine limit is not resolved or presented as physical-device real-time certification.

Unverified: physical iPhone/Safari multitouch and sustained real-time load, physical microphone/permission prompts in this update, subjective listening quality, and abrupt power/tab termination during an unfinished performance. Existing microphone workflow was preserved; automated capture tests passed.
