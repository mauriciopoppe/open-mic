"""DSP spectral and dynamics analysis for isolated guitar stems."""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from typing import Any

import librosa
import numpy as np

BANDS: tuple[tuple[str, str, float, float], ...] = (
    ("sub", "Sub / Rumble", 30.0, 120.0),
    ("mud", "Body / Mud", 120.0, 450.0),
    ("mid", "Mid / Quack", 450.0, 1800.0),
    ("snap", "Snap / Bite", 1800.0, 4500.0),
    ("air", "Cab / Air", 4500.0, 12000.0),
)

PICKUP_LABELS: dict[str, str] = {
    "pos5": "Pos 5 · Neck",
    "pos4": "Pos 4 · Neck + Mid",
    "pos3": "Pos 3 · Middle",
    "pos2": "Pos 2 · Mid + Bridge Split",
    "pos1": "Pos 1 · Bridge Humbucker",
}

RIG_BAND_CENTERS: tuple[int, ...] = (
    80,
    100,
    125,
    160,
    200,
    250,
    315,
    400,
    500,
    630,
    800,
    1000,
    1250,
    1600,
    2000,
    2500,
    3150,
    4000,
    5000,
    6300,
    8000,
)


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _band_power_db(freqs: np.ndarray, power_spectrum: np.ndarray, low_hz: float, high_hz: float) -> float:
    mask = (freqs >= low_hz) & (freqs < high_hz)
    if not np.any(mask):
        return -90.0
    mean_power = float(np.mean(power_spectrum[mask]))
    return 10.0 * math.log10(max(1e-12, mean_power))


def _estimate_tone_knob(rolloff95_hz: float) -> float:
    """Map 95% spectral roll-off (Hz) to an HSS Strat tone knob estimate (1.0 - 10.0)."""
    clamped = _clamp(rolloff95_hz, 1400.0, 8500.0)
    t = (math.log10(clamped) - math.log10(1400.0)) / (math.log10(8500.0) - math.log10(1400.0))
    raw = 1.0 + t * 9.0
    return round(raw * 2.0) / 2.0


# Typical clean electric guitar through a 12" cab naturally slopes down with frequency
# (fundamentals in 120-450 Hz carry ~14-16 dB more power/Hz than 1.8-4.5 kHz harmonics).
GUITAR_REF_TILT_DB: dict[str, float] = {
    "sub": -2.0,
    "mud": 15.0,
    "mid": 6.5,
    "snap": -2.0,
    "air": -17.5,
}


def _estimate_pickup(
    rel_bands: dict[str, float],
    quack_notch_db: float,
    rolloff85_hz: float,
    rolloff95_hz: float,
) -> dict[str, str]:
    """Suggest the closest HSS 5-way pickup position from calibrated guitar spectral cues."""
    mud_excess = rel_bands["mud"] - GUITAR_REF_TILT_DB["mud"]
    snap_excess = rel_bands["snap"] - GUITAR_REF_TILT_DB["snap"]

    # 1. Strong two-coil phase-cancellation scoop (Pos 4 vs Pos 2)
    if quack_notch_db <= -4.0:
        if rolloff85_hz >= 2500.0 or snap_excess >= mud_excess + 2.5:
            return {
                "id": "pos2",
                "label": "Pos 2 · Mid + Bridge Split",
                "reason": f"Deep midrange phase notch ({quack_notch_db:+.1f} dB) with crisp upper-mid brightness ({round(rolloff85_hz)} Hz).",
            }
        return {
            "id": "pos4",
            "label": "Pos 4 · Neck + Mid",
            "reason": f"Pronounced ~900 Hz phase notch ({quack_notch_db:+.1f} dB) with warm low-mid body.",
        }

    # 2. Mid-forward humbucker hump (no scoop, strong mids without ultra-dark neck roll-off)
    if quack_notch_db >= 2.5 and rolloff85_hz >= 1400.0:
        return {
            "id": "pos1",
            "label": "Pos 1 · Bridge Humbucker",
            "reason": f"Mid-forward push ({quack_notch_db:+.1f} dB at ~1 kHz) with tight humbucker top end.",
        }

    # 3. Dark / rolled-off neck warmth
    if rolloff85_hz < 1750.0 or rolloff95_hz < 2600.0:
        return {
            "id": "pos5",
            "label": "Pos 5 · Neck",
            "reason": f"Warm low-mid dominance with smooth top-end roll-off (85% at {round(rolloff85_hz)} Hz).",
        }

    # 4. Bright, open single-coil (no strong scoop)
    if rolloff85_hz >= 2250.0 or rolloff95_hz >= 3500.0:
        return {
            "id": "pos3",
            "label": "Pos 3 · Middle",
            "reason": f"Open, balanced single-coil brightness (85% at {round(rolloff85_hz)} Hz) without a deep phase notch.",
        }

    # 5. Subtle midrange dip with open Strat chime
    if quack_notch_db <= -2.0 and rolloff85_hz >= 1950.0:
        return {
            "id": "pos4",
            "label": "Pos 4 · Neck + Mid",
            "reason": f"Gentle midrange scoop ({quack_notch_db:+.1f} dB) with smooth Strat upper-mid chime.",
        }

    return {
        "id": "pos5",
        "label": "Pos 5 · Neck",
        "reason": f"Warm, even neck-leaning balance (85% roll-off {round(rolloff85_hz)} Hz).",
    }


