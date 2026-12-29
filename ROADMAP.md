# Plane Spotter technology tracker

Start with one open question. Test it against the last working version, keep the examples that failed, and record what changed below. Record aggregate results only. Keep photos, addresses, keys, gift links and raw sensor data out of this file.

| Priority | Area | What we know | Next test and decision |
| --- | --- | --- | --- |
| Next | Distant aircraft | A burst-only adjustment localized 16 of 48 tiny targets versus 15 of 48. It flagged 13 of 54 negatives in both runs. Only one more burst on existing footage passed the localization check. These are candidates, not confirmed models. | Compare the shipping burst and proposed change on new flights with synchronized traffic, time and direction. Hold out whole flights. Count correct models, broad categories, wrong models and retakes separately. Require more correct models without more wrong ones. |
| Next | Plane identification | A helicopter tie can now return a category. Four of 147 image comparisons changed, including one retake. The ranking study used archived images. A radar selection is a clue. | Test clear photos, tiny dots, birds, trees and empty sky with correct, competing and missing tracks. Score guided and unguided separately. Keep the category when models disagree. Reject changes that make the negative controls award cards. |
| Next | Map quality | Startup now waits briefly for a usable view. Family flights favor detail near stops. Cold tiles can still look blurry and physical phone performance remains unmeasured. | Replay the same public airport and park on a phone on Wi-Fi and cellular, cold and warm. Measure time to first clear frame, unreadable passes out of ten and stalls. Try loading the next view earlier. Keep only if clarity improves without slower takeoff or higher peak memory. |
| Field test | Camera and sky guide | A simulated crossing now agrees across views. A tighter lock removed 38 simulated off-center locks. Physical heading drift, lens switching and first-frame delay need a phone. | Compare Safari and an installed shortcut. Try 1x and zoom, an approaching and a crossing plane, then deny motion. Record shutter delay, burst span and angular error. Aim for a burst under 900 ms and a usable camera without guidance. |
| Field test | Radar reliability | The public app uses one feed. Stale positions, quota errors and a quiet sky need different handling. | Replay a valid empty report, delayed contact, rate limit and offline case. Check that a missing plane cannot become a fresh target, retry limits hold and an outage is distinct from zero planes. |
| Measure | Efficiency | The app script is about 203 KB gzipped. A long-route inset used 278 points instead of 4,200. Runtime vision downloads, imagery and phone memory remain separate costs. | Time cold and warm Home, shutter and first result on the same phone. Count network requests after leaving the camera and radar. Investigate any increase in startup bytes, retained tracks or repeated model downloads. |
| Every release | Security and privacy | Albums live in this browser. Anyone with a pass can read the nickname. Family stops need a separate key. Address lookup and map requests cross a network boundary. | Check the public output for private files, test bad keys and crossed albums, and inspect outbound requests with synthetic data. Require zero raw photos, exact capture locations or private keys sent by the capture flow. Review dependencies before adopting updates. |
| Every release | Existing gifts | One app serves all gift links. Old passes depend on stable codes, palette slots, route labels and storage keys. | Run the compatibility fixtures, check the maker if installed and open one old pass after deployment. Verify the same album, a single welcome, a replayable flight and a working QR code. Keep the published path stable. |
| Before selling | Commercial use | The current demo has external radar, map, model and image dependencies. There is no paid edition approval in this project. | Review usage rights and costs for each provider, the parent handoff and child privacy before charging. Identify a substitute for each unavailable dependency and test offline fallbacks. |

## Decision log

- A new 18-sequence evaluation localized aircraft on four of five frames in 2 of 8 clips, previously 1 of 8. One bird clip still had a repeated candidate. Next collection should pair camera, direction and independently recorded tracks. Treat these 18 sequences as development data.
- The delivery rehearsal used three AI pilots, fictional cartoon references, four public pins and a clean first launch. On a real iPhone check the QR at actual print size, the saved Home Screen icon, sound after a tap, camera restart and permission prompts. No phones were connected for this review.
- See [gift review](GIFT-REVIEW.md) for distribution and attribution checks.

[First product sprint results](SPRINT.md) · Twelve checks, three fictional pilots and remaining field questions.

- **Distant images** · The earlier comparison used multiple sizes of held-out images. The 40-window motion exercise reused two flights with simulated phone angles. Neither establishes real-world identification accuracy. Collect independent public-airport cases before adjusting the confidence threshold again.
- **Maps** · Keep one repeatable public route for comparisons. Never use family addresses as performance fixtures.
- **Updates** · Keep engineering checks outside the child app. No family inventory or analytics is needed to update the shared app.

For each experiment append the date, version, area, change, sample size, before and after counts, decision and next question. Update the corresponding row. Link a regression test when a bug is fixed.
