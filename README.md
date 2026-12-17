# Lego Hydraulic Press

A PHY 121/122 project for Dr. Dani, by a team of four. A small motor, Lego gears and two syringes make a hydraulic
press. This repository holds the presentation, which is a website.

## How the press works

1. One of two buttons is pressed. Each one sets a direction.
2. An H-bridge of four transistors sends the current through the motor that way.
3. The motor's 3:1 reducer makes its shaft turn slower and harder.
4. A worm turns a 36-tooth gear, one tooth per turn.
5. A 12-tooth gear on the same axle pushes with three times the force of the larger gear's edge.
6. The small gear moves a toothed rack in a straight line.
7. The rack pushes the piston of a 5 ml syringe.
8. The liquid pushes the larger piston of a 50 ml syringe.

## The ideal gain

| Stage | Calculation | Gain |
| --- | --- | --- |
| Motor reducer | 3 : 1 | 3 |
| Worm and 36-tooth gear | 36 teeth ÷ 1 thread | 36 |
| 36-tooth and 12-tooth gears | 18 mm ÷ 6 mm | 3 |
| Two syringes, 12 mm and 29 mm inside | (29 ÷ 12)² | 5.84 |
| **Together** | 3 × 36 × 3 × 5.84 | **≈ 1,892** |

This compares the force of the press with the force the bare motor would give 18 mm from its shaft, the radius of the
36-tooth gear. It leaves out friction, so the real force is smaller.

## Showing it

Open the website, or download the repository and open `index.html`. It needs no internet connection.

| Key | Action |
| --- | --- |
| → or Space | Next slide |
| ← | Previous slide |
| F | Full screen |
| S | Speaker notes, in a second window |
| O | All slides |

Click a photo to enlarge it. On slide 2, hold S1 or S2 to run the press.

## Files

- `index.html`: the slides and speaker notes. The team's names go on the first slide.
- `css/style.css`: the look.
- `js/machine.js`: the moving drawings, which use the real ratios.
- `js/deck.js`: the formulas, buttons and slide settings.
- `resources/`: the lab report on the H-bridge, its schematic and the original photos.
- `vendor/`: [reveal.js](https://revealjs.com) 4.3.1, [KaTeX](https://katex.org) and the fonts Gabarito and Figtree,
  each with its license.
