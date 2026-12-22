import '@testing-library/jest-dom/vitest'

// jsdom refuses to capture a pointer it didn't raise itself, which every synthetic drag is.
if (typeof Element !== 'undefined') Element.prototype.setPointerCapture = () => {}
