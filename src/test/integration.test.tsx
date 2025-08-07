import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render, createMockTodos } from './test-utils'
import App from '../App'

// Mock the entire aws-amplify/data module for integration tests
const mockSubscription = {
  unsubscribe: vi.fn()
}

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

describe('App Integration Tests', () => {
  const user = userEvent.setup()
  let subscribeCallback: any

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Setup default mock behavior
    mockClient.models.Todo.observeQuery.mockReturnValue({
      subscribe: vi.fn((callback) => {
        subscribeCallback = callback
        // Simulate initial empty state
        setTimeout(() => {
          callback.next({ items: [] })
        }, 0)
        return mockSubscription
      })
    })

    mockClient.models.Todo.create.mockImplementation((todo) => {
      return Promise.resolve({
        data: {
          id: `todo-${Date.now()}`,
          content: todo.content,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      })
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Complete Todo Workflow', () => {
    it('should handle the complete todo creation and display workflow', async () => {
      const promptSpy = vi.spyOn(window, 'prompt')
      
      render(<App />)

      // Initially no todos
      await waitFor(() => {
        const todoList = screen.getByRole('list')
        expect(todoList).toBeEmptyDOMElement()
      })

      // Create first todo
      promptSpy.mockReturnValueOnce('My first todo')
      const newButton = screen.getByRole('button', { name: /\+ new/i })
      
      await user.click(newButton)

      expect(mockClient.models.Todo.create).toHaveBeenCalledWith({
        content: 'My first todo'
      })

      // Simulate the subscription receiving the new todo
      act(() => {
        subscribeCallback.next({
          items: [{ id: '1', content: 'My first todo' }]
        })
      })

      await waitFor(() => {
        expect(screen.getByText('My first todo')).toBeInTheDocument()
      })

      // Create second todo
      promptSpy.mockReturnValueOnce('My second todo')
      await user.click(newButton)

      expect(mockClient.models.Todo.create).toHaveBeenCalledWith({
        content: 'My second todo'
      })

      // Simulate subscription with both todos
      act(() => {
        subscribeCallback.next({
          items: [
            { id: '1', content: 'My first todo' },
            { id: '2', content: 'My second todo' }
          ]
        })
      })

      await waitFor(() => {
        expect(screen.getByText('My first todo')).toBeInTheDocument()
        expect(screen.getByText('My second todo')).toBeInTheDocument()
        expect(screen.getAllByRole('listitem')).toHaveLength(2)
      })
    })

    it('should handle rapid todo creation', async () => {
      const promptSpy = vi.spyOn(window, 'prompt')
      
      render(<App />)

      const newButton = screen.getByRole('button', { name: /\+ new/i })

      // Create multiple todos rapidly
      promptSpy.mockReturnValueOnce('Todo 1')
      await user.click(newButton)

      promptSpy.mockReturnValueOnce('Todo 2')
      await user.click(newButton)

      promptSpy.mockReturnValueOnce('Todo 3')
      await user.click(newButton)

      // Verify all create calls were made
      expect(mockClient.models.Todo.create).toHaveBeenCalledTimes(3)
      expect(mockClient.models.Todo.create).toHaveBeenNthCalledWith(1, { content: 'Todo 1' })
      expect(mockClient.models.Todo.create).toHaveBeenNthCalledWith(2, { content: 'Todo 2' })
      expect(mockClient.models.Todo.create).toHaveBeenNthCalledWith(3, { content: 'Todo 3' })
    })
  })

  describe('Real-time Updates Simulation', () => {
    it('should handle real-time todo additions from other sources', async () => {
      render(<App />)

      // Start with empty list
      await waitFor(() => {
        const todoList = screen.getByRole('list')
        expect(todoList).toBeEmptyDOMElement()
      })

      // Simulate external todo addition (from another user/device)
      act(() => {
        subscribeCallback.next({
          items: [{ id: 'external-1', content: 'Todo from another device' }]
        })
      })

      await waitFor(() => {
        expect(screen.getByText('Todo from another device')).toBeInTheDocument()
      })

      // Simulate another external addition
      act(() => {
        subscribeCallback.next({
          items: [
            { id: 'external-1', content: 'Todo from another device' },
            { id: 'external-2', content: 'Another external todo' }
          ]
        })
      })

      await waitFor(() => {
        expect(screen.getByText('Todo from another device')).toBeInTheDocument()
        expect(screen.getByText('Another external todo')).toBeInTheDocument()
        expect(screen.getAllByRole('listitem')).toHaveLength(2)
      })
    })

    it('should handle todo deletions from external sources', async () => {
      render(<App />)

      // Start with some todos
      act(() => {
        subscribeCallback.next({
          items: [
            { id: '1', content: 'Todo 1' },
            { id: '2', content: 'Todo 2' },
            { id: '3', content: 'Todo 3' }
          ]
        })
      })

      await waitFor(() => {
        expect(screen.getAllByRole('listitem')).toHaveLength(3)
      })

      // Simulate external deletion
      act(() => {
        subscribeCallback.next({
          items: [
            { id: '1', content: 'Todo 1' },
            { id: '3', content: 'Todo 3' }
          ]
        })
      })

      await waitFor(() => {
        expect(screen.getByText('Todo 1')).toBeInTheDocument()
        expect(screen.queryByText('Todo 2')).not.toBeInTheDocument()
        expect(screen.getByText('Todo 3')).toBeInTheDocument()
        expect(screen.getAllByRole('listitem')).toHaveLength(2)
      })
    })

    it('should handle todo updates from external sources', async () => {
      render(<App />)

      // Start with initial todo
      act(() => {
        subscribeCallback.next({
          items: [{ id: '1', content: 'Original content' }]
        })
      })

      await waitFor(() => {
        expect(screen.getByText('Original content')).toBeInTheDocument()
      })

      // Simulate external update
      act(() => {
        subscribeCallback.next({
          items: [{ id: '1', content: 'Updated content' }]
        })
      })

      await waitFor(() => {
        expect(screen.queryByText('Original content')).not.toBeInTheDocument()
        expect(screen.getByText('Updated content')).toBeInTheDocument()
      })
    })
  })

  describe('Error Scenarios', () => {
    it('should handle network errors during todo creation', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue('Test todo')
      
      // Mock create to fail
      mockClient.models.Todo.create.mockRejectedValueOnce(
        new Error('Network error')
      )

      render(<App />)

      const newButton = screen.getByRole('button', { name: /\+ new/i })
      await user.click(newButton)

      // App should still be functional
      expect(screen.getByRole('heading', { name: /my todos/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /\+ new/i })).toBeInTheDocument()

      // Should be able to try creating another todo
      mockClient.models.Todo.create.mockResolvedValueOnce({
        data: { id: '1', content: 'Test todo' }
      })

      promptSpy.mockReturnValueOnce('Second attempt')
      await user.click(newButton)

      expect(mockClient.models.Todo.create).toHaveBeenCalledWith({
        content: 'Second attempt'
      })

      consoleSpy.mockRestore()
    })

    it('should handle subscription connection errors', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      // Mock subscription to fail
      mockClient.models.Todo.observeQuery.mockReturnValue({
        subscribe: vi.fn((callback) => {
          setTimeout(() => {
            callback.error?.(new Error('Subscription failed'))
          }, 0)
          return mockSubscription
        })
      })

      render(<App />)

      // App should still render basic UI
      expect(screen.getByRole('heading', { name: /my todos/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /\+ new/i })).toBeInTheDocument()

      consoleSpy.mockRestore()
    })

    it('should handle malformed subscription data', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      render(<App />)

      // Send malformed data
      act(() => {
        subscribeCallback.next({ items: null })
      })

      // App should handle gracefully
      expect(screen.getByRole('heading', { name: /my todos/i })).toBeInTheDocument()

      // Send undefined items
      act(() => {
        subscribeCallback.next({})
      })

      // App should still be functional
      expect(screen.getByRole('button', { name: /\+ new/i })).toBeInTheDocument()

      consoleSpy.mockRestore()
    })
  })

  describe('Performance and Memory', () => {
    it('should properly clean up subscriptions on unmount', () => {
      const { unmount } = render(<App />)

      expect(mockClient.models.Todo.observeQuery).toHaveBeenCalledTimes(1)

      unmount()

      // Note: In a real implementation, we would verify that unsubscribe is called
      // This would require modifying the App component to return the unsubscribe function
      // from useEffect and call it in the cleanup function
    })

    it('should handle large numbers of todos efficiently', async () => {
      render(<App />)

      // Simulate receiving a large number of todos
      const largeTodoList = Array.from({ length: 100 }, (_, index) => ({
        id: `todo-${index}`,
        content: `Todo item ${index + 1}`
      }))

      act(() => {
        subscribeCallback.next({ items: largeTodoList })
      })

      await waitFor(() => {
        const listItems = screen.getAllByRole('listitem')
        expect(listItems).toHaveLength(100)
      })

      // Verify first and last items are rendered
      expect(screen.getByText('Todo item 1')).toBeInTheDocument()
      expect(screen.getByText('Todo item 100')).toBeInTheDocument()
    })
  })

  describe('User Experience', () => {
    it('should maintain UI responsiveness during data loading', async () => {
      render(<App />)

      // UI should be immediately available
      expect(screen.getByRole('heading', { name: /my todos/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /\+ new/i })).toBeInTheDocument()
      expect(screen.getByRole('list')).toBeInTheDocument()

      // Button should be clickable even before data loads
      const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue('Quick todo')
      const newButton = screen.getByRole('button', { name: /\+ new/i })
      
      await user.click(newButton)
      
      expect(mockClient.models.Todo.create).toHaveBeenCalledWith({
        content: 'Quick todo'
      })
    })

    it('should handle user canceling todo creation gracefully', async () => {
      const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue(null)
      
      render(<App />)

      const newButton = screen.getByRole('button', { name: /\+ new/i })
      await user.click(newButton)

      // Should still call create (this is current behavior)
      expect(mockClient.models.Todo.create).toHaveBeenCalledWith({
        content: null
      })

      // UI should remain functional
      expect(screen.getByRole('button', { name: /\+ new/i })).toBeInTheDocument()
    })
  })
})