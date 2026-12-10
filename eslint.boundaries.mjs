/**
 * Shared @nx/enforce-module-boundaries depConstraints for the workspace.
 * Tags live on each project's project.json (type:* and scope:* dimensions).
 */

/** @type {import('@nx/eslint-plugin').Linter.Config['rules']} */
export const moduleBoundariesRule = [
  'error',
  {
    enforceBuildableLibDependency: true,
    allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$'],
    depConstraints: [
      // --- Type layer (top → bottom) ---
      {
        sourceTag: 'type:app',
        onlyDependOnLibsWithTags: [
          'type:app',
          'type:feature',
          'type:data-access',
          'type:ui',
          'type:util',
        ],
      },
      {
        sourceTag: 'type:feature',
        onlyDependOnLibsWithTags: ['type:data-access', 'type:ui', 'type:util'],
      },
      {
        sourceTag: 'type:ui',
        onlyDependOnLibsWithTags: ['type:ui', 'type:util', 'type:data-access'],
      },
      {
        sourceTag: 'type:data-access',
        onlyDependOnLibsWithTags: ['type:data-access', 'type:util'],
      },
      {
        sourceTag: 'type:util',
        onlyDependOnLibsWithTags: ['type:util'],
      },
      {
        sourceTag: 'type:tool',
        onlyDependOnLibsWithTags: ['type:util', 'type:data-access', 'type:tool'],
      },

      // --- Scope isolation (apps may reach shared + their domain) ---
      {
        sourceTag: 'scope:shared',
        onlyDependOnLibsWithTags: ['scope:shared'],
      },
      {
        sourceTag: 'scope:event-stack',
        onlyDependOnLibsWithTags: ['scope:shared', 'scope:event-stack'],
      },
      {
        sourceTag: 'scope:portal',
        onlyDependOnLibsWithTags: ['scope:shared', 'scope:event-stack'],
      },
      {
        sourceTag: 'scope:cms',
        onlyDependOnLibsWithTags: ['scope:shared', 'scope:event-stack'],
      },
      {
        sourceTag: 'scope:api',
        onlyDependOnLibsWithTags: ['scope:shared', 'scope:event-stack'],
      },
      {
        sourceTag: 'scope:auth',
        onlyDependOnLibsWithTags: ['scope:shared'],
      },
      {
        sourceTag: 'scope:profile',
        onlyDependOnLibsWithTags: ['scope:shared'],
      },
      {
        sourceTag: 'scope:mobile',
        onlyDependOnLibsWithTags: ['scope:shared'],
      },
      {
        sourceTag: 'scope:mfe',
        onlyDependOnLibsWithTags: ['scope:shared', 'scope:mfe'],
      },
      {
        sourceTag: 'scope:sandbox',
        onlyDependOnLibsWithTags: ['scope:shared', 'scope:sandbox'],
      },
      {
        sourceTag: 'scope:template',
        onlyDependOnLibsWithTags: ['scope:shared'],
      },
      {
        sourceTag: 'scope:external',
        onlyDependOnLibsWithTags: ['scope:external'],
      },
    ],
  },
];