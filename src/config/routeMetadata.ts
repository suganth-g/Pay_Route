import { getGatewayById } from '../services/gatewayService'
import { getMerchantById } from '../services/merchantService'

export interface BreadcrumbItem {
  label: string
  path?: string
}

export interface RouteMeta {
  path: string
  title: string
  description: string
  breadcrumbs: BreadcrumbItem[]
  searchable?: boolean
}

export const APP_ROUTE_METAS: RouteMeta[] = [
  {
    path: '/overview',
    title: 'Overview',
    description: 'Payment orchestration overview and simulated telemetry',
    breadcrumbs: [{ label: 'PayRoute', path: '/overview' }, { label: 'Overview' }],
    searchable: true,
  },
  {
    path: '/payments',
    title: 'Payments',
    description: 'Manage orchestration payment records and statuses',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Payments' }],
    searchable: true,
  },
  {
    path: '/simulator',
    title: 'Payment Simulator',
    description: 'Simulate deterministic payment processing and lifecycle stages',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Payment Simulator' }],
    searchable: true,
  },
  {
    path: '/transactions',
    title: 'Transactions',
    description: 'Inspect simulated transaction ledger and journey timelines',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Transactions' }],
    searchable: true,
  },
  {
    path: '/refunds',
    title: 'Refund Management',
    description: 'Initiate and audit simulated full and partial refunds',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Refund Management' }],
    searchable: true,
  },
  {
    path: '/gateways',
    title: 'Gateway Management',
    description: 'Configure simulated gateways, limits, fees, and weights',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Gateway Management' }],
    searchable: true,
  },
  {
    path: '/routing',
    title: 'Intelligent Routing',
    description: 'Simulate and inspect multi-strategy gateway routing',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Intelligent Routing' }],
    searchable: true,
  },
  {
    path: '/routing/engine',
    title: 'Routing Engine',
    description: 'Configure global routing strategy and scoring weights',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Intelligent Routing', path: '/routing' },
      { label: 'Routing Engine' },
    ],
    searchable: true,
  },
  {
    path: '/routing/rules',
    title: 'Routing Rules',
    description: 'Configure priority-ordered custom payment routing rules',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Intelligent Routing', path: '/routing' },
      { label: 'Routing Rules' },
    ],
    searchable: true,
  },
  {
    path: '/routing/performance',
    title: 'Gateway Performance Intelligence',
    description: 'Compare gateway routing scores, latencies, and error rates',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Intelligent Routing', path: '/routing' },
      { label: 'Gateway Performance' },
    ],
    searchable: true,
  },
  {
    path: '/routing/failover',
    title: 'Gateway Failover',
    description: 'Configure primary/backup failover and retry policies',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Intelligent Routing', path: '/routing' },
      { label: 'Failover Policy' },
    ],
    searchable: true,
  },
  {
    path: '/routing/circuit-breaker',
    title: 'Circuit Breaker Management',
    description: 'Manage CLOSED, OPEN, and HALF_OPEN gateway circuit breakers',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Intelligent Routing', path: '/routing' },
      { label: 'Circuit Breakers' },
    ],
    searchable: true,
  },
  {
    path: '/routing/analytics',
    title: 'Routing Analytics',
    description: 'Analyze routing strategy utilization and gateway distribution',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Intelligent Routing', path: '/routing' },
      { label: 'Routing Analytics' },
    ],
    searchable: true,
  },
  {
    path: '/routing/simulator',
    title: 'Routing Simulator',
    description: 'Interactive routing simulator and decision trace viewer',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Intelligent Routing', path: '/routing' },
      { label: 'Interactive Simulator' },
    ],
    searchable: true,
  },
  {
    path: '/routing/history',
    title: 'Routing History',
    description: 'Audit and inspect historical routing decisions',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Intelligent Routing', path: '/routing' },
      { label: 'Routing History' },
    ],
    searchable: true,
  },
  {
    path: '/gateway-health',
    title: 'Gateway Health',
    description: 'Monitor simulated gateway availability, latency, and health scores',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Gateway Health' }],
    searchable: true,
  },
  {
    path: '/failover',
    title: 'Gateway Failover',
    description: 'Configure retries, exponential backoff, and circuit breakers',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Gateway Failover' }],
    searchable: true,
  },
  {
    path: '/gateway-analytics',
    title: 'Gateway Analytics',
    description: 'Analyze gateway-wise volume, success rate, and fees',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Gateway Analytics' }],
    searchable: true,
  },
  {
    path: '/analytics',
    title: 'Analytics',
    description: 'Simulated payment analytics across merchants, methods, and gateways',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Analytics' }],
    searchable: true,
  },
  {
    path: '/merchants',
    title: 'Merchants',
    description: 'Manage merchant profiles, statuses, and transaction volumes',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Merchants' }],
    searchable: true,
  },
  {
    path: '/merchants/onboarding',
    title: 'Merchant Onboarding',
    description: '5-step simulated merchant onboarding wizard',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Merchants', path: '/merchants' },
      { label: 'Onboarding' },
    ],
    searchable: true,
  },
  {
    path: '/merchants/verification',
    title: 'Merchant Verification',
    description: 'Review and approve simulated merchant onboarding applications',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Merchants', path: '/merchants' },
      { label: 'Verification' },
    ],
    searchable: true,
  },
  {
    path: '/merchants/groups',
    title: 'Merchant Groups',
    description: 'Group merchants with shared routing strategies and fees',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Merchants', path: '/merchants' },
      { label: 'Groups' },
    ],
    searchable: true,
  },
  {
    path: '/merchants/analytics',
    title: 'Merchant Analytics',
    description: 'Analyze merchant volume, refunds, and method mix',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Merchants', path: '/merchants' },
      { label: 'Analytics' },
    ],
    searchable: true,
  },
  {
    path: '/merchants/audit-logs',
    title: 'Merchant Audit Logs',
    description: 'Append-only simulated merchant activity and config audit log',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Merchants', path: '/merchants' },
      { label: 'Audit Logs' },
    ],
    searchable: true,
  },
  {
    path: '/risk',
    title: 'Risk & Fraud',
    description: 'Monitor simulated risk scores, velocity triggers, and fraud telemetry',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Risk & Fraud' }],
    searchable: true,
  },
  {
    path: '/risk/alerts',
    title: 'Fraud Alerts',
    description: 'Investigate and resolve flagged or blocked transactions',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Risk & Fraud', path: '/risk' },
      { label: 'Fraud Alerts' },
    ],
    searchable: true,
  },
  {
    path: '/risk/rules',
    title: 'Risk Rules',
    description: 'Configure priority-ordered fraud detection rules and actions',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Risk & Fraud', path: '/risk' },
      { label: 'Risk Rules' },
    ],
    searchable: true,
  },
  {
    path: '/risk/lists',
    title: 'Blocklist & Allowlist',
    description: 'Manage entity allowlist and blocklist risk overrides',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Risk & Fraud', path: '/risk' },
      { label: 'Blocklist & Allowlist' },
    ],
    searchable: true,
  },
  {
    path: '/risk/simulator',
    title: 'Risk Simulator',
    description: 'Simulate transaction risk scoring and triggered rule traces',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Risk & Fraud', path: '/risk' },
      { label: 'Risk Simulator' },
    ],
    searchable: true,
  },
  {
    path: '/reconciliation',
    title: 'Reconciliation',
    description: 'Financial reconciliation dashboard and simulated matching engine',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Reconciliation' }],
    searchable: true,
  },
  {
    path: '/reconciliation/records',
    title: 'Reconciliation Records',
    description: 'Search, compare, and resolve transaction-to-settlement records',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Reconciliation', path: '/reconciliation' },
      { label: 'Records' },
    ],
    searchable: true,
  },
  {
    path: '/reconciliation/discrepancies',
    title: 'Discrepancy Management',
    description: 'Assign, investigate, escalate, and resolve financial discrepancies',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Reconciliation', path: '/reconciliation' },
      { label: 'Discrepancies' },
    ],
    searchable: true,
  },
  {
    path: '/reconciliation/reports',
    title: 'Financial Reports',
    description: 'Generate and export simulated reconciliation and settlement reports',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Reconciliation', path: '/reconciliation' },
      { label: 'Reports' },
    ],
    searchable: true,
  },
  {
    path: '/reconciliation/audit-logs',
    title: 'Reconciliation Audit Logs',
    description: 'Audit trail for reconciliation, discrepancy, and settlement actions',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Reconciliation', path: '/reconciliation' },
      { label: 'Audit Logs' },
    ],
    searchable: true,
  },
  {
    path: '/settlements',
    title: 'Settlements',
    description: 'Manage simulated settlement lifecycles and fee breakdowns',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Settlements' }],
    searchable: true,
  },
  {
    path: '/settlements/batches',
    title: 'Settlement Batches',
    description: 'Create, validate, and simulate settlement batch processing',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Settlements', path: '/settlements' },
      { label: 'Batches' },
    ],
    searchable: true,
  },
  {
    path: '/settlements/configuration',
    title: 'Settlement Configuration',
    description: 'Configure merchant settlement schedules, delays, fees, and holds',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Settlements', path: '/settlements' },
      { label: 'Configuration' },
    ],
    searchable: true,
  },
  {
    path: '/settlements/gateway-analytics',
    title: 'Gateway Settlement Analytics',
    description: 'Analyze gateway-wise gross, net, fee, refund, and delay metrics',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Settlements', path: '/settlements' },
      { label: 'Gateway Analytics' },
    ],
    searchable: true,
  },
  {
    path: '/settlements/calendar',
    title: 'Settlement Calendar',
    description: 'Interactive daily settlement schedule and batch calendar',
    breadcrumbs: [
      { label: 'PayRoute', path: '/' },
      { label: 'Settlements', path: '/settlements' },
      { label: 'Calendar' },
    ],
    searchable: true,
  },
  {
    path: '/developer',
    title: 'Developer Portal',
    description: 'Simulated API keys, explorer, webhooks, rate limits, and docs',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal' }],
    searchable: true,
  },
  {
    path: '/developer/api-keys',
    title: 'API Keys',
    description: 'Generate and manage masked simulated API keys',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'API Keys' }],
    searchable: true,
  },
  {
    path: '/developer/api-explorer',
    title: 'API Explorer',
    description: 'Execute simulated local v1 API requests',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'API Explorer' }],
    searchable: true,
  },
  {
    path: '/developer/webhooks',
    title: 'Webhooks',
    description: 'Configure simulated webhook endpoints and subscriptions',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'Webhooks' }],
    searchable: true,
  },
  {
    path: '/developer/webhook-events',
    title: 'Webhook Events',
    description: 'Generate and inspect simulated webhook event payloads',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'Webhook Events' }],
    searchable: true,
  },
  {
    path: '/developer/webhook-deliveries',
    title: 'Webhook Deliveries',
    description: 'Simulate deliveries, retries, backoff, and exhaustion',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'Deliveries' }],
    searchable: true,
  },
  {
    path: '/developer/webhook-security',
    title: 'Webhook Security',
    description: 'HMAC-SHA256 signing, verification, and replay demo',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'Security' }],
    searchable: true,
  },
  {
    path: '/developer/api-logs',
    title: 'API Logs',
    description: 'Monitor and export simulated API request logs',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'API Logs' }],
    searchable: true,
  },
  {
    path: '/developer/rate-limits',
    title: 'Rate Limits',
    description: 'Configure and simulate HTTP 429 rate-limit quotas',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'Rate Limits' }],
    searchable: true,
  },
  {
    path: '/developer/documentation',
    title: 'API Documentation',
    description: 'Simulated PayRoute v1 endpoint and event reference',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'Documentation' }],
    searchable: true,
  },
  {
    path: '/developer/sdks',
    title: 'SDK Examples',
    description: 'Illustrative JavaScript, TypeScript, Java, and Python snippets',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'SDK Examples' }],
    searchable: true,
  },
  {
    path: '/developer/errors',
    title: 'Error Catalog',
    description: 'Standardized simulated API error codes and resolutions',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'Error Catalog' }],
    searchable: true,
  },
  {
    path: '/developer/settings',
    title: 'Developer Settings',
    description: 'Configure sandbox environment defaults and reset demo data',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'Settings' }],
    searchable: true,
  },
  {
    path: '/developer/audit-logs',
    title: 'Developer Audit Logs',
    description: 'Activity trail for keys, webhooks, retries, and quotas',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Developer Portal', path: '/developer' }, { label: 'Audit Logs' }],
    searchable: true,
  },
  {
    path: '/settings',
    title: 'Settings',
    description: 'Configure PayRoute workspace, appearance, and display preferences',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Settings' }],
    searchable: true,
  },
  {
    path: '/login',
    title: 'Sign In',
    description: 'Full-screen PayRoute login UI (Spring Boot auth placeholder)',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Sign In' }],
    searchable: true,
  },
]

