const base = {
  testEnvironment: 'node',
  transform: { '^.+\\.ts$': 'ts-jest' },
  moduleFileExtensions: ['ts', 'js', 'json'],
};

const conMongo = {
  ...base,
  roots: ['<rootDir>/test'],
  globalSetup: '<rootDir>/test/mongo-global.setup.ts',
  globalTeardown: '<rootDir>/test/mongo-global.teardown.ts',
};

module.exports = {
  projects: [
    { ...base, displayName: 'unit', roots: ['<rootDir>/src'], testRegex: '\\.spec\\.ts$' },
    { ...conMongo, displayName: 'int', testRegex: '\\.int-spec\\.ts$' },
    { ...conMongo, displayName: 'e2e', testRegex: '\\.e2e-spec\\.ts$' },
  ],
  testTimeout: 30000,
};
