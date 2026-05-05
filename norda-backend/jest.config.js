// jest.config.js
'use strict';
module.exports = {
  testEnvironment: 'node',
  testMatch:       ['**/tests/**/*.test.js'],
  coverageDirectory: 'coverage',
  collectCoverageFrom: ['src/**/*.js', '!src/utils/seed.js'],
  testTimeout: 30000,
  setupFiles:  ['dotenv/config'],
};
