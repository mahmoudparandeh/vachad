import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PrismaService } from '@/prisma/prisma.service';
import type { ReferenceModel } from '@modules/reference-data/reference.service';
import { bearer } from './auth.helper';

export interface ReferenceInput {
  name: string;
  parentId?: string | null;
  status?: boolean;
}

export function referenceInput(overrides: Partial<ReferenceInput> = {}): ReferenceInput {
  return { name: `مرجع ${randomUUID()}`, ...overrides };
}

export function referencePermissionData() {
  const suffix = randomUUID();
  return { name: `مجوز ${suffix}`, slug: `reference-${suffix}`, deletedAt: new Date() };
}

export function referenceRow(overrides: Partial<ReferenceRow> = {}): ReferenceRow {
  return {
    id: randomUUID(),
    name: `مرجع ${randomUUID()}`,
    parentId: null,
    status: true,
    createdAt: new Date('2026-12-05T00:00:00Z'),
    updatedAt: new Date('2026-12-05T00:00:00Z'),
    deletedAt: null,
    ...overrides,
  };
}

export interface ReferenceRow {
  id: string;
  name: string;
  parentId: string | null;
  status: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface ReferenceRecord {
  id: string;
  name: string;
  parentId: string | null;
  status: boolean;
  createdAt: string;
  updatedAt: string;
  children?: ReferenceRecord[];
}

export interface ReferenceEnvelope<T> {
  success: boolean;
  data: T;
  code?: string;
  message?: string;
}

export interface ReferenceCollection {
  items: ReferenceRecord[];
  meta?: { page: number; limit: number; total: number; totalPages: number };
}

export class ReferenceFixture {
  readonly path: string;
  constructor(
    private readonly app: INestApplication,
    readonly resource: string,
    readonly token: string,
  ) {
    this.path = `/api/v1/admin/${resource}`;
  }
  post(data: object, token = this.token) {
    return request(this.app.getHttpServer() as Server)
      .post(this.path)
      .set(bearer(token))
      .send(data);
  }
  get(id: string, token = this.token) {
    return request(this.app.getHttpServer() as Server)
      .get(`${this.path}/${id}`)
      .set(bearer(token));
  }
  list(query: Record<string, unknown> = {}, token = this.token) {
    return request(this.app.getHttpServer() as Server)
      .get(this.path)
      .set(bearer(token))
      .query(query);
  }
  all(query: Record<string, unknown> = {}, token = this.token) {
    return request(this.app.getHttpServer() as Server)
      .get(`${this.path}/all`)
      .set(bearer(token))
      .query(query);
  }
  patch(id: string, data: object, token = this.token) {
    return request(this.app.getHttpServer() as Server)
      .patch(`${this.path}/${id}`)
      .set(bearer(token))
      .send(data);
  }
  remove(id: string, token = this.token) {
    return request(this.app.getHttpServer() as Server)
      .delete(`${this.path}/${id}`)
      .set(bearer(token));
  }
  async create(overrides: Partial<ReferenceInput> = {}): Promise<ReferenceRecord> {
    const response = await this.post(referenceInput(overrides)).expect(201);
    return (response.body as ReferenceEnvelope<ReferenceRecord>).data;
  }
  async tree() {
    const prefix = randomUUID();
    const root = await this.create({ name: `${prefix} root` });
    const child = await this.create({ name: `${prefix} child`, parentId: root.id });
    const grandchild = await this.create({ name: `${prefix} grandchild`, parentId: child.id });
    return { prefix, root, child, grandchild };
  }
}

/** Only used after createTestApp has verified the dedicated disposable DB. */
export async function referenceBatch(prisma: PrismaService, model: ReferenceModel, count: number) {
  const prefix = randomUUID();
  const rows = Array.from({ length: count }, (_, index) =>
    referenceRow({ name: `${prefix} ${String(index).padStart(3, '0')}` }),
  );
  await prisma.base[model].createMany({ data: rows });
  return { prefix, rows };
}
