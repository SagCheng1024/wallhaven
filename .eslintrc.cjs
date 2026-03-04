/*
 * @Author: SagCheng1024
 * @Date: 2026-03-04 10:15:35
 * @LastEditors: SagCheng1024
 * @LastEditTime: 2026-03-04 10:15:35
 * @FilePath: \wallhaven\.eslintrc.cjs
 * @Description: ESLint config for Vue 3 project code style and quality checks.
 * @TODO:
 */
module.exports = {
  root: true,
  env: {
    browser: true,
    node: true,
    es2021: true,
  },
  globals: {
    APP_VERSION: 'readonly',
  },
  extends: ['eslint:recommended', 'plugin:vue/vue3-recommended', 'prettier'],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  rules: {
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    'no-console': process.env.NODE_ENV === 'production' ? 'warn' : 'off',
    'vue/require-explicit-emits': 'warn',
    'vue/no-mutating-props': 'warn',
    'vue/require-v-for-key': 'off',
    'vue/no-unused-vars': 'warn',
    'vue/require-prop-type-constructor': 'off',
    'vue/no-unused-components': 'off',
    'vue/component-definition-name-casing': 'off',
    'vue/multi-word-component-names': 'off',
  },
}
