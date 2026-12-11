import '@testing-library/jest-dom';

const store = {};
Object.defineProperty(window, 'localStorage', {
  value: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => {
      store[k] = String(v);
    },
    removeItem: (k) => {
      delete store[k];
    },
    clear: () => {
      Object.keys(store).forEach((k) => delete store[k]);
    },
  },
  configurable: true,
});
