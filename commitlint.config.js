// Validates commit messages against Conventional Commits (commit-msg hook via
// lefthook). The allowed types and scopes mirror the commit standard shared by
// all repos, and docs/CONTRIBUTING.md: keep them in sync. The scope is
// mandatory. `seo` and `a11y` are scopes here, not types.
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'build',
        'ci',
        'chore',
        'revert',
      ],
    ],
    'scope-empty': [2, 'never'],
    'scope-enum': [
      2,
      'always',
      [
        'api',
        'ui',
        'db',
        'auth',
        'ci',
        'deploy',
        'docs',
        'config',
        'tests',
        'security',
        'deps',
        'core',
        'seo',
        'a11y',
      ],
    ],
  },
};
