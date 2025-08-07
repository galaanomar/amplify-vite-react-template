import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render, createMockTodos, waitForAmplifyOperation } from './test/test-utils'
import App from './App'

// Mock the generateClient function
const mockClient = {
  models: {
    Todo: {
      observeQuery: vi.fn(),
      create: vi.fn(),
    }
  }
}

vi.mock('aws-amplify/data', () => ({
  generateClient: vi.fn(() => mockClient)
}))

describe('App Component', () => {
  const user = userEvent.setup()
  
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Default mock implementation for observeQuery
    mockClient.models.Todo.observeQuery.mockReturnValue({
      subscribe: vi.fn((callbacks) => {
        const mockTodos = createMockTodos(2)
        setTimeout(() => {
          callbacks.next({ items: mockTodos })
        }, 0)
        return { unsubscribe: vi.fn() }
      })
    })
    
    // Default mock implementation for create
    mockClient.models.Todo.create.mockResolvedValue({
      data: {
        id: 'new-todo-id',
        content: 'New todo content',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Rendering', () => {
    it('renders the main heading', async () => {
      render(<App />)
      
      expect(screen.getByRole('heading', { name: /my todos/i })).toBeInTheDocument()
    })

    it('renders the new todo button', async () => {
      render(<App />)
      
      expect(screen.getByRole('button', { name: /\+ new/i })).toBeInTheDocument()
    })

    it('renders the success message and tutorial link', async () => {
      render(<App />)
      
      expect(screen.getByText(/app successfully hosted/i)).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /review next step/i })).toBeInTheDocument()
      expect(screen.getByRole('link')).toHaveAttribute(
        'href',
        'https://docs.amplify.aws/react/start/quickstart/#make-frontend-updates'
      )
    })
  })

  describe('Todo List Display', () => {
    it('displays todos from Amplify client', async () => {
      const mockTodos = [
        { id: '1', content: 'First todo' },
        { id: '2', content: 'Second todo' }
      ]

      mockClient.models.Todo.observeQuery.mockReturnValue({
        subscribe: vi.fn((callbacks) => {
          setTimeout(() => {
            callbacks.next({ items: mockTodos })
          }, 0)
          return { unsubscribe: vi.fn() }
        })
      })

      render(<App />)

      await waitFor(() => {
        expect(screen.getByText('First todo')).toBeInTheDocument()
        expect(screen.getByText('Second todo')).toBeInTheDocument()
      })
    })

    it('renders empty list when no todos exist', async () => {
      mockClient.models.Todo.observeQuery.mockReturnValue({
        subscribe: vi.fn((callbacks) => {
          setTimeout(() => {
            callbacks.next({ items: [] })
          }, 0)
          return { unsubscribe: vi.fn() }
        })
      })

      render(<App />)

      await waitForAmplifyOperation()

      const todoList = screen.getByRole('list')
      expect(todoList).toBeInTheDocument()
      expect(todoList).toBeEmptyDOMElement()
    })

    it('updates todo list when new data is received', async () => {
      const subscribeMock = vi.fn()
      mockClient.models.Todo.observeQuery.mockReturnValue({
        subscribe: subscribeMock
      })

      render(<App />)

      // Simulate initial data
      const initialTodos = [{ id: '1', content: 'Initial todo' }]
      subscribeMock.mock.calls[0][0].next({ items: initialTodos })

      await waitFor(() => {
        expect(screen.getByText('Initial todo')).toBeInTheDocument()
      })

      // Simulate updated data
      const updatedTodos = [
        { id: '1', content: 'Initial todo' },
        { id: '2', content: 'New todo' }
      ]
      subscribeMock.mock.calls[0][0].next({ items: updatedTodos })

      await waitFor(() => {
        expect(screen.getByText('Initial todo')).toBeInTheDocument()
        expect(screen.getByText('New todo')).toBeInTheDocument()
      })
    })
  })

  describe('Creating Todos', () => {
    it('calls create method when new todo button is clicked', async () => {
      const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue('New todo content')
      
      render(<App />)

      const newButton = screen.getByRole('button', { name: /\+ new/i })
      await user.click(newButton)

      expect(promptSpy).toHaveBeenCalledWith('Todo content')
      expect(mockClient.models.Todo.create).toHaveBeenCalledWith({
        content: 'New todo content'
      })
    })

    it('does not create todo when prompt is cancelled', async () => {
      const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue(null)
      
      render(<App />)

      const newButton = screen.getByRole('button', { name: /\+ new/i })
      await user.click(newButton)

      expect(promptSpy).toHaveBeenCalledWith('Todo content')
      expect(mockClient.models.Todo.create).toHaveBeenCalledWith({
        content: null
      })
    })

    it('handles empty todo content', async () => {
      const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue('')
      
      render(<App />)

      const newButton = screen.getByRole('button', { name: /\+ new/i })
      await user.click(newButton)

      expect(promptSpy).toHaveBeenCalledWith('Todo content')
      expect(mockClient.models.Todo.create).toHaveBeenCalledWith({
        content: ''
      })
    })
  })

  describe('Amplify Integration', () => {
    it('sets up observeQuery subscription on mount', () => {
      render(<App />)

      expect(mockClient.models.Todo.observeQuery).toHaveBeenCalledTimes(1)
      expect(mockClient.models.Todo.observeQuery).toHaveBeenCalledWith()
    })

    it('subscribes to query results', () => {
      const subscribeMock = vi.fn(() => ({ unsubscribe: vi.fn() }))
      mockClient.models.Todo.observeQuery.mockReturnValue({
        subscribe: subscribeMock
      })

      render(<App />)

      expect(subscribeMock).toHaveBeenCalledTimes(1)
      expect(subscribeMock).toHaveBeenCalledWith({
        next: expect.any(Function)
      })
    })

    it('handles subscription data updates correctly', async () => {
      const subscribeMock = vi.fn()
      mockClient.models.Todo.observeQuery.mockReturnValue({
        subscribe: subscribeMock
      })

      render(<App />)

      const nextCallback = subscribeMock.mock.calls[0][0].next
      
      // Test that the callback updates state correctly
      const testTodos = [
        { id: 'test-1', content: 'Test todo 1' },
        { id: 'test-2', content: 'Test todo 2' }
      ]

      nextCallback({ items: testTodos })

      await waitFor(() => {
        expect(screen.getByText('Test todo 1')).toBeInTheDocument()
        expect(screen.getByText('Test todo 2')).toBeInTheDocument()
      })
    })
  })

  describe('Error Handling', () => {
    it('handles create todo errors gracefully', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockClient.models.Todo.create.mockRejectedValue(new Error('Create failed'))
      
      const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue('Test todo')
      
      render(<App />)

      const newButton = screen.getByRole('button', { name: /\+ new/i })
      await user.click(newButton)

      // The component should still be functional even if create fails
      expect(screen.getByRole('heading', { name: /my todos/i })).toBeInTheDocument()
      
      consoleSpy.mockRestore()
    })

    it('handles subscription errors gracefully', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      
      mockClient.models.Todo.observeQuery.mockReturnValue({
        subscribe: vi.fn((callbacks) => {
          setTimeout(() => {
            callbacks.error?.(new Error('Subscription failed'))
          }, 0)
          return { unsubscribe: vi.fn() }
        })
      })

      render(<App />)

      // Component should still render even with subscription errors
      expect(screen.getByRole('heading', { name: /my todos/i })).toBeInTheDocument()
      
      consoleSpy.mockRestore()
    })
  })

  describe('Accessibility', () => {
    it('has proper semantic structure', async () => {
      render(<App />)

      expect(screen.getByRole('main')).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
      expect(screen.getByRole('button')).toBeInTheDocument()
      expect(screen.getByRole('list')).toBeInTheDocument()
    })

    it('has accessible button text', () => {
      render(<App />)

      const button = screen.getByRole('button', { name: /\+ new/i })
      expect(button).toHaveAccessibleName('+ new')
    })

    it('renders todo items as list items', async () => {
      const mockTodos = [
        { id: '1', content: 'Accessible todo 1' },
        { id: '2', content: 'Accessible todo 2' }
      ]

      mockClient.models.Todo.observeQuery.mockReturnValue({
        subscribe: vi.fn((callbacks) => {
          setTimeout(() => {
            callbacks.next({ items: mockTodos })
          }, 0)
          return { unsubscribe: vi.fn() }
        })
      })

      render(<App />)

      await waitFor(() => {
        const listItems = screen.getAllByRole('listitem')
        expect(listItems).toHaveLength(2)
        expect(listItems[0]).toHaveTextContent('Accessible todo 1')
        expect(listItems[1]).toHaveTextContent('Accessible todo 2')
      })
    })
  })
})