def _suggest_pro_q4(rel_bands: dict[str, float], rolloff95_hz: float) -> dict[str, Any]:
    """Build a practical 5-band Pro-Q 4 starting point relative to natural guitar tilt."""
    sub_excess = rel_bands["sub"] - GUITAR_REF_TILT_DB["sub"]
    mud_excess = rel_bands["mud"] - GUITAR_REF_TILT_DB["mud"]
    mid_excess = rel_bands["mid"] - GUITAR_REF_TILT_DB["mid"]
    snap_excess = rel_bands["snap"] - GUITAR_REF_TILT_DB["snap"]

    hpf_hz = 100 if sub_excess > 2.0 else (85 if sub_excess > -2.0 else 70)
    mud_db = int(round(_clamp(-0.65 * mud_excess, -5.0, 4.0)))
    mid_db = int(round(_clamp(-0.45 * mid_excess, -5.0, 4.0)))
    snap_db = int(round(_clamp(-0.45 * snap_excess, -4.0, 4.0)))
    lpf_hz = int(round(_clamp(rolloff95_hz * 1.1, 2400.0, 10000.0) / 100.0) * 100)
    return {
        "hpfHz": hpf_hz,
        "mud280Db": mud_db,
        "mid1kDb": mid_db,
        "snap2k6Db": snap_db,
        "lpfHz": lpf_hz,
    }


def extract_third_octave_profile(
    samples: np.ndarray,
    sample_rate: int,
    centers_hz: tuple[int, ...] = RIG_BAND_CENTERS,
) -> tuple[list[float], float]:
    """Compute a normalized 1/3-octave spectral profile (dB) and active RMS dBFS."""
    mono = np.asarray(samples, dtype=np.float32)
    if mono.ndim > 1:
        mono = np.mean(mono, axis=0)
    if len(mono) < 512 or float(np.max(np.abs(mono))) < 1e-6:
        raise ValueError("Audio clip is empty or silent.")

    n_fft = 4096
    hop = 512
    stft = np.abs(librosa.stft(mono, n_fft=n_fft, hop_length=hop))
    power = stft ** 2
    frame_rms = librosa.feature.rms(S=stft, frame_length=n_fft, hop_length=hop)[0]
    peak_rms = float(np.max(frame_rms))
    mask = frame_rms >= (peak_rms * (10.0 ** (-20.0 / 20.0)))
    if not np.any(mask):
        mask = np.ones_like(frame_rms, dtype=bool)

    active_power = np.mean(power[:, mask], axis=1)
    freqs = librosa.fft_frequencies(sr=sample_rate, n_fft=n_fft)
    raw = []
    half_third = 2.0 ** (1.0 / 6.0)
    for fc in centers_hz:
        raw.append(_band_power_db(freqs, active_power, fc / half_third, fc * half_third))
    arr = np.asarray(raw, dtype=np.float64)
    # Normalize across 125–4000 Hz so level differences do not skew spectral shape
    norm_slice = arr[2:18] if len(arr) >= 18 else arr
    arr = arr - float(np.mean(norm_slice))

    active_rms = float(np.sqrt(np.mean(frame_rms[mask] ** 2)))
    rms_dbfs = round(20.0 * math.log10(max(1e-6, active_rms)), 1)
    return [round(float(v), 2) for v in arr], rms_dbfs


