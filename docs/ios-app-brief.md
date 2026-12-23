# iOS app brief

Handoff from the session that built the web page (2026-12-23). The owner is Guy. He wants a very cool but simple native iOS app, built with Claude Code on his Mac.

## The app

A real-life version of the Photoshop eyedropper. Version 1 is one screen:

- The whole screen is the last picked color, with the hex code in large type and RGB below it.
- Pressing the CR30's own button picks a color. The screen changes and the phone gives a haptic tap.
- Tapping the hex or RGB code copies it. He then types or pastes it into other tools.
- Swiping up shows recent picks. Tapping one shows it again.
- There is no connect button. The app finds the CR30 whenever it wakes up and reconnects by itself.

Not in version 1: spectrum graph, comparison, color libraries, import, export, accounts, sync.

## What is proven

Tested on Guy's iPhone with his CR30 (s/n CM454M1246, software V11.3.0.0.20231219), using the web page in the Bluefy browser:

- Connecting over Bluetooth LE, triggering a scan and reading the spectrum all work.
- A press of the CR30's own button reaches the phone, and the page can fetch that scan.

Not yet confirmed:

- Averaging after a button press. The page takes extra scans by command after the press. Guy reported hearing only one beep, and we did not find out whether the extra scans ran silently or not at all.
- Whether the CR30 beeps for scans triggered over Bluetooth.
- Which of two fixes made Bluefy connect: full 128-bit UUIDs, or falling back from write-without-response to write-with-response. Check the characteristic's properties and use a write type it supports.

## What to reuse

| File | Use |
|---|---|
| `js/cr30.js` | Reference for the Bluetooth commands. Port the `Ble` class to Core Bluetooth. Ignore `Usb`. |
| `js/color.js` | Reference for spectrum to XYZ, Lab, sRGB, hex, and CIEDE2000. Port to Swift. |
| `spec/weights.json` | Bundle as is. Keys such as `D65/2` hold `w` (31 rows of XYZ weights, one per band, 400 to 700 nm) and `wp` (white point). |
| `spec/cr30-frames.json` | Requests and replies recorded from a real CR30. Use as test fixtures. |
| `spec/color-vectors.json` | Spectra with expected hex, Lab and color differences. The port must match: Lab within 0.001, hex exactly. |

The full protocol is documented at https://github.com/OpenDisplay/epaper-colorcal/blob/main/docs/cr30-protocol.md. Summary for Bluetooth:

- Service `FFE0`, characteristic `FFE1` (write and notify). Subscribe, then wait about 0.5 s.
- Before every command, write a single byte `0x01`, then the frame.
- Frame: `BB, op, params..., FF, checksum`, where the checksum is the low byte of the sum of all preceding bytes.
- Device info: `BB 12 01 00 00 00 00 00 FF cs`, 200-byte reply. The serial number is ASCII at offset 67.
- Scan: `BB 01 00 n0 n1 n2 n3 00 FF cs` with a random 4-byte nonce, 10-byte reply, byte 3 is the status (0 is OK).
- Fetch the last scan: `BB 02 10 00 00 00 00 00 FF cs`, 200-byte reply. Byte 3 must be 0 and byte 7 must be 31. Then 31 little-endian float32 values from offset 8: reflectance in percent.
- Replies can arrive split over several notifications. Collect until the expected length, then check the checksum and the op byte.
- The first command after connecting is sometimes ignored. Retry once.
- Button press: the CR30 sends unrequested bytes on `FFE1`. The page waits 400 ms, then sends the fetch command to get the scan the button made.

## Suggested structure

- `ios/CR30Kit`: a Swift package with the frame encoding and decoding, the color math and the tests. No UI. It should pass `swift test` without a device.
- `ios/` app target: SwiftUI, with a Core Bluetooth transport and a simulated CR30 that replays the recorded frames, for previews, the simulator and UI tests. The simulator has no Bluetooth.
- Add `NSBluetoothAlwaysUsageDescription` to Info.plist, or the app crashes on first Bluetooth use.

## Design notes

- Reconnecting: save the peripheral's identifier, retrieve it at launch and call connect. A pending connect does not time out, so it completes when the CR30 wakes. For first use, scan for service `FFE0` and fall back to names starting with `CM`. The CR30 turns itself off when idle, so disconnects are normal and should not show as errors.
- Color on screen: the hex code is sRGB under D65/2°, clamped to the sRGB range. Consider showing the swatch in Display P3 when the color is outside sRGB.
- Store the 31-value spectrum with every pick, so values can be recalculated later.
- A flat white sheet of paper measures as light gray (about `#eaeaea`). That is correct. A "set as white" option is a possible later feature.
- A seating error (tilted or off-center) gives a reading that is too dark. If averaging is used, show a warning when the scans differ by more than ΔE00 1.

## What Guy has to do himself

- Sign in to Xcode with his Apple Account and pick a signing team.
- Turn on Developer Mode on the iPhone, connect it by cable and run the app.
- Test with the real CR30. Nothing here can do that for him.

A free Apple Account is enough to start; installs then expire after 7 days. He may join the Apple Developer Program later for TestFlight or the App Store.

## First steps

1. Check the Xcode version with `xcodebuild -version` and the iOS version on his phone.
2. Build `CR30Kit` and make the tests pass against the `spec` files.
3. Build the one-screen app with the simulated CR30.
4. Add Core Bluetooth, then ask Guy to run it on his phone.
5. Settle the open question about averaging after a button press.
