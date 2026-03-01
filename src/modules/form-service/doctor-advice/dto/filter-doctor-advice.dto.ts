import { PaginationParamsDto } from '@n-dtos';

export class FilterDoctorAdviceDto extends PaginationParamsDto {
}

export type FilterDoctorAdviceParams = {
  page?: number;
  pageSize?: number;
};
