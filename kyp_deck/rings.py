"""Draws the ring images: a soft glowing band whose brightness sweeps round, so rotation is visible."""
import numpy as np
from PIL import Image
def ring(name, rgb, hi, width, n=1100, turns=1):
    y, x = np.mgrid[0:n, 0:n]; c = (n - 1) / 2
    r = np.hypot(x - c, y - c) / c; th = (np.arctan2(y - c, x - c) / (2 * np.pi) * turns) % 1
    sweep = 0.10 + 0.90 * (0.5 - 0.5 * np.cos(2 * np.pi * th)) ** 1.6
    d = np.abs(r - 0.84)
    band = np.clip((width - d) / 0.006 + .5, 0, 1); glow = np.exp(-(d / 0.055) ** 2) * 0.30 * (r < 1)
    edge = np.exp(-((r - 0.84 - width * .55) / (width * .5 + .003)) ** 2)
    a = np.maximum(band * .85, glow) * sweep * np.clip((1 - r) / .03, 0, 1)
    col = np.array(rgb) + (np.array(hi) - np.array(rgb)) * (edge * band)[..., None]
    Image.fromarray(np.dstack([col, a * 255]).clip(0, 255).astype('uint8'), 'RGBA').save(name, optimize=True)
ring('ring_blue.png', (30, 110, 255), (150, 200, 255), .050)
ring('ring_yellow.png', (255, 190, 30), (255, 236, 160), .045)
ring('ring_thin.png', (90, 165, 255), (200, 225, 255), .010, n=800)
