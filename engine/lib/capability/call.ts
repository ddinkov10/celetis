import { z } from 'zod';
import type { Host } from '../config/core.ts';
import type { HostCall, HostResult, JsonValue } from './dispatch-record.ts';

const json = z.json() as z.ZodType<JsonValue>;
// zod drops an own `__proto__` key of a record, so the call would differ from the call that the host runs.
const args = z
  .custom<object>((value) => value === null || typeof value !== 'object' || !Object.hasOwn(value, '__proto__'))
  .pipe(z.record(z.string(), json));

const claudeCall = z.looseObject({
  session_id: z.string(),
  tool_use_id: z.string(),
  tool_name: z.string(),
  tool_input: args,
  agent_id: z.string().optional(),
});
const claudeResult = z.union([
  z.looseObject({ tool_response: json }).transform((value): HostResult => ({ ok: true, result: value.tool_response })),
  z.looseObject({ error: z.string() }).transform((value): HostResult => ({ ok: false, error: value.error })),
]);
const opencodeCall = z.looseObject({ sessionID: z.string(), id: z.string(), tool: z.string(), input: args });
const opencodeResult = z.union([
  z
    .looseObject({ status: z.literal('completed'), result: json })
    .transform((value): HostResult => ({ ok: true, result: value.result })),
  z
    .looseObject({ status: z.literal('error'), error: z.string() })
    .transform((value): HostResult => ({ ok: false, error: value.error })),
]);

function callOf(host: Host, value: unknown): HostCall | null {
  if (host === 'claude') {
    const parsed = claudeCall.safeParse(value);
    return parsed.success
      ? {
          session: parsed.data.session_id,
          call: parsed.data.tool_use_id,
          tool: parsed.data.tool_name,
          arguments: parsed.data.tool_input,
          fromChild: parsed.data.agent_id !== undefined,
        }
      : null;
  }
  if (host === 'opencode') {
    const parsed = opencodeCall.safeParse(value);
    return parsed.success
      ? {
          session: parsed.data.sessionID,
          call: parsed.data.id,
          tool: parsed.data.tool,
          arguments: parsed.data.input,
          fromChild: false,
        }
      : null;
  }
  return null;
}

export function parseHookInput(
  host: Host,
  event: 'before' | 'after',
  value: unknown,
): { call: HostCall; result: HostResult | null } | null {
  const call = callOf(host, value);
  if (call === null) return null;
  if (event === 'before') return { call, result: null };
  const result = (host === 'claude' ? claudeResult : opencodeResult).safeParse(value);
  return result.success ? { call, result: result.data } : null;
}
