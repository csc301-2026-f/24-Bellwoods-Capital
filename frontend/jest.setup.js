Object.defineProperty(window, 'FormData', {
  writable: true,
  value: jest.fn().mockImplementation(() => ({
    append: jest.fn()
  }))
})
