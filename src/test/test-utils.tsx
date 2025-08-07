import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { vi } from 'vitest'

// Custom render function that includes providers if needed
const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => {
  return render(ui, {
    // Add any providers here if needed in the future
    // wrapper: ({ children }) => <Provider>{children}</Provider>,
    ...options,
  })
}

// Mock data generators
export const createMockTodo = (overrides = {}) => ({
  id: Math.random().toString(36).substr(2, 9),
  content: 'Test todo content',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
})

export const createMockTodos = (count = 3) => {
  return Array.from({ length: count }, (_, index) =>
    createMockTodo({
      id: `test-todo-${index + 1}`,
      content: `Test todo ${index + 1}`,
    })
  )
}

// Amplify client mock helpers
export const mockAmplifyClient = {
  models: {
    Todo: {
      observeQuery: vi.fn(() => ({
        subscribe: vi.fn((callbacks) => {
          const mockTodos = createMockTodos()
          setTimeout(() => {
            callbacks.next({ items: mockTodos })
          }, 0)
          return { unsubscribe: vi.fn() }
        })
      })),
      create: vi.fn((todo) => 
        Promise.resolve({
          data: createMockTodo(todo)
        })
      ),
      list: vi.fn(() => 
        Promise.resolve({
          data: createMockTodos()
        })
      ),
      get: vi.fn((id) => 
        Promise.resolve({
          data: createMockTodo({ id })
        })
      ),
      update: vi.fn((todo) => 
        Promise.resolve({
          data: createMockTodo(todo)
        })
      ),
      delete: vi.fn((id) => 
        Promise.resolve({
          data: { id }
        })
      )
    }
  }
}

// Test helpers for async operations
export const waitForAmplifyOperation = () => {
  return new Promise(resolve => setTimeout(resolve, 0))
}

// Custom matchers for better test assertions
export const expectTodoInDocument = (content: string) => {
  expect(document.body).toHaveTextContent(content)
}

export const expectTodosCount = (count: number) => {
  const todoItems = document.querySelectorAll('li')
  expect(todoItems).toHaveLength(count)
}

// Re-export everything from React Testing Library
export * from '@testing-library/react'
export { customRender as render }