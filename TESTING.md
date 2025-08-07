# Testing Guide

This document provides comprehensive information about the testing setup and practices for this React + TypeScript + AWS Amplify application.

## Table of Contents

- [Testing Stack](#testing-stack)
- [Getting Started](#getting-started)
- [Test Structure](#test-structure)
- [Running Tests](#running-tests)
- [Writing Tests](#writing-tests)
- [Mocking Strategies](#mocking-strategies)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)

## Testing Stack

Our testing setup includes:

- **Vitest**: Fast unit test framework with Vite integration
- **React Testing Library**: Testing utilities for React components
- **jsdom**: DOM environment simulation for browser APIs
- **@testing-library/jest-dom**: Custom matchers for DOM assertions
- **@testing-library/user-event**: User interaction simulation

## Getting Started

### Installation

All testing dependencies are already included in the project. To install them:

```bash
npm install
```

### Running Tests

```bash
# Run tests in watch mode (development)
npm test

# Run tests once (CI/production)
npm run test:run

# Run tests with coverage report
npm run test:coverage

# Run tests with UI interface
npm run test:ui
```

## Test Structure

### Directory Structure

```
src/
├── test/
│   ├── setup.ts              # Global test configuration
│   ├── test-utils.tsx         # Custom testing utilities
│   ├── integration.test.tsx   # Integration tests
│   └── amplify-schema.test.ts # Schema validation tests
├── App.test.tsx              # App component tests
├── main.test.tsx             # Main entry point tests
└── ...
```

### Test Categories

1. **Unit Tests**: Test individual components and functions
2. **Integration Tests**: Test component interactions and data flow
3. **Schema Tests**: Validate data structures and types

## Running Tests

### Development Workflow

```bash
# Start test watcher for active development
npm test

# Run specific test file
npx vitest App.test.tsx

# Run tests matching a pattern
npx vitest --grep "todo creation"
```

### Coverage Reports

```bash
# Generate coverage report
npm run test:coverage

# View coverage in browser
open coverage/index.html
```

### CI/CD Integration

```bash
# Run all tests (suitable for CI)
npm run test:run

# Run with coverage for CI reporting
npm run test:coverage
```

## Writing Tests

### Component Testing

```typescript
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from './test/test-utils'
import userEvent from '@testing-library/user-event'
import MyComponent from './MyComponent'

describe('MyComponent', () => {
  it('renders correctly', () => {
    render(<MyComponent />)
    expect(screen.getByText('Expected Text')).toBeInTheDocument()
  })

  it('handles user interactions', async () => {
    const user = userEvent.setup()
    render(<MyComponent />)
    
    const button = screen.getByRole('button')
    await user.click(button)
    
    expect(screen.getByText('Updated Text')).toBeInTheDocument()
  })
})
```

### Testing Async Operations

```typescript
import { waitFor } from '@testing-library/react'

it('handles async data loading', async () => {
  render(<AsyncComponent />)
  
  // Wait for async operation to complete
  await waitFor(() => {
    expect(screen.getByText('Loaded Data')).toBeInTheDocument()
  })
})
```

### Testing AWS Amplify Integration

```typescript
import { vi } from 'vitest'

// Mock Amplify client
const mockClient = {
  models: {
    Todo: {
      create: vi.fn(),
      observeQuery: vi.fn()
    }
  }
}

vi.mock('aws-amplify/data', () => ({
  generateClient: vi.fn(() => mockClient)
}))

it('creates todo via Amplify', async () => {
  mockClient.models.Todo.create.mockResolvedValue({
    data: { id: '1', content: 'Test todo' }
  })

  render(<TodoComponent />)
  
  // Trigger todo creation
  const button = screen.getByRole('button', { name: /create/i })
  await user.click(button)
  
  expect(mockClient.models.Todo.create).toHaveBeenCalledWith({
    content: expect.any(String)
  })
})
```

## Mocking Strategies

### AWS Amplify Mocking

The test setup automatically mocks AWS Amplify. Key mock implementations:

```typescript
// Automatic mocking in setup.ts
vi.mock('aws-amplify/data', () => ({
  generateClient: vi.fn(() => ({
    models: {
      Todo: {
        observeQuery: vi.fn(() => ({
          subscribe: vi.fn((callbacks) => {
            // Simulate data subscription
            setTimeout(() => {
              callbacks.next({ items: mockTodos })
            }, 0)
            return { unsubscribe: vi.fn() }
          })
        })),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn()
      }
    }
  }))
}))
```

### Custom Mocks

For component-specific mocking:

```typescript
// Mock specific functions
const mockFunction = vi.fn()
vi.mock('./utils', () => ({
  utilityFunction: mockFunction
}))

// Mock with implementation
vi.mock('./api', () => ({
  fetchData: vi.fn(() => Promise.resolve({ data: 'mock data' }))
}))
```

### Browser API Mocking

```typescript
// Mock window methods
Object.defineProperty(window, 'prompt', {
  writable: true,
  value: vi.fn(() => 'mocked input')
})

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  clear: vi.fn()
}
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
})
```

## Best Practices

### Test Organization

1. **Group related tests** using `describe` blocks
2. **Use descriptive test names** that explain the expected behavior
3. **Follow AAA pattern**: Arrange, Act, Assert

```typescript
describe('TodoList Component', () => {
  describe('when loading todos', () => {
    it('should display loading state initially', () => {
      // Arrange
      const mockTodos = []
      
      // Act
      render(<TodoList todos={mockTodos} loading={true} />)
      
      // Assert
      expect(screen.getByText('Loading...')).toBeInTheDocument()
    })
  })
})
```

### Async Testing

1. **Use `waitFor`** for async operations
2. **Avoid `act` warnings** by properly handling state updates
3. **Test loading and error states**

```typescript
it('handles loading and error states', async () => {
  const mockError = new Error('Failed to load')
  mockClient.models.Todo.list.mockRejectedValue(mockError)
  
  render(<TodoList />)
  
  // Test loading state
  expect(screen.getByText('Loading...')).toBeInTheDocument()
  
  // Wait for error state
  await waitFor(() => {
    expect(screen.getByText('Error loading todos')).toBeInTheDocument()
  })
})
```

### Accessibility Testing

```typescript
it('has proper accessibility attributes', () => {
  render(<TodoForm />)
  
  const input = screen.getByLabelText('Todo content')
  const button = screen.getByRole('button', { name: 'Add todo' })
  
  expect(input).toHaveAttribute('aria-required', 'true')
  expect(button).toHaveAccessibleName('Add todo')
})
```

### Performance Testing

```typescript
it('handles large datasets efficiently', async () => {
  const largeTodoList = Array.from({ length: 1000 }, (_, i) => ({
    id: `todo-${i}`,
    content: `Todo ${i}`
  }))
  
  const startTime = performance.now()
  render(<TodoList todos={largeTodoList} />)
  const endTime = performance.now()
  
  // Should render within reasonable time
  expect(endTime - startTime).toBeLessThan(100)
})
```

## Test Utilities

### Custom Render Function

Use the custom render function from `test-utils.tsx`:

```typescript
import { render } from './test/test-utils'

// Instead of
import { render } from '@testing-library/react'
```

### Mock Data Generators

```typescript
import { createMockTodo, createMockTodos } from './test/test-utils'

const singleTodo = createMockTodo({ content: 'Custom content' })
const multipleTodos = createMockTodos(5) // Creates 5 mock todos
```

### Amplify Test Helpers

```typescript
import { mockAmplifyClient, waitForAmplifyOperation } from './test/test-utils'

// Use pre-configured mock client
mockAmplifyClient.models.Todo.create.mockResolvedValue(mockData)

// Wait for async Amplify operations
await waitForAmplifyOperation()
```

## Troubleshooting

### Common Issues

#### Tests Not Finding Elements

```typescript
// ❌ Wrong - element might not be rendered yet
expect(screen.getByText('Async content')).toBeInTheDocument()

// ✅ Correct - wait for async content
await waitFor(() => {
  expect(screen.getByText('Async content')).toBeInTheDocument()
})
```

#### Mock Not Working

```typescript
// ❌ Wrong - mock after import
import MyComponent from './MyComponent'
vi.mock('./api')

// ✅ Correct - mock before import
vi.mock('./api')
import MyComponent from './MyComponent'
```

#### Act Warnings

```typescript
// ❌ Wrong - state update not wrapped
fireEvent.click(button)

// ✅ Correct - use userEvent or wrap in act
await user.click(button)
```

### Debugging Tests

```typescript
// Debug rendered output
import { screen } from '@testing-library/react'
screen.debug() // Prints current DOM

// Debug specific element
const element = screen.getByRole('button')
console.log(element.outerHTML)

// Check what queries are available
screen.logTestingPlaygroundURL()
```

### Environment Issues

If tests fail due to environment setup:

1. **Clear test cache**: `npx vitest --run --reporter=verbose`
2. **Check Node version**: Ensure Node.js 16+ is installed
3. **Verify dependencies**: Run `npm install` to ensure all packages are installed
4. **Check TypeScript**: Ensure `tsconfig.json` includes test files

## Coverage Goals

- **Statements**: > 80%
- **Branches**: > 75%
- **Functions**: > 80%
- **Lines**: > 80%

### Viewing Coverage

```bash
npm run test:coverage
open coverage/index.html
```

## Continuous Integration

### GitHub Actions Example

```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test:run
      - run: npm run test:coverage
```

## Contributing

When adding new features:

1. **Write tests first** (TDD approach)
2. **Test happy path and edge cases**
3. **Include accessibility tests**
4. **Update this documentation** if adding new testing patterns
5. **Ensure coverage thresholds are met**

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Testing Library Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
- [AWS Amplify Testing Guide](https://docs.amplify.aws/react/build-a-backend/data/test-and-debug/)