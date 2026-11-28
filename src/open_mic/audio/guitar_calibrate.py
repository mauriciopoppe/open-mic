"""Build a calibrated HSS Strat spectral rig profile from user recordings."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import librosa
import numpy as np

from open_mic.audio.guitar_analyze import (
    PICKUP_LABELS,
    RIG_BAND_CENTERS,
    extract_third_octave_profile,
)

DEFAULT_ORDER = ("pos5", "pos4", "pos3", "pos2", "pos1")


def _parse_take(spec: str) -> tuple[float, Path]:
    if "=" not in spec:
        raise ValueError(f"Expected --take TONE=PATH (e.g. 10=path/to/file.m4a), got: {spec!r}")
    tone_str, path_str = spec.split("=", 1)
    tone = float(tone_str.strip())
    if not (0.0 <= tone <= 10.0):
        raise ValueError(f"Tone value must be between 0 and 10, got: {tone}")
    path = Path(path_str.strip())
    if not path.is_file():
        raise FileNotFoundError(f"Calibration audio file not found: {path}")
    return tone, path


def calibrate_rig_from_arrays(
    takes: dict[float, tuple[np.ndarray, int]],
    *,
    bpm: float = 100.0,
    beats_per_bar: int = 4,
    bars_per_strum: float = 2.0,
    chords: int = 4,
    order: tuple[str, ...] = DEFAULT_ORDER,
    layout: str = "chord-major",
    window_sec: float = 2.0,
) -> dict[str, Any]:
    """Slice multi-pickup calibration takes on a tempo grid and build a rig profile."""
    if not takes:
        raise ValueError("At least one calibration take is required.")
    if layout not in {"chord-major", "pickup-major"}:
        raise ValueError(f"Unsupported layout: {layout!r}")

    bar_sec = (60.0 / bpm) * float(beats_per_bar)
    strum_sec = bar_sec * float(bars_per_strum)
    slice_sec = min(window_sec, max(0.5, strum_sec - 0.3))
    num_pickups = len(order)

    pickups: dict[str, dict[str, Any]] = {
        pid: {
            "label": PICKUP_LABELS.get(pid, pid),
            "profiles": {},
            "rmsDbfs": {},
        }
        for pid in order
    }

    sorted_tones = sorted(takes.keys())
    for tone in sorted_tones:
        samples, sr = takes[tone]
        mono = np.asarray(samples, dtype=np.float32)
        if mono.ndim > 1:
            mono = np.mean(mono, axis=0)
        tone_key = f"{tone:.1f}"

        for p_idx, pid in enumerate(order):
            chunks: list[np.ndarray] = []
            for chord_idx in range(chords):
                if layout == "chord-major":
                    slot = chord_idx * num_pickups + p_idx
                else:
                    slot = p_idx * chords + chord_idx
                start_idx = int(round(slot * strum_sec * sr))
                end_idx = int(round((slot * strum_sec + slice_sec) * sr))
                if start_idx >= len(mono):
                    continue
                seg = mono[start_idx : min(len(mono), end_idx)]
                if len(seg) >= 512:
                    chunks.append(seg)
            if not chunks:
                raise ValueError(f"No audio found for {pid} at tone {tone_key}")
            combined = np.concatenate(chunks)
            profile, rms_dbfs = extract_third_octave_profile(combined, sr)
            pickups[pid]["profiles"][tone_key] = profile
            pickups[pid]["rmsDbfs"][tone_key] = rms_dbfs

    max_tone_key = f"{sorted_tones[-1]:.1f}"
    baseline_matrix = np.array([pickups[pid]["profiles"][max_tone_key] for pid in order], dtype=np.float64)
    baseline_tilt = [round(float(v), 2) for v in np.mean(baseline_matrix, axis=0)]

    return {
        "version": 1,
        "centersHz": list(RIG_BAND_CENTERS),
        "tones": sorted_tones,
        "grid": {
            "bpm": bpm,
            "beatsPerBar": beats_per_bar,
            "barsPerStrum": bars_per_strum,
            "chords": chords,
            "order": list(order),
            "layout": layout,
        },
        "rigBaselineTiltDb": baseline_tilt,
        "pickups": pickups,
    }


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Calibrate an HSS guitar rig profile from tempo-synced pickup recordings."
    )
    parser.add_argument(
        "--take",
        action="append",
        required=True,
        help="Tone=path pair (repeatable), e.g. --take 10='workspace/recordings/Calibration Tone 10.m4a'",
    )
    parser.add_argument("--bpm", type=float, default=100.0, help="Recording tempo in BPM (default: 100)")
    parser.add_argument("--beats-per-bar", type=int, default=4, help="Beats per bar (default: 4)")
    parser.add_argument("--bars-per-strum", type=float, default=2.0, help="Bars per strum (default: 2)")
    parser.add_argument("--chords", type=int, default=4, help="Number of chords played per pickup (default: 4)")
    parser.add_argument(
        "--order",
        default=",".join(DEFAULT_ORDER),
        help="Comma-separated pickup order (default: pos5,pos4,pos3,pos2,pos1)",
    )
    parser.add_argument(
        "--layout",
        choices=("chord-major", "pickup-major"),
        default="chord-major",
        help="chord-major: each chord cycles all pickups; pickup-major: each pickup cycles all chords",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("workspace/models/hss-rig.json"),
        help="Output JSON path for the rig profile (default: workspace/models/hss-rig.json)",
    )
    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()

    order = tuple(p.strip() for p in args.order.split(",") if p.strip())
    takes: dict[float, tuple[np.ndarray, int]] = {}
    for spec in args.take:
        tone, path = _parse_take(spec)
        samples, sr = librosa.load(str(path), sr=44100, mono=True)
        takes[tone] = (samples, int(sr))

    rig = calibrate_rig_from_arrays(
        takes,
        bpm=args.bpm,
        beats_per_bar=args.beats_per_bar,
        bars_per_strum=args.bars_per_strum,
        chords=args.chords,
        order=order,
        layout=args.layout,
    )

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(rig, indent=2) + "\n")
    print(f"Saved calibrated rig profile to {args.output}")
    print(f"Tones calibrated: {', '.join(f'{t:.1f}' for t in rig['tones'])}")
    max_key = f"{rig['tones'][-1]:.1f}"
    for pid in order:
        entry = rig["pickups"][pid]
        rms = entry["rmsDbfs"][max_key]
        print(f"  {entry['label']:<28} | Tone {max_key} active RMS: {rms:5.1f} dBFS")


if __name__ == "__main__":
    main()
