import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { PersonService } from '@modules/persons/person.service';
import { PersonnelService } from '@modules/personnel/personnel.service';
import { PersonRelationshipsService } from '@modules/person-relationships/person-relationships.service';
import { WebsiteUsersService } from '@modules/website-users/website-users.service';
import { UsersService } from '@modules/users/users.service';
import { createTestApp } from './create-test-app';
import {
  bearer,
  completeAdminRole,
  ensureRbac,
  generateNationalCode,
} from './fixtures/auth.helper';
import {
  personInput,
  identityCompany,
  ADMIN_PASSWORD,
  WEBSITE_PASSWORD,
} from './fixtures/identity.factory';
import { testOtp } from './fixtures/otp.helper';
import { hashToken } from '@modules/auth/challenge.service';
import type { AuthConfig } from '@config/configuration';

interface Tokens {
  accessToken: string;
  refreshToken: string;
}
interface Envelope<T> {
  data: T;
}
describe('Person identity and account isolation', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let persons: PersonService;
  let users: UsersService;
  let website: WebsiteUsersService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    persons = app.get(PersonService);
    users = app.get(UsersService);
    website = app.get(WebsiteUsersService);
    await ensureRbac(prisma);
  });
  afterAll(async () => {
    await app.close();
  });
  const http = () => request(app.getHttpServer() as Server);
  async function pairedAccount(phone: string | null | undefined = undefined) {
    const input = personInput(phone === undefined ? {} : { phone });
    const person = await persons.findOrCreate(input);
    const role = await prisma.base.role.findUniqueOrThrow({ where: { slug: 'user' } });
    const admin = await users.createForPerson(person.id, role.id);
    const web = await website.createForPerson(person.id);
    return { input, person, admin, web };
  }
  async function firstSetup(path: string, nationalCode: string, phone: string, password: string) {
    await http().post(`${path}/first-login/request-otp`).send({ nationalCode }).expect(200);
    const proof = await http()
      .post(`${path}/first-login/verify-otp`)
      .send({ nationalCode, code: testOtp.codeFor(phone) })
      .expect(200);
    const challenge = (proof.body as Envelope<{ challenge: string }>).data.challenge;
    const body = { nationalCode, challenge, password };
    const opposite = path.includes('/website/') ? '/api/v1/admin/auth' : '/api/v1/website/auth';
    await http().post(`${opposite}/first-login/set-password`).send(body).expect(401);
    const setup = await http().post(`${path}/first-login/set-password`).send(body).expect(200);
    await http().post(`${path}/first-login/set-password`).send(body).expect(401);
    return path.includes('/website/')
      ? (setup.body as Envelope<Tokens>).data
      : completeAdminRole(app, (setup.body as Envelope<unknown>).data);
  }
  it('reuses canonical identities without overwriting them or provisioning accounts', async () => {
    const input = personInput({ birthDate: '2000-02-29' });
    const first = await persons.findOrCreate(input);
    expect(await persons.findOrCreate(input)).toEqual(first);
    await expect(persons.findOrCreate({ ...input, firstName: 'Mismatch' })).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(await prisma.base.user.count({ where: { personId: first.id } })).toBe(0);
    expect(await prisma.base.websiteUser.count({ where: { personId: first.id } })).toBe(0);
    await prisma.client.person.delete({ where: { id: first.id } });
    await expect(persons.findOrCreate(input)).rejects.toBeInstanceOf(ConflictException);
  });
  it('serializes concurrent identity reuse to one Person', async () => {
    const input = personInput();
    const result = await Promise.all([persons.findOrCreate(input), persons.findOrCreate(input)]);
    expect(result[0]?.id).toBe(result[1]?.id);
  });
  it('supports multiple companies and dependent-to-employee relationships without creating accounts', async () => {
    const employee = await persons.findOrCreate(personInput());
    const dependent = await persons.findOrCreate(personInput({ phone: null }));
    const company = await identityCompany(prisma);
    const other = await identityCompany(prisma);
    const personnel = app.get(PersonnelService);
    const relations = app.get(PersonRelationshipsService);
    const profile = await personnel.create({
      personId: employee.id,
      companyId: company.id,
      personnelCode: '001',
    });
    await personnel.create({ personId: employee.id, companyId: other.id, personnelCode: '001' });
    await expect(
      personnel.create({ personId: dependent.id, companyId: company.id, personnelCode: '001' }),
    ).rejects.toBeInstanceOf(ConflictException);
    const input = {
      personId: dependent.id,
      relatedPersonId: employee.id,
      type: 'DEPENDENT_OF',
      relationship: 'child',
    };
    await expect(relations.create(input)).rejects.toBeInstanceOf(BadRequestException);
    await personnel.update(profile.id, { status: 'REJECTED' });
    await expect(relations.create(input)).rejects.toBeInstanceOf(BadRequestException);
    await personnel.update(profile.id, { status: 'APPROVED', organizationalStatus: 'REJECTED' });
    const relationship = await relations.create(input);
    expect((await relations.dependents(employee.id)).items.map((row) => row.id)).toContain(
      relationship.id,
    );
    await expect(relations.create(input)).rejects.toBeInstanceOf(ConflictException);
    await expect(
      relations.create({ ...input, relatedPersonId: dependent.id }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      relations.create({ ...input, personId: employee.id, relatedPersonId: dependent.id }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await website.createForPerson(dependent.id);
    expect(
      await prisma.base.user.count({ where: { personId: { in: [employee.id, dependent.id] } } }),
    ).toBe(0);
    await prisma.client.personnelProfile.delete({ where: { id: profile.id } });
    await prisma.base.company.update({ where: { id: other.id }, data: { status: false } });
    expect((await relations.dependents(employee.id)).items).toEqual([]);
    await expect(
      relations.create({
        ...input,
        type: 'DEPENDENT_OF',
        personId: (await persons.findOrCreate(personInput())).id,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it('reserves each account independently and never changes the other account on removal or deactivation', async () => {
    const pair = await pairedAccount();
    const before = await prisma.base.websiteUser.findUniqueOrThrow({ where: { id: pair.web.id } });
    await expect(website.createForPerson(pair.person.id)).rejects.toBeInstanceOf(ConflictException);
    await expect(
      users.createForPerson(pair.person.id, pair.admin.roles[0]!.id),
    ).rejects.toBeInstanceOf(ConflictException);
    await users.changeStatus(pair.admin.id, { status: 'INACTIVE' });
    await users.remove(pair.admin.id);
    expect(await prisma.base.websiteUser.findUniqueOrThrow({ where: { id: pair.web.id } })).toEqual(
      before,
    );
    expect(
      (await prisma.base.person.findUniqueOrThrow({ where: { id: pair.person.id } })).deletedAt,
    ).toBeNull();
  });
  it('refuses activation or restoration through a deleted shared Person', async () => {
    const pair = await pairedAccount();
    await users.changeStatus(pair.admin.id, { status: 'INACTIVE' });
    await prisma.client.person.delete({ where: { id: pair.person.id } });
    await expect(users.changeStatus(pair.admin.id, { status: 'ACTIVE' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await users.remove(pair.admin.id);
    await expect(users.restore(pair.admin.id)).rejects.toBeInstanceOf(BadRequestException);
    expect(
      (await prisma.base.person.findUniqueOrThrow({ where: { id: pair.person.id } })).deletedAt,
    ).not.toBeNull();
  });
  it('uses independent passwords, proofs, sessions and refresh families for the same Person', async () => {
    const pair = await pairedAccount();
    const nationalCode = pair.person.nationalCode;
    const phone = pair.person.phone!;
    const admin = await firstSetup('/api/v1/admin/auth', nationalCode, phone, ADMIN_PASSWORD);
    const web = await firstSetup('/api/v1/website/auth', nationalCode, phone, WEBSITE_PASSWORD);
    await http()
      .post('/api/v1/admin/auth/login/password')
      .send({ nationalCode, password: WEBSITE_PASSWORD })
      .expect(401);
    await http()
      .post('/api/v1/website/auth/login/password')
      .send({ nationalCode, password: ADMIN_PASSWORD })
      .expect(401);
    await http().get('/api/v1/website/auth/me').set(bearer(admin.accessToken)).expect(401);
    await http().get('/api/v1/admin/auth/me').set(bearer(web.accessToken)).expect(401);
    await http()
      .get(`/api/v1/admin/files/private/${randomUUID()}`)
      .set(bearer(web.accessToken))
      .expect(401);
    await http()
      .post('/api/v1/admin/auth/refresh')
      .send({ refreshToken: web.refreshToken })
      .expect(401);
    const rotated = await http()
      .post('/api/v1/website/auth/refresh')
      .send({ refreshToken: web.refreshToken })
      .expect(200);
    const next = (rotated.body as Envelope<Tokens>).data;
    await http()
      .post('/api/v1/website/auth/refresh')
      .send({ refreshToken: web.refreshToken })
      .expect(401);
    await http().get('/api/v1/website/auth/me').set(bearer(next.accessToken)).expect(401);
    await http().get('/api/v1/admin/auth/me').set(bearer(admin.accessToken)).expect(200);
    const webAgain = await http()
      .post('/api/v1/website/auth/login/password')
      .send({ nationalCode, password: WEBSITE_PASSWORD })
      .expect(200);
    await http().post('/api/v1/admin/auth/logout-all').set(bearer(admin.accessToken)).expect(200);
    await http()
      .get('/api/v1/website/auth/me')
      .set(bearer((webAgain.body as Envelope<Tokens>).data.accessToken))
      .expect(200);
  });
  it('invalidates website password proofs when the shared destination phone changes without changing that password', async () => {
    const pair = await pairedAccount();
    const nationalCode = pair.person.nationalCode;
    await http()
      .post('/api/v1/website/auth/first-login/request-otp')
      .send({ nationalCode })
      .expect(200);
    const verified = await http()
      .post('/api/v1/website/auth/first-login/verify-otp')
      .send({ nationalCode, code: testOtp.codeFor(pair.person.phone!) })
      .expect(200);
    await users.update(pair.admin.id, { phone: personInput().phone! });
    await http()
      .post('/api/v1/website/auth/first-login/set-password')
      .send({
        nationalCode,
        challenge: (verified.body as Envelope<{ challenge: string }>).data.challenge,
        password: WEBSITE_PASSWORD,
      })
      .expect(401);
    expect(
      (await prisma.base.websiteUser.findUniqueOrThrow({ where: { id: pair.web.id } })).password,
    ).toBeNull();
  });
  it('returns generic request outcomes and sends no OTP for a Person without a phone', async () => {
    const pair = await pairedAccount(null);
    const unknown = generateNationalCode();
    const available = await http()
      .post('/api/v1/website/auth/identify')
      .send({ nationalCode: pair.person.nationalCode })
      .expect(200);
    const missing = await http()
      .post('/api/v1/website/auth/identify')
      .send({ nationalCode: unknown })
      .expect(200);
    expect((available.body as Envelope<object>).data).toEqual(
      (missing.body as Envelope<object>).data,
    );
    const first = await http()
      .post('/api/v1/website/auth/login/otp/request')
      .send({ nationalCode: pair.person.nationalCode })
      .expect(200);
    const second = await http()
      .post('/api/v1/website/auth/login/otp/request')
      .send({ nationalCode: unknown })
      .expect(200);
    expect((first.body as Envelope<object>).data).toEqual((second.body as Envelope<object>).data);
    expect(await prisma.base.otpVerification.count({ where: { websiteUserId: pair.web.id } })).toBe(
      0,
    );
  });
  it.each(['session', 'refreshToken', 'otpVerification', 'authChallenge'] as const)(
    'enforces exactly one owner on %s at the database boundary',
    async (model) => {
      const pair = await pairedAccount();
      const graph = {
        session: {},
        refreshToken: { tokenHash: randomUUID(), familyId: randomUUID(), expiresAt: new Date() },
        otpVerification: {
          phone: pair.person.phone!,
          codeHash: randomUUID(),
          purpose: 'LOGIN',
          expiresAt: new Date(),
        },
        authChallenge: {
          tokenHash: randomUUID(),
          purpose: 'FORGOT_PASSWORD',
          expiresAt: new Date(),
        },
      };
      const delegate = prisma.base[model] as unknown as { create(args: object): Promise<unknown> };
      await expect(delegate.create({ data: graph[model] })).rejects.toThrow();
      await expect(
        delegate.create({
          data: { ...graph[model], userId: pair.admin.id, websiteUserId: pair.web.id },
        }),
      ).rejects.toThrow();
    },
  );
  it('bounds legacy ADMIN tokens by cutoff, stored hash and original expiry and never accepts untyped website tokens', async () => {
    const pair = await pairedAccount();
    const config = app.get(ConfigService);
    const settings = config.getOrThrow<AuthConfig>('auth');
    const previous = settings.legacyCutoff;
    const cutoff = new Date(Date.now() - 10000);
    settings.legacyCutoff = cutoff.toISOString();
    try {
      const session = await prisma.base.session.create({
        data: { userId: pair.admin.id, createdAt: new Date(cutoff.getTime() - 1000) },
      });
      const iat = Math.floor(cutoff.getTime() / 1000) - 1;
      const jti = randomUUID();
      const access = await app
        .get(JwtService)
        .signAsync(
          { sub: pair.admin.id, sid: session.id, type: 'access', iat },
          { expiresIn: 900 },
        );
      await http().get('/api/v1/admin/auth/me').set(bearer(access)).expect(401);
      const refresh = await app
        .get(JwtService)
        .signAsync(
          { sub: pair.admin.id, sid: session.id, type: 'refresh', jti, iat },
          { secret: config.getOrThrow<string>('jwt.refreshSecret'), expiresIn: 604800 },
        );
      await prisma.base.refreshToken.create({
        data: {
          id: jti,
          userId: pair.admin.id,
          sessionId: session.id,
          createdAt: new Date(cutoff.getTime() - 1000),
          tokenHash: hashToken(refresh),
          familyId: randomUUID(),
          expiresAt: new Date((iat + 604800) * 1000),
        },
      });
      const response = await http()
        .post('/api/v1/admin/auth/refresh')
        .send({ refreshToken: refresh })
        .expect(200);
      expect((response.body as Envelope<object>).data).not.toHaveProperty('accessToken');
      const selected = await completeAdminRole(app, (response.body as Envelope<unknown>).data);
      expect(app.get(JwtService).decode(selected.accessToken)).toMatchObject({
        accountType: 'ADMIN',
        personId: pair.person.id,
        sid: session.id,
        activeRoleId: pair.admin.roles[0]!.id,
      });
      await http().get('/api/v1/admin/auth/me').set(bearer(selected.accessToken)).expect(200);
      const untyped = await app
        .get(JwtService)
        .signAsync({ sub: pair.web.id, sid: session.id, type: 'access', iat }, { expiresIn: 900 });
      await http().get('/api/v1/website/auth/me').set(bearer(untyped)).expect(401);
      const late = await app
        .get(JwtService)
        .signAsync({ sub: pair.admin.id, sid: session.id, type: 'access' }, { expiresIn: 900 });
      await http().get('/api/v1/admin/auth/me').set(bearer(late)).expect(401);
    } finally {
      settings.legacyCutoff = previous;
    }
  });
});
