## AWS Amplify React+Vite Starter Template

This repository provides a starter template for creating applications using React+Vite and AWS Amplify, emphasizing easy setup for authentication, API, and database capabilities.

## Overview

This template equips you with a foundational React application integrated with AWS Amplify, streamlined for scalability and performance. It is ideal for developers looking to jumpstart their project with pre-configured AWS services like Cognito, AppSync, and DynamoDB.

## Features

- **Authentication**: Setup with Amazon Cognito for secure user authentication.
- **API**: Ready-to-use GraphQL endpoint with AWS AppSync.
- **Database**: Real-time database powered by Amazon DynamoDB.
- **Testing**: Comprehensive testing setup with Vitest, React Testing Library, and AWS Amplify mocking.

## Quick Start

### Prerequisites

- Node.js 16+ 
- npm or yarn
- AWS CLI configured (for deployment)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd amplify-vite-react-template

# Install dependencies
npm install

# Start development server
npm run dev
```

### Development Commands

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint

# Testing
npm test             # Run tests in watch mode
npm run test:run     # Run tests once
npm run test:coverage # Run tests with coverage
npm run test:ui      # Run tests with UI interface
```

## Testing

This project includes a comprehensive testing setup with:

- **Vitest**: Fast unit test framework
- **React Testing Library**: Component testing utilities  
- **AWS Amplify Mocking**: Automated mocking for Amplify services
- **Coverage Reporting**: Detailed test coverage analysis

### Running Tests

```bash
# Run tests in development (watch mode)
npm test

# Run all tests once (CI mode)
npm run test:run

# Generate coverage report
npm run test:coverage
```

### Test Structure

- `src/App.test.tsx` - Main application component tests
- `src/main.test.tsx` - Application entry point tests
- `src/test/integration.test.tsx` - Integration tests
- `src/test/amplify-schema.test.ts` - Schema validation tests
- `src/test/setup.ts` - Global test configuration
- `src/test/test-utils.tsx` - Custom testing utilities

For detailed testing documentation, see [TESTING.md](TESTING.md).

## Project Structure

```
├── amplify/                 # AWS Amplify configuration
│   ├── auth/               # Authentication configuration
│   ├── data/               # Data models and schema
│   └── backend.ts          # Backend configuration
├── src/
│   ├── test/               # Testing utilities and setup
│   ├── App.tsx             # Main application component
│   ├── main.tsx            # Application entry point
│   └── ...
├── vitest.config.ts        # Test configuration
├── TESTING.md              # Comprehensive testing guide
└── ...
```

## Application Features

### Todo Management

The starter application includes a simple todo management system demonstrating:

- **Real-time data synchronization** with AWS AppSync
- **CRUD operations** using Amplify Data client
- **Reactive UI updates** with React hooks
- **Error handling** and loading states

### Key Components

- **App Component**: Main todo list interface with create functionality
- **Amplify Integration**: Real-time data subscriptions and mutations
- **Type Safety**: Full TypeScript support with generated types

## Testing Integration

### Automated Mocking

The testing setup automatically mocks AWS Amplify services:

```typescript
// Amplify client operations are automatically mocked
const client = generateClient<Schema>()
await client.models.Todo.create({ content: "Test todo" })
```

### Component Testing

```typescript
// Example component test
import { render, screen } from './test/test-utils'
import userEvent from '@testing-library/user-event'

it('creates new todo when button is clicked', async () => {
  const user = userEvent.setup()
  render(<App />)
  
  const button = screen.getByRole('button', { name: /\+ new/i })
  await user.click(button)
  
  expect(mockClient.models.Todo.create).toHaveBeenCalled()
})
```

### Integration Testing

The test suite includes comprehensive integration tests covering:

- Complete todo creation workflow
- Real-time data synchronization simulation
- Error handling scenarios
- Performance with large datasets
- Accessibility compliance

## Deploying to AWS

For detailed instructions on deploying your application, refer to the [deployment section](https://docs.amplify.aws/react/start/quickstart/#deploy-a-fullstack-app-to-aws) of our documentation.

### Deployment Commands

```bash
# Deploy backend
npx ampx sandbox

# Deploy to production
npx ampx pipeline-deploy --branch main
```

## Development Workflow

1. **Start Development**: `npm run dev`
2. **Write Tests**: Add tests alongside new features
3. **Run Tests**: `npm test` for continuous testing
4. **Build**: `npm run build` to verify production build
5. **Deploy**: Use Amplify CLI for deployment

## Contributing

1. Fork the repository
2. Create a feature branch
3. Write tests for new functionality
4. Ensure all tests pass: `npm run test:run`
5. Submit a pull request

## Security

See [CONTRIBUTING](CONTRIBUTING.md#security-issue-notifications) for more information.

## License

This library is licensed under the MIT-0 License. See the LICENSE file.