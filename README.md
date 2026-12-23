# CR30 Pipette

An eyedropper for real life. Press a CHNSpec CR30 colorimeter against an object and read its color as hex, RGB, HSL, Lab or LCh.

**Open it:** https://guysie.github.io/cr30-pipette/

- **iPhone and iPad:** open the link in the [Bluefy](https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055) browser. Safari does not support Web Bluetooth.
- **Computer:** use Chrome or Edge, over Bluetooth or USB.

Measured colors are stored only in your browser.

## Status

Tested against replies recorded from a real CR30. Not yet confirmed on a device in Bluefy. Reading a color with the CR30's own button is experimental.

## Layout

The device and color code are separate from the page, so they can be ported to a native iOS app.

| Path | Contents | In a native app |
|---|---|---|
| `js/cr30.js` | CR30 commands over Bluetooth and USB | Port to Core Bluetooth |
| `js/color.js` | Spectrum to Lab and sRGB, color difference | Port to Swift |
| `js/app.js`, `index.html` | The page | Replace with SwiftUI |
| `spec/weights.json` | Conversion weights for D65, D50 and A, at 2° and 10° | Use as is |
| `spec/cr30-frames.json` | Requests and replies recorded from a CR30 | Use as tests |
| `spec/color-vectors.json` | Spectra with expected hex, Lab and color difference | Use as tests |

There is no build step. The [CR30 protocol notes](https://github.com/OpenDisplay/epaper-colorcal/blob/main/docs/cr30-protocol.md) describe every command.

## Credits

itohio [reverse-engineered the USB protocol](https://itohi.com/colorimetry/reverse-engineering-cr30/). OpenDisplay's [epaper-colorcal](https://github.com/OpenDisplay/epaper-colorcal) documented the Bluetooth protocol and recorded the frames in `spec/cr30-frames.json` (MIT, see `spec/cr30-frames.LICENSE`).

This project is not affiliated with CHNSpec.
