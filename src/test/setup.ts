import '@testing-library/jest-dom'
import { vi } from 'vitest'

// Mock AWS Amplify
vi.mock('aws-amplify/data', () => ({
  generateClient: vi.fn(() => ({
    models: {
      Todo: {
        observeQuery: vi.fn(() => ({
          subscribe: vi.fn((callbacks) => {
            // Simulate initial data load
            setTimeout(() => {
              callbacks.next({
                items: [
                  { id: '1', content: 'Test todo 1' },
                  { id: '2', content: 'Test todo 2' }
                ]
              })
            }, 0)
            
            // Return unsubscribe function
            return {
              unsubscribe: vi.fn()
            }
          })
        })),
        create: vi.fn((todo) => 
          Promise.resolve({
            data: {
              id: Math.random().toString(36).substr(2, 9),
              ...todo,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }
          })
        ),
        list: vi.fn(() => 
          Promise.resolve({
            data: [
              { id: '1', content: 'Test todo 1' },
              { id: '2', content: 'Test todo 2' }
            ]
          })
        ),
        get: vi.fn((id) => 
          Promise.resolve({
            data: { id, content: `Test todo ${id}` }
          })
        ),
        update: vi.fn((todo) => 
          Promise.resolve({
            data: {
              ...todo,
              updatedAt: new Date().toISOString()
            }
          })
        ),
        delete: vi.fn((id) => 
          Promise.resolve({
            data: { id }
          })
        )
      }
    }
  }))
}))

// Mock Amplify configuration
vi.mock('../amplify_outputs.json', () => ({
  default: {
    aws_project_region: 'us-east-1',
    aws_appsync_graphqlEndpoint: 'https://mock-endpoint.appsync-api.us-east-1.amazonaws.com/graphql',
    aws_appsync_region: 'us-east-1',
    aws_appsync_authenticationType: 'API_KEY',
    aws_appsync_apiKey: 'mock-api-key'
  }
}))

// Mock window.prompt for createTodo function
Object.defineProperty(window, 'prompt', {
  writable: true,
  value: vi.fn(() => 'Test todo content')
})

// Global test utilities
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}))

// Suppress console errors in tests unless explicitly needed
const originalError = console.error
beforeAll(() => {
  console.error = (...args: any[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: ReactDOM.render is no longer supported')
    ) {
      return
    }
    originalError.call(console, ...args)
  }
})

afterAll(() => {
  console.error = originalError
})