def _interpolate_rig_profile(pickup_entry: dict[str, Any], tone: float) -> np.ndarray:
    """Interpolate (or gently extrapolate) a pickup's 1/3-octave curve at any tone 1..10."""
    tone_map = sorted((float(k), np.asarray(v, dtype=np.float64)) for k, v in pickup_entry["profiles"].items())
    if len(tone_map) == 1:
        return tone_map[0][1].copy()

    # Clamp extreme extrapolation so curves stay physically sensible
    t_low, p_low = tone_map[0]
    t_high, p_high = tone_map[-1]
    if tone <= t_low:
        t0, p0 = tone_map[0]
        t1, p1 = tone_map[1]
        alpha = _clamp((tone - t0) / max(1e-6, t1 - t0), -0.35, 0.0)
        return p0 + alpha * (p1 - p0)
    if tone >= t_high:
        t0, p0 = tone_map[-2]
        t1, p1 = tone_map[-1]
        alpha = _clamp((tone - t1) / max(1e-6, t1 - t0), 0.0, 0.35)
        return p1 + alpha * (p1 - p0)

    for (t0, p0), (t1, p1) in zip(tone_map, tone_map[1:]):
        if t0 <= tone <= t1:
            alpha = (tone - t0) / max(1e-6, t1 - t0)
            return p0 + alpha * (p1 - p0)
    return p_high.copy()


