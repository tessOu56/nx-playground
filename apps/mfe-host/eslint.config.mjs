import nx from "@nx/eslint-plugin"
import { moduleBoundariesRule } from "../../eslint.boundaries.mjs"

/** Lint for sandbox MFE source — boundaries only. */
export default [
  ...nx.configs["flat/base"],
  ...nx.configs["flat/javascript"],
  {
    ignores: ["**/out-tsc/**", "**/dist/**"],
  },
  {
    files: ["**/*.js", "**/*.jsx", "**/*.mjs"],
    rules: {
      "@nx/enforce-module-boundaries": moduleBoundariesRule,
    },
  },
]
