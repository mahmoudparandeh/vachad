import assert from 'node:assert/strict';
import type { PrismaService } from '@/prisma/prisma.service';
import type { TestOtpProvider } from './otp.helper';
import { createTestUser } from './auth.helper';
import { personInput, ADMIN_PASSWORD, WEBSITE_PASSWORD } from './identity.factory';
import type { RuntimeHttp } from './runtime-http';
import { selectRuntimeRole } from './role-auth-runtime';
interface Tokens {
  accessToken: string;
  refreshToken: string;
}

/** Complete real-HTTP contract for each explicit context, driven by the live route inventory. */
export async function verifyIdentityAuth(
  http: RuntimeHttp,
  prisma: PrismaService,
  otp: TestOtpProvider,
) {
  for (const context of ['ADMIN', 'WEBSITE'] as const) {
    const path = context === 'ADMIN' ? '/api/v1/admin/auth' : '/api/v1/website/auth';
    const input = personInput();
    let id: string;
    let personId: string;
    if (context === 'ADMIN') {
      const user = await createTestUser(prisma, {
        roleSlug: 'user',
        nationalCode: input.nationalCode,
        phone: input.phone!,
        firstName: input.firstName,
        lastName: input.lastName,
      });
      id = user.id;
      personId = (await prisma.base.user.findUniqueOrThrow({ where: { id } })).personId!;
    } else {
      const person = await prisma.base.person.create({ data: { ...input, birthDate: null } });
      const account = await prisma.base.websiteUser.create({ data: { personId: person.id } });
      id = account.id;
      personId = person.id;
      assert.equal(await prisma.base.user.count({ where: { personId } }), 0);
    }
    const nationalCode = input.nationalCode;
    const password = context === 'ADMIN' ? ADMIN_PASSWORD : WEBSITE_PASSWORD;
    const owner =
      context === 'ADMIN'
        ? { userId: id, websiteUserId: null }
        : { userId: null, websiteUserId: id };
    const identify = await http.json<{ flow: string; methods: string[] }>(
      'POST',
      `${path}/identify`,
      200,
      'generic context identification',
      { body: { nationalCode } },
    );
    assert.deepEqual(identify, { flow: 'CONTINUE', methods: ['PASSWORD', 'OTP'] });
    await http.check('POST', `${path}/first-login/request-otp`, 200, 'first password delivery', {
      body: { nationalCode },
    });
    const first = await http.json<{ challenge: string }>(
      'POST',
      `${path}/first-login/verify-otp`,
      200,
      'verified first password proof',
      { body: { nationalCode, code: otp.codeFor(input.phone!) } },
    );
    const setup = { nationalCode, challenge: first.challenge, password };
    const createdPrimary = await http.json<Tokens>(
      'POST',
      `${path}/first-login/set-password`,
      200,
      'set independent account password',
      { body: setup },
    );
    const created =
      context === 'ADMIN' ? await selectRuntimeRole(http, createdPrimary, path) : createdPrimary;
    await http.check('POST', `${path}/first-login/set-password`, 401, 'single-use proof replay', {
      body: setup,
    });
    const loginPrimary = await http.json<Tokens>(
      'POST',
      `${path}/login/password`,
      200,
      'context password login',
      { body: { nationalCode, password } },
    );
    const login =
      context === 'ADMIN' ? await selectRuntimeRole(http, loginPrimary, path) : loginPrimary;
    const me = await http.json<{
      id: string;
      personId: string;
      accountType: string;
      role?: unknown;
    }>('GET', `${path}/me`, 200, 'context-specific identity response', {
      token: login.accessToken,
    });
    assert.equal(me.id, id);
    assert.equal(me.personId, personId);
    assert.equal(me.accountType, context);
    if (context === 'WEBSITE') assert.equal(me.role, undefined);
    const other = context === 'ADMIN' ? '/api/v1/website/auth' : '/api/v1/admin/auth';
    await http.check('GET', `${other}/me`, 401, 'opposite account token denied', {
      token: login.accessToken,
    });
    await http.check('POST', `${other}/refresh`, 401, 'opposite refresh denied', {
      body: { refreshToken: login.refreshToken },
    });
    await prisma.base.otpVerification.updateMany({
      where: owner,
      data: { createdAt: new Date(0) },
    });
    await http.check('POST', `${path}/login/otp/request`, 200, 'context login OTP', {
      body: { nationalCode },
    });
    const otpPrimary = await http.json<Tokens>(
      'POST',
      `${path}/login/otp/verify`,
      200,
      'context OTP token issuance',
      { body: { nationalCode, code: otp.codeFor(input.phone!) } },
    );
    const otpTokens =
      context === 'ADMIN' ? await selectRuntimeRole(http, otpPrimary, path) : otpPrimary;
    const rotated = await http.json<Tokens>(
      'POST',
      `${path}/refresh`,
      200,
      'rotate context refresh family',
      { body: { refreshToken: otpTokens.refreshToken } },
    );
    await http.check('POST', `${path}/logout`, 200, 'revoke current context session', {
      token: rotated.accessToken,
    });
    await http.check('GET', `${path}/me`, 401, 'logout invalidates current access', {
      token: rotated.accessToken,
    });
    await http.check('POST', `${path}/logout-all`, 200, 'revoke all context sessions', {
      token: created.accessToken,
    });
    await http.check('GET', `${path}/me`, 401, 'logout all invalidates second session', {
      token: login.accessToken,
    });
    await prisma.base.otpVerification.updateMany({
      where: owner,
      data: { createdAt: new Date(0) },
    });
    await http.check('POST', `${path}/forgot-password/request-otp`, 200, 'context reset OTP', {
      body: { nationalCode },
    });
    const proof = await http.json<{ challenge: string }>(
      'POST',
      `${path}/forgot-password/verify-otp`,
      200,
      'context reset proof',
      { body: { nationalCode, code: otp.codeFor(input.phone!) } },
    );
    const reset = { nationalCode, challenge: proof.challenge, password: `New-${password}` };
    await http.check(
      'POST',
      `${other}/forgot-password/reset`,
      401,
      'reset proof cannot cross context',
      { body: reset },
    );
    const result = await http.check(
      'POST',
      `${path}/forgot-password/reset`,
      200,
      'reset independent password without tokens',
      { body: reset },
    );
    assert.doesNotMatch(await result.text(), /accessToken|refreshToken/);
    await http.check('POST', `${path}/forgot-password/reset`, 401, 'reset proof replay denied', {
      body: reset,
    });
    await http.check('POST', `${path}/login/password`, 401, 'old password rejected', {
      body: { nationalCode, password },
    });
    await http.check('POST', `${path}/login/password`, 200, 'new context password accepted', {
      body: { nationalCode, password: reset.password },
    });
  }
}
