// SPDX-License-Identifier: AGPL-3.0-or-later
/** Browser-safe Data Pack APIs (no Node fs). */
export { bytesToDataUrl, isImageAssetPath, isSvgAssetPath, mimeForAssetPath } from "./assets.js";
export { parseCsv, toCsv } from "./csv.js";
export { formatValidationIssues } from "./format.js";
export { loadDataPackFromContents, loadDataPackFromFileMap } from "./load-contents.js";
export {
  DATA_PACK_SCHEMA_VERSION,
  IMPLEMENTED_DATA_PACK_SPORTS,
  type DataPackAthleteRow,
  type DataPackCompetitionV1,
  type DataPackCrestAsset,
  type DataPackGraphicsColors,
  type DataPackGraphicsEntry,
  type DataPackKitOverride,
  type DataPackManifestV1,
  type DataPackSportId,
  type DataPackTeamRow,
  type DataPackV1,
  type ValidateDataPackResult,
  type ValidationIssue,
} from "./schema.js";
export {
  parseAthleteRows,
  parseCompetitions,
  parseGraphics,
  parseTeamRows,
  validateDataPack,
  validateManifest,
} from "./validate.js";
