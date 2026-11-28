import unittest

import numpy as np

from open_mic.audio.guitar_analyze import analyze_guitar_audio
from open_mic.audio.guitar_calibrate import calibrate_rig_from_arrays


def _harmonic_tone(sr: int, duration: float, weights: dict[float, float]) -> np.ndarray:
    t = np.arange(int(sr * duration), dtype=np.float32) / sr
    signal = np.zeros_like(t)
    for freq, amp in weights.items():
        signal += amp * np.sin(2.0 * np.pi * freq * t)
    peak = float(np.max(np.abs(signal))) or 1.0
    return (signal / peak * 0.5).astype(np.float32)


class GuitarAnalyzeTests(unittest.TestCase):
    def test_dark_neck_like_spectrum_estimates_neck_and_low_tone_knob(self):
        sr = 44100
        # Strong low-mid warmth (220-400 Hz), very little upper-mid/air
        audio = _harmonic_tone(sr, 1.5, {110: 0.4, 220: 1.0, 330: 0.9, 440: 0.4, 880: 0.12})
        report = analyze_guitar_audio(audio, sr)

        self.assertEqual(report["hssEstimate"]["pickup"]["id"], "pos5")
        self.assertLessEqual(report["hssEstimate"]["toneKnob"], 4.0)
        self.assertGreater(report["spectrum"]["bandsRelativeDb"]["mud"], report["spectrum"]["bandsRelativeDb"]["snap"])

    def test_quack_notched_spectrum_estimates_pos4_or_pos2(self):
        sr = 44100
        # Flanking energy at 450 Hz and 2000 Hz with a deep notch around 950 Hz
        audio = _harmonic_tone(sr, 1.5, {220: 0.8, 440: 1.0, 520: 0.8, 1900: 0.7, 2400: 0.6})
        report = analyze_guitar_audio(audio, sr)

        self.assertLess(report["spectrum"]["quackNotchDb"], -4.5)
        self.assertIn(report["hssEstimate"]["pickup"]["id"], {"pos4", "pos2"})

    def test_mid_forward_spectrum_estimates_bridge_humbucker(self):
        sr = 44100
        # Strong ~950 Hz midrange push with open 1.9-2.4 kHz presence
        audio = _harmonic_tone(sr, 1.5, {220: 0.5, 450: 0.3, 950: 1.0, 1100: 0.8, 1900: 0.5, 2400: 0.3})
        report = analyze_guitar_audio(audio, sr)

        self.assertGreaterEqual(report["spectrum"]["quackNotchDb"], 2.5)
        self.assertEqual(report["hssEstimate"]["pickup"]["id"], "pos1")

    def test_silent_audio_raises_value_error(self):
        sr = 44100
        with self.assertRaises(ValueError):
            analyze_guitar_audio(np.zeros(sr, dtype=np.float32), sr)

    def test_rig_calibration_and_matching_recovers_pickup_and_tone(self):
        sr = 44100
        # 1 chord x 2 pickups at 120 BPM 4/4, 1 bar per strum (2.0s per slot)
        neck_t10 = _harmonic_tone(sr, 2.0, {160: 1.0, 320: 0.9, 640: 0.5, 1600: 0.25, 3200: 0.15})
        bridge_t10 = _harmonic_tone(sr, 2.0, {160: 0.3, 320: 0.5, 1000: 1.0, 2000: 0.7, 3200: 0.3})
        neck_t3 = _harmonic_tone(sr, 2.0, {160: 1.0, 320: 0.9, 640: 0.45, 1600: 0.08, 3200: 0.03})
        bridge_t3 = _harmonic_tone(sr, 2.0, {160: 0.3, 320: 0.5, 1000: 0.9, 2000: 0.2, 3200: 0.05})

        take_t10 = np.concatenate([neck_t10, bridge_t10])
        take_t3 = np.concatenate([neck_t3, bridge_t3])

        rig = calibrate_rig_from_arrays(
            {10.0: (take_t10, sr), 3.0: (take_t3, sr)},
            bpm=120.0,
            beats_per_bar=4,
            bars_per_strum=1.0,
            chords=1,
            order=("pos5", "pos1"),
            layout="chord-major",
        )

        report_bridge = analyze_guitar_audio(bridge_t10, sr, rig=rig)
        self.assertEqual(report_bridge["hssEstimate"]["pickup"]["id"], "pos1")
        self.assertAlmostEqual(report_bridge["hssEstimate"]["toneKnob"], 10.0, delta=0.5)
        self.assertLess(report_bridge["rigMatch"]["fitErrorDb"], 0.5)

        report_neck_dark = analyze_guitar_audio(neck_t3, sr, rig=rig)
        self.assertEqual(report_neck_dark["hssEstimate"]["pickup"]["id"], "pos5")
        self.assertAlmostEqual(report_neck_dark["hssEstimate"]["toneKnob"], 3.0, delta=0.5)
        self.assertLess(report_neck_dark["rigMatch"]["fitErrorDb"], 0.5)


if __name__ == "__main__":
    unittest.main()
