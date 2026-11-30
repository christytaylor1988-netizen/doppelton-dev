# DOPPELTON — LIE020

Development edition V0.2. [Play the instrument](https://christytaylor1988-netizen.github.io/doppelton-dev/).

Three pages: channels, combined master effects, and Development Options. The two performance pages fit the available viewport. Their contextual controls do not enable, disable or reset the audio processors. All six master effects are immediately available and can run together; zero amount is neutral.

Development Options retain Helvetica and save locally: strips/rows, waveform placement, two/three controls per row, section order within each page, dial sizes, spacing, colours (including three waveform colours), fonts, scope modes and secondary-control visibility. Large size settings are capped by the available workspace. The default hides secondary controls and maximises the four core dials.

The existing two-channel audio engine, pitch behaviour, reverse, mute, six effects, three-second source capture and destructive trim, local sample library, three-minute mix capture, and one-second playback fades are retained. No new effects. No changes to the stable instrument or Render.

## Run locally

Double-click START.command on a Mac with Python 3, or run `python3 preview.py`. Use localhost or HTTPS for microphone access. `python3 build.py` generates the self-contained index.html; no external runtime dependencies or sample downloads are needed.

With Node.js, `npm test` runs focused regression checks; `npm run stress` renders five minutes of extreme combined processing and checks a complete three-minute stereo recording. See VALIDATION.txt for current results and limitations.

Samples and mixes stay in this browser on this device. DOWNLOAD WAV gives a portable backup. Appearance resets do not change the composition. Development storage is independent of the stable instrument, and existing V0.1 development sounds remain available.

The repository and preview are publicly accessible; noindex/nofollow is included, but is not access control. This preview is not linked from the main website. Sample provenance remains in SAMPLE-LICENSES.txt and SAMPLE-MANIFEST.json.

Physical iPhone/Safari, touch hardware, interruptions and subjective sound quality require device testing. Extreme pitch shifts and tiny loops can produce texture; active master pitch retains its existing latency. Very short viewports necessarily limit dial diameter.
