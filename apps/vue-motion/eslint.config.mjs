import nx from "@nx/eslint-plugin"
import { moduleBoundariesRule } from "../../eslint.boundaries.mjs"

/** Lint for imported sandbox source — boundaries only; do not rewrite satellite style. */
export default [
  ...nx.configs["flat/base"],
  ...nx.configs["flat/javascript"],
  {
    ignores: ["**/out-tsc/**", "**/dist/**", "**/*.vue"],
  },
  {
    files: ["**/*.js", "**/*.mjs"],
    rules: {
      "@nx/enforce-module-boundaries": moduleBoundariesRule,
      "no-unused-vars": "off",
      "no-empty": "off",
    },
  },
]
