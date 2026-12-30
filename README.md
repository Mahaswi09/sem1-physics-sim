# Rack-and-Pinion Scissor Jack: 3D Simulation

An interactive 3D simulation of our two-stage scissor jack, based on the cardboard prototype built by Team SHAM.

**Live demo:** https://mahaswi09.github.io/sem1-physics-sim/

## How it works
Turn the pinion → the rack slides → the arm ends move closer → the arms get steeper → the platform rises.

## Features
- Adjustable arm angle (20° to 55°) and load (0 to 100 kg, theoretical)
- Raise, lower and step-by-step pinion controls
- Exploded view, cross-section and clickable parts
- Live height, rack travel and hand force
- Editable dimensions and efficiency

## Key formulas
| Quantity | Formula |
|---|---|
| Height between pivots | H = 2L sin θ |
| Rack travel | s = L (cos θ₀ − cos θ) |
| Rack force | F = 2W cot θ |
| Hand force at pinion rim | F / η |

L = arm length, θ = arm angle, θ₀ = starting angle, η = efficiency, W = load + platform + half the arms and rods, as a weight.

## Built with
HTML, CSS, React and Three.js, with AI assistance (Claude).

## Run it yourself
Open the folder in VS Code and start it with Live Server. An internet connection is needed.

## Limitations
Dimensions are estimates and results are calculated, not measured. The model assumes rigid parts and no gear slip, and does not check strength. The mechanism is not self-locking.
