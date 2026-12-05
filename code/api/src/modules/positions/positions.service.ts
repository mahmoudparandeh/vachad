import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { ReferenceService } from '@modules/reference-data/reference.service';
import type {
  ReferenceFiltersDto,
  ReferenceListQueryDto,
} from '@modules/reference-data/dto/reference-query.dto';

@Injectable()
export class PositionsService extends ReferenceService {
  constructor(prisma: PrismaService) {
    super(prisma, 'position');
  }
  findAll(query: ReferenceListQueryDto) {
    return this.readPage(query);
  }
  all(query: ReferenceFiltersDto) {
    return this.readAll(query);
  }
}
