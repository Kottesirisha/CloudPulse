export const SERVICE_TYPES = [
  'Frontend',
  'Backend',
  'API Gateway',
  'Database',
  'Cache',
  'Authentication',
  'Payment',
  'Storage',
  'Other',
];

export const CRITICALITY_LEVELS = ['Low', 'Medium', 'High', 'Critical'];

export const MAX_GRAPH_COORDINATE = 10000;
export const MAX_SERVICES = 1000;
export const MAX_DEPENDENCIES = 5000;
export const MAX_SIMULATION_HISTORY = 100;

/**
 * Demo infrastructure dataset.
 * Edge convention: source depends on target (source -> target).
 */
export const DEMO_SERVICES = [
  {
    name: 'Web Frontend',
    description: 'Customer-facing React web application served via CDN.',
    type: 'Frontend',
    criticality: 'High',
    position: { x: 420, y: 40 },
  },
  {
    name: 'API Gateway',
    description: 'Central entry point for routing, rate limiting, and request aggregation.',
    type: 'API Gateway',
    criticality: 'Critical',
    position: { x: 420, y: 170 },
  },
  {
    name: 'Authentication Service',
    description: 'Handles user login, token issuance, session validation, and identity management.',
    type: 'Authentication',
    criticality: 'Critical',
    position: { x: 140, y: 310 },
  },
  {
    name: 'Order Service',
    description: 'Core backend microservice managing cart checkout, order state, and fulfillment.',
    type: 'Backend',
    criticality: 'Critical',
    position: { x: 420, y: 310 },
  },
  {
    name: 'Payment Service',
    description: 'Processes payment authorization, captures, and refunds via payment gateway.',
    type: 'Payment',
    criticality: 'High',
    position: { x: 700, y: 310 },
  },
  {
    name: 'PostgreSQL Database',
    description: 'Primary relational database storing user accounts, orders, and transactional records.',
    type: 'Database',
    criticality: 'Critical',
    position: { x: 260, y: 470 },
  },
  {
    name: 'Redis Cache',
    description: 'In-memory cache for hot catalog data, rate-limit counters, and session lookups.',
    type: 'Cache',
    criticality: 'Medium',
    position: { x: 520, y: 470 },
  },
  {
    name: 'Notification Service',
    description: 'Asynchronous service dispatching order confirmations and alert emails.',
    type: 'Backend',
    criticality: 'Low',
    position: { x: 780, y: 470 },
  },
];

export const DEMO_DEPENDENCIES = [
  { source: 'Web Frontend', target: 'API Gateway' },
  { source: 'API Gateway', target: 'Authentication Service' },
  { source: 'API Gateway', target: 'Order Service' },
  { source: 'API Gateway', target: 'Payment Service' },
  { source: 'Order Service', target: 'PostgreSQL Database' },
  { source: 'Order Service', target: 'Redis Cache' },
  { source: 'Order Service', target: 'Notification Service' },
  { source: 'Authentication Service', target: 'PostgreSQL Database' },
];
