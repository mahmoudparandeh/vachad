import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '@/prisma/prisma.service';
import { PermissionResolver } from '@modules/rbac/permission-resolver.service';
import { storedPerson } from '../../../test/fixtures/person.factory';
import { personInput } from '../../../test/fixtures/identity.factory';
import { PersonService } from './person.service';

async function harness() {
  const tx = {
    $queryRaw: jest.fn(),
    person: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
    otpVerification: { updateMany: jest.fn() },
    authChallenge: { updateMany: jest.fn() },
  };
  const module = await Test.createTestingModule({
    providers: [
      PersonService,
      { provide: PrismaService, useValue: { base: tx } },
      {
        provide: PermissionResolver,
        useValue: { hasPermission: jest.fn().mockResolvedValue(true) },
      },
    ],
  }).compile();
  return { tx, service: module.get(PersonService) };
}
describe('PersonService authoritative unified resolver', () => {
  it('reuses the existing row without a write even when valid submitted identity differs', async () => {
    const { service, tx } = await harness();
    const existing = storedPerson();
    tx.person.findUnique.mockResolvedValue(existing);
    expect(
      await service.resolveIn(tx as never, personInput({ nationalCode: existing.nationalCode })),
    ).toEqual(existing);
    expect(tx.person.create).not.toHaveBeenCalled();
    expect(tx.person.update).not.toHaveBeenCalled();
  });
  it('preserves strict identity matching for existing unrelated callers', async () => {
    const { service, tx } = await harness();
    const existing = storedPerson({ firstName: 'Stored' });
    tx.person.findUnique.mockResolvedValue(existing);
    await expect(
      service.findOrCreateIn(
        tx as never,
        personInput({ nationalCode: existing.nationalCode, firstName: 'Different' }),
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
  it('rejects invalid dates even when resolving an existing identity', async () => {
    const { service, tx } = await harness();
    tx.person.findUnique.mockResolvedValue(storedPerson());
    await expect(
      service.resolveIn(tx as never, personInput({ birthDate: '2000-02-30' })),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it('does not recover a create conflict by querying a failed transaction', async () => {
    const { service, tx } = await harness();
    tx.person.findUnique.mockResolvedValue(null);
    tx.person.create.mockRejectedValue(new ConflictException());
    await expect(service.resolveIn(tx as never, personInput())).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(tx.person.findUnique).toHaveBeenCalledTimes(1);
  });
});