def match_against_rig(
    target_profile: list[float],
    rig: dict[str, Any],
    rolloff95_hz: float,
) -> dict[str, Any]:
    """Match a target guitar spectrum against a calibrated rig profile + compute Pro-Q 4 transfer function."""
    centers = np.asarray(rig["centersHz"], dtype=np.float64)
    target = np.asarray(target_profile, dtype=np.float64)
    if len(target) != len(centers):
        raise ValueError("Target profile length does not match calibrated rig centers.")

    # Match band mask: 100 Hz – 5000 Hz (core guitar pickup + passive tone region)
    match_mask = (centers >= 100.0) & (centers <= 5000.0)
    log_f = np.log2(centers / 630.0)

    # Band weights emphasize pickup character (125–4000 Hz) over extreme sub/air
    weights = np.where((centers >= 125.0) & (centers <= 4000.0), 1.0, 0.45)
    w_match = weights[match_mask]

    tone_grid = [round(1.0 + 0.5 * i, 1) for i in range(19)]  # 1.0 .. 10.0

    def _score_candidates(
        eval_target: np.ndarray,
        tones_to_try: list[float],
    ) -> list[dict[str, Any]]:
        scored: list[dict[str, Any]] = []
        for pid, entry in rig["pickups"].items():
            best_for_pickup: tuple[float, float, np.ndarray] | None = None
            for tone in tones_to_try:
                curve = _interpolate_rig_profile(entry, tone)
                residual = eval_target[match_mask] - curve[match_mask]
                residual = residual - float(np.mean(residual))
                wrmse = float(np.sqrt(np.sum(w_match * (residual ** 2)) / np.sum(w_match)))
                if best_for_pickup is None or wrmse < best_for_pickup[0]:
                    best_for_pickup = (wrmse, tone, curve)

            assert best_for_pickup is not None
            err_db, best_tone, best_curve = best_for_pickup
            scored.append(
                {
                    "id": pid,
                    "label": entry.get("label", PICKUP_LABELS.get(pid, pid)),
                    "toneKnob": best_tone,
                    "fitErrorDb": round(err_db, 2),
                    "_curve": best_curve,
                }
            )
        scored.sort(key=lambda item: item["fitErrorDb"])
        return scored

    # 1. Direct match first: if the audio comes from the calibrated rig itself, RMSE is tiny (< 1.8 dB).
    direct_candidates = _score_candidates(target, tone_grid)
    baseline = np.asarray(rig["rigBaselineTiltDb"], dtype=np.float64)
    delta_base = target[match_mask] - baseline[match_mask]
    x = log_f[match_mask]
    slope = float(np.polyfit(x, delta_base, 1)[0])

    if direct_candidates[0]["fitErrorDb"] < 1.8:
        candidates = direct_candidates
        broad_tilt_db_per_oct = 0.0
    else:
        # 2. Cross-domain match (e.g. mastered commercial stem vs clean calibrated rig):
        # subtract a smooth 2nd-order domain-gap curve (DAFx spectral flattening) so pickup
        # spectral features drive the pickup match while transfer function keeps real EQ gap.
        broad_tilt_db_per_oct = _clamp(slope, -9.0, 9.0)
        poly_coeffs = np.polyfit(x, delta_base, 2)
        domain_gap = np.polyval(poly_coeffs, log_f)
        domain_gap = domain_gap - float(np.mean(domain_gap[match_mask]))
        target_aligned = target - domain_gap
        candidates = _score_candidates(target_aligned, [_estimate_tone_knob(rolloff95_hz)])
    best = candidates[0]
    runner_up = candidates[1] if len(candidates) > 1 else None

    # Transfer function H(f) = target - best_rig_curve (in dB), normalized around 500–800 Hz anchor
    transfer = target - best["_curve"]
    anchor_mask = (centers >= 400.0) & (centers <= 800.0)
    transfer = transfer - float(np.mean(transfer[anchor_mask]))

    def _band_avg(lo: float, hi: float) -> float:
        m = (centers >= lo) & (centers <= hi)
        return float(np.mean(transfer[m])) if np.any(m) else 0.0

    sub_tf = _band_avg(80.0, 125.0)
    mud_tf = _band_avg(200.0, 400.0)
    mid_tf = _band_avg(800.0, 1250.0)
    snap_tf = _band_avg(2000.0, 3150.0)

    hpf_hz = 110 if sub_tf < -4.0 else (90 if sub_tf < -1.0 else 75)
    mud_db = int(round(_clamp(mud_tf * 0.65, -6.0, 6.0)))
    mid_db = int(round(_clamp(mid_tf * 0.65, -6.0, 6.0)))
    snap_db = int(round(_clamp(snap_tf * 0.5, -6.0, 8.0)))
    lpf_hz = int(round(_clamp(rolloff95_hz * 1.15, 2400.0, 10000.0) / 100.0) * 100)

    return {
        "pickup": {
            "id": best["id"],
            "label": best["label"],
            "reason": (
                f"Closest match to your calibrated rig (RMSE {best['fitErrorDb']:.2f} dB"
                + (
                    f" vs {runner_up['label']} {runner_up['fitErrorDb']:.2f} dB"
                    if runner_up
                    else ""
                )
                + ")."
            ),
        },
        "toneKnob": best["toneKnob"],
        "fitErrorDb": best["fitErrorDb"],
        "broadTiltCompDbPerOct": round(broad_tilt_db_per_oct, 2),
        "rankings": [
            {k: v for k, v in item.items() if not k.startswith("_")}
            for item in candidates
        ],
        "proQ4Start": {
            "hpfHz": hpf_hz,
            "mud280Db": mud_db,
            "mid1kDb": mid_db,
            "snap2k6Db": snap_db,
            "lpfHz": lpf_hz,
        },
        "transferFunctionDb": {
            str(int(fc)): round(float(val), 1) for fc, val in zip(centers, transfer)
        },
    }


