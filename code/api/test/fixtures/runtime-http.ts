import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { OpenAPIObject, OperationObject } from '@nestjs/swagger';

export interface RuntimeCase {
  method: string;
  path: string;
  scenario: string;
  expected: number;
  actual: number;
}

export interface RuntimeOptions {
  params?: Record<string, string>;
  query?: Record<string, string | number | boolean>;
  token?: string;
  body?: unknown;
  form?: FormData;
}

/** Real TCP requests; reports retain route templates and labels, never payloads or tokens. */
export class RuntimeHttp {
  readonly cases: RuntimeCase[] = [];
  readonly operations: Array<{ method: string; path: string; operation: OperationObject }> = [];

  constructor(readonly baseUrl: string) {}

  inventory(document: OpenAPIObject) {
    for (const [path, item] of Object.entries(document.paths)) {
      for (const method of ['get', 'post', 'patch', 'put', 'delete'] as const) {
        const operation = item?.[method];
        if (operation) this.operations.push({ method: method.toUpperCase(), path, operation });
      }
    }
  }

  async check(
    method: string,
    path: string,
    expected: number,
    scenario: string,
    options: RuntimeOptions = {},
  ): Promise<Response> {
    let target = path;
    for (const [name, value] of Object.entries(options.params ?? {}))
      target = target.replace(`{${name}}`, encodeURIComponent(value));
    const query = new URLSearchParams(
      Object.entries(options.query ?? {}).map(([key, value]) => [key, String(value)]),
    );
    const headers: Record<string, string> = {};
    if (options.token) headers.Authorization = `Bearer ${options.token}`;
    const init: RequestInit = { method, headers, signal: AbortSignal.timeout(15000) };
    if (options.form) init.body = options.form;
    else if (options.body !== undefined) {
      headers['content-type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
    const response = await fetch(`${this.baseUrl}${target}${query.size ? `?${query}` : ''}`, init);
    this.cases.push({ method, path, scenario, expected, actual: response.status });
    assert.equal(response.status, expected, `${method} ${path}: ${scenario}`);
    assert.ok(response.status < 500, `${method} ${path} returned a server failure`);
    if (expected >= 400) {
      const error = (await response.clone().json()) as { success: boolean; code: string };
      assert.equal(error.success, false);
      assert.equal(typeof error.code, 'string');
    }
    return response;
  }

  async data<T>(response: Response): Promise<T> {
    // Parse in this realm too: Node fetch JSON objects otherwise cross Jest's VM boundary.
    const body = JSON.parse(await response.text()) as { success: boolean; data: T };
    assert.equal(body.success, true);
    return body.data;
  }

  async json<T>(
    method: string,
    path: string,
    expected: number,
    scenario: string,
    options: RuntimeOptions = {},
  ): Promise<T> {
    return this.data<T>(await this.check(method, path, expected, scenario, options));
  }

  assertComplete() {
    assert.ok(this.operations.length > 0, 'live OpenAPI inventory is empty');
    for (const { method, path, operation } of this.operations) {
      const cases = this.cases.filter((item) => item.method === method && item.path === path);
      assert.ok(
        cases.some((item) => item.actual >= 200 && item.actual < 300),
        `Missing successful real HTTP coverage: ${method} ${path}`,
      );
      assert.ok(
        cases.some((item) => item.actual >= 400 && item.actual < 500) || path.endsWith('/health'),
        `Missing error HTTP coverage: ${method} ${path}`,
      );
      if (operation.security?.length)
        assert.ok(
          cases.some((item) => item.expected === 401),
          `Missing authentication boundary: ${method} ${path}`,
        );
      assert.ok(cases.every((item) => item.actual === item.expected && item.actual < 500));
    }
  }

  writeReport(passed: boolean) {
    const rows = this.operations.map(({ method, path }) => {
      const cases = this.cases.filter((item) => item.method === method && item.path === path);
      const success = cases.some((item) => item.actual >= 200 && item.actual < 300);
      const result = !success ? 'BLOCKED: no successful request' : passed ? 'PASS' : 'INCOMPLETE';
      const details = cases
        .map((item) => `${item.scenario}: ${item.expected} → ${item.actual}`)
        .join('; ');
      return `| ${method} | \`${path}\` | ${details || 'not exercised'} | ${result} |`;
    });
    const supplemental = this.cases
      .filter(
        (item) => !this.operations.some((op) => op.method === item.method && op.path === item.path),
      )
      .map(
        (item) =>
          `- ${item.method} \`${item.path}\`: ${item.scenario}, ${item.expected} → ${item.actual}`,
      );
    const report = [
      '# API runtime verification',
      '',
      `Generated: ${new Date().toISOString()}. Overall result: **${passed ? 'PASS' : 'FAIL / INCOMPLETE'}**.`,
      '',
      `Inventory: **${this.operations.length} OpenAPI operations**; **${this.cases.length} real HTTP requests**.`,
      '',
      'The harness imports the fresh production build in `dist`, applies the production bootstrap, and listens on an ephemeral loopback TCP port. It uses PostgreSQL `localhost:55432/vachad_test` and guarded `storage/test/public` / `storage/test/private` roots. The dedicated file and connected database identity are checked before migrations or fixtures. It never resets, truncates, or targets the development database. Existing test rows/files are retained; this run uses unique fixture identities and soft deletion only.',
      '',
      'Only the outbound SMS adapter is replaced with the existing test adapter; authentication, sessions, authorization, DTO transformation, Prisma queries, hierarchy locks, file storage, binary delivery and HTTP transport are real. The isolated app has an increased request budget; separate security suites exercise the actual rate limits. No paid vendor is contacted. Successful status assertions are followed by response/body or persistence assertions in the harness; any later assertion failure marks the entire report incomplete.',
      '',
      `Verified isolated base URL for this run: \`${this.baseUrl}\` (closed after verification). The user-facing development server is verified separately in the incident report.`,
      '',
      '| Method | Operation | Exercised cases: expected → actual HTTP status | Result |',
      '| --- | --- | --- | --- |',
      ...rows,
      '',
      '## Supplemental delivery checks',
      '',
      ...supplemental,
      '',
      'External SMS delivery is intentionally not tested; no real vendor credentials or paid service is used. OTP behavior is exercised over HTTP with the test-only outbound adapter. No endpoint is exempted from successful real HTTP coverage.',
      '',
    ].join('\n');
    const path = 'doc/reports/api-runtime-latest.md';
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, report);
  }
}
