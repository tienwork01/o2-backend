import { PaginationParamsDto } from '@n-dtos';

export class FilterMobileVisitsDto extends PaginationParamsDto { }

export type FilterMobileVisitsParams = {
  page?: number;
  pageSize?: number;
};