def analyze_guitar_audio(
    samples: np.ndarray,
    sample_rate: int,
    *,
    rig: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Run spectral, dynamics, pickup, and Pro-Q 4 analysis on mono guitar audio."""
    mono = np.asarray(samples, dtype=np.float32)
    if mono.ndim > 1:
        mono = np.mean(mono, axis=0)

    duration_sec = float(len(mono)) / float(sample_rate) if sample_rate > 0 else 0.0
    if len(mono) < 512 or float(np.max(np.abs(mono))) < 1e-6:
        raise ValueError("Audio clip is empty or silent.")

    n_fft = 2048
    hop = 512
    stft = np.abs(librosa.stft(mono, n_fft=n_fft, hop_length=hop))
    power = stft ** 2
    frame_rms = librosa.feature.rms(S=stft, frame_length=n_fft, hop_length=hop)[0]

    peak_frame_rms = float(np.max(frame_rms))
    active_mask = frame_rms >= (peak_frame_rms * (10.0 ** (-30.0 / 20.0)))
    if not np.any(active_mask):
        active_mask = np.ones_like(frame_rms, dtype=bool)

    active_power = np.mean(power[:, active_mask], axis=1)
    freqs = librosa.fft_frequencies(sr=sample_rate, n_fft=n_fft)

    # Dynamics on active samples
    peak_linear = float(np.max(np.abs(mono)))
    active_rms_linear = float(np.sqrt(np.mean(frame_rms[active_mask] ** 2)))
    peak_dbfs = 20.0 * math.log10(max(1e-6, peak_linear))
    rms_dbfs = 20.0 * math.log10(max(1e-6, active_rms_linear))
    crest_db = peak_dbfs - rms_dbfs
    if crest_db < 9.0:
        dynamic_feel = "heavily compressed / driven"
    elif crest_db <= 14.0:
        dynamic_feel = "smooth / compressed clean"
    else:
        dynamic_feel = "dynamic / percussive clean"

    # 5-band energy profile (dB relative to 5-band mean)
    raw_bands = {
        key: _band_power_db(freqs, active_power, low_hz, high_hz)
        for key, _, low_hz, high_hz in BANDS
    }
    band_mean = float(np.mean(list(raw_bands.values())))
    rel_bands = {key: round(val - band_mean, 1) for key, val in raw_bands.items()}

    # Spectral centroid & roll-off across active frames
    active_mag = stft[:, active_mask]
    centroid_hz = float(np.median(librosa.feature.spectral_centroid(S=active_mag, sr=sample_rate)))
    rolloff85_hz = float(
        np.median(librosa.feature.spectral_rolloff(S=active_mag, sr=sample_rate, roll_percent=0.85))
    )
    rolloff95_hz = float(
        np.median(librosa.feature.spectral_rolloff(S=active_mag, sr=sample_rate, roll_percent=0.95))
    )

    # Mid-notch / quack depth (~750-1250 Hz compared to flanking 350-650 Hz & 1500-2500 Hz)
    notch_db = _band_power_db(freqs, active_power, 750.0, 1250.0)
    flank_low_db = _band_power_db(freqs, active_power, 350.0, 650.0)
    flank_high_db = _band_power_db(freqs, active_power, 1500.0, 2500.0)
    quack_notch_db = round(notch_db - 0.5 * (flank_low_db + flank_high_db), 1)

    pickup = _estimate_pickup(rel_bands, quack_notch_db, rolloff85_hz, rolloff95_hz)
    tone_knob = _estimate_tone_knob(rolloff95_hz)
    pro_q4 = _suggest_pro_q4(rel_bands, rolloff95_hz)
    third_oct_profile, _ = extract_third_octave_profile(mono, sample_rate)

    rig_match: dict[str, Any] | None = None
    if rig is not None:
        rig_match = match_against_rig(third_oct_profile, rig, rolloff95_hz)
        pickup = rig_match["pickup"]
        tone_knob = rig_match["toneKnob"]
        pro_q4 = rig_match["proQ4Start"]

    report: dict[str, Any] = {
        "durationSec": round(duration_sec, 2),
        "activeFrameRatio": round(float(np.mean(active_mask)), 2),
        "dynamics": {
            "rmsDbfs": round(rms_dbfs, 1),
            "peakDbfs": round(peak_dbfs, 1),
            "crestFactorDb": round(crest_db, 1),
            "feel": dynamic_feel,
        },
        "spectrum": {
            "centroidHz": round(centroid_hz),
            "rolloff85Hz": round(rolloff85_hz),
            "rolloff95Hz": round(rolloff95_hz),
            "quackNotchDb": quack_notch_db,
            "bandsRelativeDb": rel_bands,
        },
        "hssEstimate": {
            "pickup": pickup,
            "toneKnob": tone_knob,
        },
        "proQ4Start": pro_q4,
    }
    if rig_match is not None:
        report["rigMatch"] = {
            "fitErrorDb": rig_match["fitErrorDb"],
            "broadTiltCompDbPerOct": rig_match["broadTiltCompDbPerOct"],
            "rankings": rig_match["rankings"],
        }
    return report


def format_report(audio_path: Path, report: dict[str, Any]) -> str:
    dyn = report["dynamics"]
    spec = report["spectrum"]
    hss = report["hssEstimate"]
    eq = report["proQ4Start"]
    rel = spec["bandsRelativeDb"]

    lines = [
        f"Guitar DSP Analysis: {audio_path}",
        f"Duration: {report['durationSec']:.2f}s (active {int(report['activeFrameRatio'] * 100)}%)",
        "",
        "75% HSS Strat Starting Point:",
        f"  Pickup:    {hss['pickup']['label']}",
        f"             {hss['pickup']['reason']}",
        f"  Tone Knob: ~{hss['toneKnob']:.1f} / 10 (95% roll-off {spec['rolloff95Hz']} Hz)",
        "",
        "Amplitude & Dynamics:",
        f"  RMS: {dyn['rmsDbfs']:.1f} dBFS | Peak: {dyn['peakDbfs']:.1f} dBFS | Crest: {dyn['crestFactorDb']:.1f} dB ({dyn['feel']})",
        "",
        "5-Band Balance (relative to band mean):",
    ]
    for key, label, low_hz, high_hz in BANDS:
        val = rel[key]
        lines.append(f"  {label:<14} ({int(low_hz):>4}–{int(high_hz):<5} Hz): {val:+5.1f} dB")

    lines.extend(
        [
            f"  Centroid: {spec['centroidHz']} Hz | 85% Roll-off: {spec['rolloff85Hz']} Hz | ~1 kHz Notch: {spec['quackNotchDb']:+.1f} dB",
            "",
            "25% Pro-Q 4 Starting Moves:",
            f"  HPF {eq['hpfHz']} Hz | 280 Hz {eq['mud280Db']:+d} dB | 1 kHz {eq['mid1kDb']:+d} dB | 2.6 kHz {eq['snap2k6Db']:+d} dB | LPF {eq['lpfHz']} Hz",
        ]
    )
    if "rigMatch" in report:
        rm = report["rigMatch"]
        lines.extend(
            [
                "",
                f"Calibrated Rig Rankings (broad tilt comp {rm['broadTiltCompDbPerOct']:+.2f} dB/oct):",
            ]
        )
        for rank in rm["rankings"]:
            lines.append(
                f"  {rank['label']:<28} | Tone {rank['toneKnob']:4.1f} | RMSE {rank['fitErrorDb']:4.2f} dB"
            )
    return "\n".join(lines)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Analyze an isolated guitar stem for HSS pickup, tone knob, dynamics, and Pro-Q 4 starting moves."
    )
    parser.add_argument("audio", type=Path, help="Path to isolated guitar stem (e.g. guitar.mp3 or .wav)")
    parser.add_argument("--start", type=float, default=0.0, help="Start offset in seconds (default: 0)")
    parser.add_argument("--end", type=float, default=None, help="Optional end time in seconds")
    parser.add_argument(
        "--rig",
        type=Path,
        default=None,
        help="Optional calibrated rig JSON from `open-mic guitar calibrate`",
    )
    parser.add_argument("--json", type=Path, default=None, help="Optional path to write JSON report")
    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    if not args.audio.is_file():
        raise FileNotFoundError(f"Audio file not found: {args.audio}")

    rig_data: dict[str, Any] | None = None
    if args.rig is not None:
        if not args.rig.is_file():
            raise FileNotFoundError(f"Rig profile not found: {args.rig}")
        rig_data = json.loads(args.rig.read_text())

    duration = None
    if args.end is not None:
        if args.end <= args.start:
            raise ValueError("--end must be greater than --start")
        duration = args.end - args.start

    samples, sample_rate = librosa.load(
        str(args.audio),
        sr=44100,
        mono=True,
        offset=max(0.0, args.start),
        duration=duration,
    )
    report = analyze_guitar_audio(samples, int(sample_rate), rig=rig_data)
    print(format_report(args.audio, report))

    if args.json:
        args.json.parent.mkdir(parents=True, exist_ok=True)
        args.json.write_text(json.dumps(report, indent=2) + "\n")
        print(f"\nSaved JSON report to {args.json}")


if __name__ == "__main__":
    main()
