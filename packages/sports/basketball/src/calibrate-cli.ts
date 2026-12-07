// SPDX-License-Identifier: AGPL-3.0-or-later
import { calibrateLevel1, formatCalibrationReport } from "./calibrate.js";

const report = calibrateLevel1({ matches: 10_000, seed: 42 });
console.log(formatCalibrationReport(report));
