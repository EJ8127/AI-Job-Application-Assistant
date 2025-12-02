# Frontend Testing Setup

## Required Dependencies

To run the frontend tests, you need to install the following dependencies:

```bash
cd web
npm install --save-dev jest @testing-library/react @testing-library/jest-dom @testing-library/user-event @testing-library/react-hooks jest-environment-jsdom @types/jest
```

## Running Tests

After installing the dependencies, add the following scripts to your `package.json`:

```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  }
}
```

Then run:
- `npm test` - Run all tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage report

## Configuration

The following configuration files have been created:
- `jest.config.js` - Jest configuration for Next.js
- `jest.setup.js` - Test environment setup with necessary mocks

## Test Files

Test files are located in `src/__tests__/` directory and follow the naming convention `*.test.ts` or `*.test.tsx`.
