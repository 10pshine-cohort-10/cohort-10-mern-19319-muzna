import '@testing-library/jest-dom';

// jsdom has no localStorage persistence between tests; start each one clean.
beforeEach(() => {
  window.localStorage.clear();
});
