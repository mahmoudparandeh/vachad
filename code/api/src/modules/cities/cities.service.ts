import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { ReferenceService } from '@modules/reference-data/reference.service';
import type {
  ReferenceFiltersDto,
  ReferenceListQueryDto,
} from '@modules/reference-data/dto/reference-query.dto';

@Injectable()
export class CitiesService extends ReferenceService {
  constructor(prisma: PrismaService) {
    super(prisma, 'city');
  }
  findAll(query: ReferenceListQueryDto) {
    return this.readPage(query);
  }
  all(query: ReferenceFiltersDto) {
    return this.readAll(query);
  }
}
