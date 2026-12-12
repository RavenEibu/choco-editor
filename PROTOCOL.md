# M-VAVE Chocolate: SysEx protocol and memory map

Obtained by reverse engineering (capturing the traffic of the maker’s app) and verified on a Chocolate with firmware 031
(USB `4353:4b4d`, “SINCO”). Based on the `chocolate-cli` project. Everything here is unofficial and may change with firmware.

## Message

    F0 00 32 | type | c | n 00 00 02 | addr(4) | len<<4 (4) | payload | F7

| Field | Values |
|---|---|
| type | `0D` read request and its answer; `09` write; `01` write confirmation; `45` identification |
| c, n | `V = 8 + number of data bytes`; `c = 0x01 \| (V & 0xF) << 3`, `n = V >> 4`. A read request is `41 00` |
| addr, len<<4 | 28-bit integers as 4 bytes of 7 bits, little endian |
| payload | data + 1 checksum byte, packed as a continuous 7-bit stream, least significant bit first |

    checksum = (0xFB - sum(addr as 4 LE bytes) - sum(len as 4 LE bytes) - sum(data)) & 0xFF

- Write confirmation: `F0 00 32 01 08 00 00 00 00 7F 01 F7`.
- Identification: request `F0 00 32 45 00 00 00 40 7F F7`. The answer carries, in a 7-bit stream, a text such as `FootCtrl_031`
  (`model_firmware`). The Chocolate and the Chocolate Plus share the same USB identity, so this is the only way to tell them apart.
- Memory is read in blocks of up to 1009 bytes. Writes are one byte (settings) or a whole record.
- Each flash page is 256 bytes. A write that covers a whole aligned page without partially touching it is not erased first on the
  Plus and ends up as `old AND new` after a power cycle. The workaround used here: no write crosses a page boundary or covers a whole
  page, and the first byte of a page goes in its own 1-byte write.

## Chocolate memory (1858 bytes)

| Address | Content |
|---|---|
| 0 | Global mode (see below) |
| 1 | Custom control: MIDI channel − 1 |
| 2, 4, 6, 8 | Custom control: CC of buttons A, B, C, D |
| 10 | Custom control: CC of the expression pedal |
| 3, 5, 7, 9, 11 | Unknown (possibly the “visual behavior” switch of each button) |
| 12 | Jack interface: `0` = expression pedal, `1` = TRS-MIDI |
| 13 + 161·n | Button record n (A=0 … D=3) |
| 657 | Unknown; then the external pedal list: 16 rows of 5 bytes from 658 |
| 818–1841 | Unmapped (not touched) |
| 1842, 1846, 1850, 1854 | Custom keyboard mode: key of A, B, C, D |

### Global mode (byte 0)

| No. | Mode |
|---|---|
| 0 | Program change A |
| 1 | Program change B |
| 2 | Touch screen (Android) |
| 3 | Keyboard A |
| 4 | Keyboard B |
| 5 | MultiMedia keyboard |
| 6 | Manufacturer control |
| 7 | Custom control |
| 8 | Video Mode |
| 9 | Advanced custom mode |
| 10 | Custom keyboard mode |
| 11 | Program change C |

Changing the mode does not erase the buttons of Advanced custom mode.

### Button record (161 bytes)

| Offset | Content |
|---|---|
| 0 | Working mode: `0` single step, `2` press/release, `4` short/long |
| 1–80 | List 1 (short / pressed): 16 slots of 5 bytes |
| 81–160 | List 2 (long / released): 16 slots of 5 bytes |

Slot (5 bytes): `[active (1/0), channel − 1, type, DATA1, DATA2]`. Type `0` = Program Change, `1` = Control Change. The list is compact:
removing a message moves the next ones up and zeroes the last slot.

External pedal row: `[active, channel − 1, CC, LOOSE value, STEP-ON value]`, up to 16 rows.

### Custom keyboard keys

One byte per button: `A`=0 … `Z`=25, then `↑`=26, `↓`=27, `←`=28, `→`=29, `Page Up`=30, `Page Down`=31, `Space`=32, `Enter`=33.
Confirmed on a real pedal: Z=25, ↑=26, Space=32, Enter=33. The others follow the order of the maker’s app and are assumed.

## Chocolate Plus (23646 bytes): short summary

Global mode at byte 0 (`3` = Advanced custom mode), interface at 1, external codes at 13–92, button records of 417 bytes starting at
`93 + 417·(4·(group − 1) + button)` (8 groups), group count − 1 at 23639, current group − 1 at 23640, polarity reversal at 23642.
Not tested by this project on real hardware.

## Still unknown

- What buttons E (A+B) and F (C+D) do in the keyboard, media and touch modes.
- The meaning of bytes 3, 5, 7, 9 and 11, and of the unmapped area 818–1841.
- The exact codes of computer keys other than Z, ↑, Space and Enter.
- The values used by “Manufacturer control”.
- Firmware updates go through the maker’s own Bluetooth app (not reverse engineered here).
