import React from 'react'
import ReactDOM from 'react-dom'
import App from './App'
import { vi } from 'vitest'

afterEach(() => vi.unstubAllGlobals())

it('mounts and unmounts the application', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: async () => [] }))
  const root = document.createElement('div')
  ReactDOM.render(<App />, root)
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(root.childElementCount).toBeGreaterThan(0)
  ReactDOM.unmountComponentAtNode(root)
})
