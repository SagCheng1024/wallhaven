/*
 * @Author: SagCheng1024
 * @Date: 2026-03-04 10:15:35
 * @LastEditors: SagCheng1024
 * @LastEditTime: 2026-03-04 10:15:35
 * @FilePath: \wallhaven\.stylelintrc.cjs
 * @Description: Stylelint config for CSS/SCSS/Vue style blocks naming and quality checks.
 * @TODO:
 */
module.exports = {
  extends: ['stylelint-config-recommended'],
  overrides: [
    {
      files: ['**/*.vue', '**/*.html'],
      customSyntax: 'postcss-html',
    },
  ],
  rules: {
    'declaration-block-no-duplicate-properties': null,
    'declaration-block-no-shorthand-property-overrides': null,
    'no-duplicate-selectors': null,
    'no-descending-specificity': null,
  },
}
