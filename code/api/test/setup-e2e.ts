import { loadTestEnvironment } from './test-environment';

// Load the isolated test environment before AppModule (and ConfigModule) load.
loadTestEnvironment();
