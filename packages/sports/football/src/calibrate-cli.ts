// SPDX-License-Identifier: AGPL-3.0-or-later
import {
  calibrateLevel1,
  calibrateLevel2,
  calibrateLevel2AttackingVsDefensive,
  formatCalibrationReport,
  formatLevel2CalibrationReport,
} from "./calibrate.js";

const mode = process.argv[2] ?? "l1";

if (mode === "l2") {
  const balanced = calibrateLevel2({ matches: 10_000, seed: 42 });
  const contrast = calibrateLevel2AttackingVsDefensive({ matches: 10_000, seed: 42 });
  console.log(formatLevel2CalibrationReport(balanced));
  console.log(formatLevel2CalibrationReport(contrast));
} else {
  const report = calibrateLevel1({ matches: 10_000, seed: 42 });
  console.log(formatCalibrationReport(report));
}
