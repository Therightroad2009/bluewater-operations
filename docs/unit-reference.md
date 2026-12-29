# Unit Reference (0.27.0, 2026-12-29; 0.28.0: without the wing machine guns, 28 parts)

A window with everything that is known about the ship. Alcon named the one of Sea Power as inspiration; drawing, arrangement and behaviour are our own. First version, to be polished with Alcon.

## Use

- Right click on the PES, then Unit Reference. The game goes on behind it. The head moves the window. Esc goes back to the ship as a whole, a second Esc closes it.
- A part under the mouse lights up in the colour of its group, with its name on a line. A click shows its text, numbers and sources. The list on the left does the same for parts that are hard to hit.

## Files

| File | Content |
|---|---|
| `game/ui/reference.js`, `reference.css` | the window; knows nothing about the PES |
| `game/content/vessels/pes/reference.js` | texts, numbers, sources and order of the 28 parts |
| `game/content/vessels/pes/reference.webp`, `reference-mask.js` | the drawing and, for each point of it, which part stands there |
| `tools/unit-reference/` | makes both from the ship's model: `node draw.js` (about 1 minute). Run it after every change of the model. `parts.js` says which pieces belong to which part |

A new ship needs its own three files in its folder. Nothing runs while the window is closed; it is built at the first opening.

## How sure a statement is

- **Confirmed:** by the maker, the navy or the yard. **Reported:** by the specialist press. **Assumed:** seen on drawings or usual for the type, not published for the PES.
- Sources differ on some points, for example the gun in front of the bridge (20 or 30 mm). The note of the part says so.
- Assumed: places of torpedo tubes and decoys behind the shutters, machine guns, navigation radars, sights, laser warning; propellers, rudders and fins are estimates. The surface radar is read from the drawing.
- The published top speed is 26 kn; the game allows up to 28.

## Sources (read in December 2026)

- Ship and contract: Naval News (August 2024, February 2025), Janes (contract for the first PES frigate), Zona Militar (March 2025, May 2026), Infodefensa 4666651, Zona Defensa (C-Guard), Wikipedia (Sigma-class design)
- Weapons: Leonardo 76/62 Super Rapid data sheet, EDR Magazine (DART), Wikipedia (Bofors 40 Mk4, MICA, SSM-700K), Naval News (VL MICA NG, Euronaval 2020), Escribano Sentinel 30 data sheet, Janes (DL-12T), seaforces.org (B515)
- Sensors: Saab (Sea Giraffe 4A, CEROS 200, EOS 500), radartutorial.eu, General Dynamics Mission Systems-Canada (Colombia, HMS-510), Terma (SCANTER 6002), Indra (Rigel)
- Others: Terma (C-Guard), Genasys (LRAD 1950XL), Kongsberg (propellers), MarineLog (Everllence engines)
