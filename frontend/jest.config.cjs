/** Jest runs the React code through Babel; Vite itself is not involved in tests. */
module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src'],
  setupFiles: ['<rootDir>/src/test/polyfills.js'],
  setupFilesAfterEnv: ['<rootDir>/src/test/setupTests.js'],
  moduleNameMapper: {
    '\\.(css|less|scss)$': 'identity-obj-proxy',
    '\\.(png|svg|jpg|jpeg|gif)$': '<rootDir>/src/test/fileMock.js',
  },
  transform: { '^.+\\.[jt]sx?$': 'babel-jest' },
  collectCoverageFrom: ['src/**/*.{js,jsx}', '!src/main.jsx', '!src/test/**'],
  coverageDirectory: 'coverage',
  coverageReporters: ['lcov', 'text'],
};