export function getRouteMetadata(pathname: string): RouteMeta {
  if (pathname.startsWith('/payments/')) {
    const id = decodeURIComponent(pathname.replace('/payments/', ''))
    return {
      path: pathname,
      title: 'Payment Details',
      description: `Payment record ${id}`,
      breadcrumbs: [
        { label: 'PayRoute', path: '/' },
        { label: 'Payments', path: '/payments' },
        { label: id || 'Payment Details' },
      ],
    }
  }

  if (pathname.startsWith('/gateways/')) {
    const id = decodeURIComponent(pathname.replace('/gateways/', ''))
    const gateway = getGatewayById(id)
    const gwTitle = gateway ? `${gateway.name} (Gateway Details)` : 'Gateway Details'
    return {
      path: pathname,
      title: gateway ? gateway.name : 'Gateway Details',
      description: gwTitle,
      breadcrumbs: [
        { label: 'PayRoute', path: '/' },
        { label: 'Gateway Management', path: '/gateways' },
        { label: gateway ? gateway.name : 'Gateway Details' },
      ],
    }
  }

  if (pathname.startsWith('/merchants/')) {
    const subRoutes = [
      '/merchants/onboarding',
      '/merchants/verification',
      '/merchants/groups',
      '/merchants/analytics',
      '/merchants/audit-logs',
    ]
    if (!subRoutes.includes(pathname)) {
      const id = decodeURIComponent(pathname.replace('/merchants/', ''))
      const merchant = getMerchantById(id)
      return {
        path: pathname,
        title: merchant ? merchant.merchantName : 'Merchant Profile',
        description: `Merchant profile ${id}`,
        breadcrumbs: [
          { label: 'PayRoute', path: '/' },
          { label: 'Merchants', path: '/merchants' },
          { label: merchant ? merchant.merchantName : id },
        ],
      }
    }
  }

  if (pathname === '/') {
    const loginMeta = APP_ROUTE_METAS.find((r) => r.path === '/login')
    if (loginMeta) return loginMeta
  }

  if (pathname === '/routing-rules') {
    const rulesMeta = APP_ROUTE_METAS.find((r) => r.path === '/routing/rules')
    if (rulesMeta) return rulesMeta
  }

  const exact = APP_ROUTE_METAS.find((r) => r.path === pathname)
  if (exact) return exact

  return {
    path: pathname,
    title: 'Page Not Found',
    description: 'Unknown route',
    breadcrumbs: [{ label: 'PayRoute', path: '/' }, { label: 'Unknown Route' }],
  }
}
