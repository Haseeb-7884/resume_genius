import * as actions from '@/lib/adminActions';
import { TemplateSlot } from '@/lib/templateStyle';

// The full set of things the admin Spark assistant is allowed to do —
// "read" tools execute immediately and feed results back to the model;
// "write" tools always stop and hand back a preview for the admin to
// confirm or cancel before anything actually happens (see
// /api/admin/spark-chat and /api/admin/spark-chat/execute).

export const READ_TOOL_NAMES = ['get_stats', 'list_users', 'get_user', 'list_template_configs'] as const;
export const WRITE_TOOL_NAMES = [
  'set_user_suspended',
  'delete_user',
  'set_access_level',
  'set_user_permission',
  'update_template_style',
] as const;

export type ReadToolName = (typeof READ_TOOL_NAMES)[number];
export type WriteToolName = (typeof WRITE_TOOL_NAMES)[number];

export const ADMIN_TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'get_stats',
      description: 'Site-wide counts: total, premium, free, and suspended users.',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_users',
      description: 'List up to 50 users, optionally filtered by tier/suspended/accessLevel. Use this to find who matches a description before acting on anyone.',
      parameters: {
        type: 'object',
        properties: {
          tier: { type: 'string', enum: ['free', 'premium'] },
          suspended: { type: 'boolean' },
          accessLevel: { type: 'string', enum: ['full', 'medium', 'limited'] },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_user',
      description: 'Look up one user by exact email.',
      parameters: {
        type: 'object',
        properties: { email: { type: 'string' } },
        required: ['email'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_template_configs',
      description: 'Current font/accent color/sidebar settings for the 3 templates (minimal, executive, modern).',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'set_user_suspended',
      description: 'Draft suspending/unsuspending one user by email (admin confirms before it applies). Suspending blocks login and ends their session immediately.',
      parameters: {
        type: 'object',
        properties: {
          email: { type: 'string' },
          suspended: { type: 'boolean' },
        },
        required: ['email', 'suspended'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_user',
      description: 'Draft permanently deleting one user by email plus their resumes/profile (admin confirms before it applies). Cannot be undone once confirmed.',
      parameters: {
        type: 'object',
        properties: { email: { type: 'string' } },
        required: ['email'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'set_access_level',
      description: 'Draft an access-level change for one user by email (admin confirms before it applies). "full" unlocks everything, upgrades to Premium, permanent. "medium" = per-feature toggles. "limited" = standard free/premium rules.',
      parameters: {
        type: 'object',
        properties: {
          email: { type: 'string' },
          accessLevel: { type: 'string', enum: ['full', 'medium', 'limited'] },
        },
        required: ['email', 'accessLevel'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'set_user_permission',
      description: 'Draft toggling one feature permission for one user by email (admin confirms before it applies). Only active while their access level is "medium".',
      parameters: {
        type: 'object',
        properties: {
          email: { type: 'string' },
          key: { type: 'string', enum: ['templateExecutive', 'templateModern', 'buildWithProfile', 'pdfExport', 'aiAccess', 'atsFullInsights'] },
          value: { type: 'boolean' },
        },
        required: ['email', 'key', 'value'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_template_style',
      description: 'Draft a font/accent-color/sidebar change for one template slot (admin confirms before it applies).',
      parameters: {
        type: 'object',
        properties: {
          slot: { type: 'string', enum: ['minimal', 'executive', 'modern'] },
          fontFamily: { type: 'string', enum: ['inter', 'georgia', 'times', 'garamond', 'helvetica'] },
          accentColor: { type: 'string', description: 'Hex color like #00C2A8' },
          sidebarPosition: { type: 'string', enum: ['left', 'right'] },
        },
        required: ['slot'],
      },
    },
  },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Args = Record<string, any>;

export async function runReadTool(name: string, args: Args): Promise<unknown> {
  switch (name as ReadToolName) {
    case 'get_stats':
      return actions.getStats();
    case 'list_users':
      return actions.listUsers(args || {});
    case 'get_user':
      return actions.getUserByEmail(args.email);
    case 'list_template_configs':
      return actions.listTemplateConfigs();
    default:
      throw new Error(`Unknown read tool: ${name}`);
  }
}

export async function previewWriteTool(name: string, args: Args): Promise<string> {
  switch (name as WriteToolName) {
    case 'set_user_suspended':
      return actions.previewSetUserSuspended(args.email, !!args.suspended);
    case 'delete_user':
      return actions.previewDeleteUser(args.email);
    case 'set_access_level':
      return actions.previewSetAccessLevel(args.email, args.accessLevel);
    case 'set_user_permission':
      return actions.previewSetUserPermission(args.email, args.key, !!args.value);
    case 'update_template_style':
      return actions.previewUpdateTemplateStyle(args.slot as TemplateSlot, args);
    default:
      throw new Error(`Unknown write tool: ${name}`);
  }
}

export async function applyWriteTool(name: string, args: Args): Promise<string> {
  switch (name as WriteToolName) {
    case 'set_user_suspended':
      return actions.applySetUserSuspended(args.email, !!args.suspended);
    case 'delete_user':
      return actions.applyDeleteUser(args.email);
    case 'set_access_level':
      return actions.applySetAccessLevel(args.email, args.accessLevel);
    case 'set_user_permission':
      return actions.applySetUserPermission(args.email, args.key, !!args.value);
    case 'update_template_style':
      return actions.applyUpdateTemplateStyle(args.slot as TemplateSlot, args);
    default:
      throw new Error(`Unknown write tool: ${name}`);
  }
}
