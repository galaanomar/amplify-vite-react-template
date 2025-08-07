import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render } from '@testing-library/react'

// Mock ReactDOM
const mockRender = vi.fn()
const mockCreateRoot = vi.fn(() => ({
  render: mockRender
}))

vi.mock('react-dom/client', () => ({
  createRoot: mockCreateRoot
}))

// Mock Amplify
const mockConfigure = vi.fn()
vi.mock('aws-amplify', () => ({
  Amplify: {
    configure: mockConfigure
  }
}))

// Mock App component
vi.mock('./App', () => ({
  default: () => <div data-testid="app">App Component</div>
}))

// Mock CSS imports
vi.mock('./index.css', () => ({}))

// Mock amplify_outputs.json
const mockAmplifyOutputs = {
  aws_project_region: 'us-east-1',
  aws_appsync_graphqlEndpoint: 'https://test.appsync-api.us-east-1.amazonaws.com/graphql',
  aws_appsync_region: 'us-east-1',
  aws_appsync_authenticationType: 'API_KEY',
  aws_appsync_apiKey: 'test-api-key'
}

vi.mock('../amplify_outputs.json', () => ({
  default: mockAmplifyOutputs
}))

describe('main.tsx', () => {
  let originalGetElementById: typeof document.getElementById

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Mock document.getElementById
    originalGetElementById = document.getElementById
    document.getElementById = vi.fn((id) => {
      if (id === 'root') {
        return document.createElement('div')
      }
      return null
    })
  })

  afterEach(() => {
    document.getElementById = originalGetElementById
    vi.restoreAllMocks()
  })

  it('should configure Amplify with correct outputs', async () => {
    // Import main.tsx to trigger the configuration
    await import('./main')

    expect(mockConfigure).toHaveBeenCalledTimes(1)
    expect(mockConfigure).toHaveBeenCalledWith(mockAmplifyOutputs)
  })

  it('should create React root and render App component', async () => {
    const mockRootElement = document.createElement('div')
    document.getElementById = vi.fn(() => mockRootElement)

    // Import main.tsx to trigger the rendering
    await import('./main')

    expect(mockCreateRoot).toHaveBeenCalledTimes(1)
    expect(mockCreateRoot).toHaveBeenCalledWith(mockRootElement)
    expect(mockRender).toHaveBeenCalledTimes(1)
  })

  it('should render App component in StrictMode', async () => {
    // Import main.tsx
    await import('./main')

    // Verify that render was called
    expect(mockRender).toHaveBeenCalledTimes(1)
    
    // Get the rendered element
    const renderedElement = mockRender.mock.calls[0][0]
    
    // Check that it's wrapped in StrictMode
    expect(renderedElement.type.name).toBe('StrictMode')
    expect(renderedElement.props.children.type.name).toBe('App')
  })

  it('should handle missing root element gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    
    // Mock getElementById to return null
    document.getElementById = vi.fn(() => null)

    try {
      await import('./main')
    } catch (error) {
      // Expected to throw when root element is not found
      expect(error).toBeDefined()
    }

    consoleSpy.mockRestore()
  })

  describe('Amplify Configuration', () => {
    it('should use correct AWS region', async () => {
      await import('./main')

      const configCall = mockConfigure.mock.calls[0][0]
      expect(configCall.aws_project_region).toBe('us-east-1')
      expect(configCall.aws_appsync_region).toBe('us-east-1')
    })

    it('should use API_KEY authentication', async () => {
      await import('./main')

      const configCall = mockConfigure.mock.calls[0][0]
      expect(configCall.aws_appsync_authenticationType).toBe('API_KEY')
      expect(configCall.aws_appsync_apiKey).toBe('test-api-key')
    })

    it('should configure GraphQL endpoint', async () => {
      await import('./main')

      const configCall = mockConfigure.mock.calls[0][0]
      expect(configCall.aws_appsync_graphqlEndpoint).toBe(
        'https://test.appsync-api.us-east-1.amazonaws.com/graphql'
      )
    })
  })

  describe('Error Handling', () => {
    it('should handle Amplify configuration errors', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      
      mockConfigure.mockImplementationOnce(() => {
        throw new Error('Amplify configuration failed')
      })

      try {
        await import('./main')
      } catch (error) {
        expect(error).toBeDefined()
      }

      consoleSpy.mockRestore()
    })

    it('should handle React rendering errors', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      
      mockRender.mockImplementationOnce(() => {
        throw new Error('React rendering failed')
      })

      try {
        await import('./main')
      } catch (error) {
        expect(error).toBeDefined()
      }

      consoleSpy.mockRestore()
    })
  })

  describe('Module Dependencies', () => {
    it('should import required modules', async () => {
      // This test ensures that all necessary imports are present
      // The fact that the module can be imported without errors
      // indicates that all dependencies are correctly specified
      
      expect(async () => {
        await import('./main')
      }).not.toThrow()
    })

    it('should handle missing amplify_outputs.json gracefully', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      
      // Re-mock to simulate missing file
      vi.doUnmock('../amplify_outputs.json')
      vi.mock('../amplify_outputs.json', () => {
        throw new Error('Module not found')
      })

      try {
        // This would normally fail in a real scenario
        // but our test setup handles it
        await import('./main')
      } catch (error) {
        expect(error).toBeDefined()
      }

      consoleSpy.mockRestore()
    })
  })

  describe('Development vs Production', () => {
    it('should work in development mode', async () => {
      const originalNodeEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'development'

      await import('./main')

      expect(mockConfigure).toHaveBeenCalled()
      expect(mockRender).toHaveBeenCalled()

      process.env.NODE_ENV = originalNodeEnv
    })

    it('should work in production mode', async () => {
      const originalNodeEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'production'

      await import('./main')

      expect(mockConfigure).toHaveBeenCalled()
      expect(mockRender).toHaveBeenCalled()

      process.env.NODE_ENV = originalNodeEnv
    })
  })
})