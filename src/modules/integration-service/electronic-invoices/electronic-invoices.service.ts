/* eslint-disable no-confusing-arrow */
import { CACHE_CONSTANT } from '@n-constants/cache.constant';
import { COMMON_CONSTANT } from '@n-constants/common.constant';
import { Errors } from '@n-constants/error.constant';
import { INVOICE_PUBLISH_STATUS, INVOICE_STATUS } from '@n-constants/integration.constant';
import { EXPORT_ELECTRONIC_INVOICES_MAPPING } from '@n-constants/mapping.constant';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { FindCustomerByIdRequest, FindCustomerByIdResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import { logger } from '@n-utils';
import { makePaginationResponse, maskString } from '@n-utils/common.util';
import { mapKeys } from '@n-utils/map-key.util';
import { HttpService } from '@nestjs/axios';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientGrpc } from '@nestjs/microservices';
import { IntegrationServiceElectronicInvoice, Prisma } from '@prisma/client';
import { Cache } from 'cache-manager';
import moment from 'moment-timezone';
import { catchError, firstValueFrom } from 'rxjs';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { API_ENDPOINT } from '@n-constants';
import { ApproveInvoicesDto } from './dtos/approve-invoices.dto';
import { FilterElectronicInvoicesDto } from './dtos/filter-electronic-invoices.dto';
import { SendInvoicesToMisaDto } from './dtos/send-invoices-to-misa.dto';
import { UpdateElectronicInvoiceDto } from './dtos/update-electronic-invoices.dto';
import { ElectronicInvoicesRepository } from './electronic-invoices.repository';

@Injectable()
export class ElectronicInvoicesService {
  private readonly logger = logger({
    infoFile: 'electronic-invoices-info.log',
    errorFile: 'electronic-invoices-error.log',
  });

  private readonly loggerTerminal = new Logger('ElectronicInvoicesService');

  private customerGrpcClient;

  constructor(
    private readonly electronicInvoicesRepository: ElectronicInvoicesRepository,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
  ) {
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
  }

  private misaUrl = this.configService.get('misa.misaUrl');

  private misaTaxCode = this.configService.get('misa.misaTaxCode');

  private misaUsername = this.configService.get('misa.misaUsername');

  private misaPassword = this.configService.get('misa.misaPassword');

  async findAll(platformId: number, filter: FilterElectronicInvoicesDto) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.electronicInvoicesRepository.findAll(platformId, filter);
    const { count } = await this.electronicInvoicesRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async findOne(platformId: number, id: number) {
    const invoice = await this.electronicInvoicesRepository.findById(platformId, id);

    if (!invoice) {
      return null;
    }

    const findCustomerByIdRequest = new FindCustomerByIdRequest({
      platformId,
      customerId: invoice.customerId,
    });

    const findCustomerById = this.customerGrpcClient.findCustomerById(findCustomerByIdRequest);

    const findCustomerByIdResponse = new FindCustomerByIdResponse(await firstValueFrom(findCustomerById));

    return {
      ...invoice,
      customerAvatarUrl: findCustomerByIdResponse.avatarUrl,
      customerEmail: findCustomerByIdResponse.email,
      customerPhone: maskString('*', 3, findCustomerByIdResponse.phone, 3),
      receiverMobile: maskString('*', 3, invoice.receiverMobile, 3),
    };
  }

  async createElectronicInvoice(data: string) {
    const parsedData = JSON.parse(data) as Prisma.IntegrationServiceElectronicInvoiceCreateInput;
    const existingInvoice = await this.electronicInvoicesRepository.findByOrderCode(parsedData.platformId, parsedData.orderCode);
    if (existingInvoice) {
      await this.electronicInvoicesRepository.deleteById(parsedData.platformId, existingInvoice.id);
    }

    // Convert string numbers to actual numbers in details
    if (parsedData.details?.createMany?.data) {
      const detailsData = Array.isArray(parsedData.details.createMany.data)
        ? parsedData.details.createMany.data
        : [parsedData.details.createMany.data];

      parsedData.details.createMany.data = detailsData.map((detail) => ({
        ...detail,
        vatAmountOc: typeof detail.vatAmountOc === 'string' ? parseFloat(detail.vatAmountOc) || 0 : detail.vatAmountOc,
        vatAmount: typeof detail.vatAmount === 'string' ? parseFloat(detail.vatAmount) || 0 : detail.vatAmount,
      })) as any;
    }

    return this.electronicInvoicesRepository.create(parsedData);
  }

  async approveInvoices(data: ApproveInvoicesDto) {
    const invoiceIds = data.ids;

    const invoices = await this.electronicInvoicesRepository.getInvoiceByIds(invoiceIds);

    if (invoices.length !== invoiceIds.length) {
      throw new BaseException(Errors.INTEGRATION.ELECTRONIC_INVOICES.SOME_INVOICES_NOT_FOUND);
    }

    const invoicesToApprove = invoices.filter((invoice) => invoice.verifiedStatus === 'PENDING');

    if (invoicesToApprove.length !== invoiceIds.length) {
      throw new BaseException(Errors.INTEGRATION.ELECTRONIC_INVOICES.SOME_INVOICES_ALREADY_APPROVED);
    }

    return this.electronicInvoicesRepository.approveInvoices({
      ids: invoicesToApprove.map((invoice) => invoice.id),
    });
  }

  async sendInvoicesToMisa(platformId: number, data: SendInvoicesToMisaDto, user: GetUserDto) {
    const invoiceIds = data.ids;

    const invoices = await this.electronicInvoicesRepository.getInvoiceAndDetailsByIds(invoiceIds);

    if (invoices.length !== invoiceIds.length) {
      throw new BaseException(Errors.INTEGRATION.ELECTRONIC_INVOICES.SOME_INVOICES_NOT_FOUND);
    }

    let invoicesToSend = invoices.filter((invoice) => invoice.verifiedStatus === 'VERIFIED');

    if (invoicesToSend.length !== invoices.length) {
      throw new BaseException(Errors.INTEGRATION.ELECTRONIC_INVOICES.SOME_INVOICES_NOT_VERIFIED);
    }

    invoicesToSend = invoicesToSend.filter((invoice) => invoice.publishStatus !== 3);

    const isCanTho = invoicesToSend.length > 0 && invoicesToSend.every((invoice) => invoice.branchName === 'Cần Thơ');
    const taxCodeToUse = isCanTho ? `${this.misaTaxCode}-003` : this.misaTaxCode;

    const invoicesOnMisa = await this.getInvoiceMisa(invoicesToSend.map((invoice) => invoice.refId), taxCodeToUse);

    if (invoicesOnMisa.filter((invoice) => invoice.PublishingTime).length > 0) {
      await Promise.all(invoicesToSend.map(async (invoice) => {
        const invoiceMisa = invoicesOnMisa.find((e) => e.RefID.replaceAll('-', '') === invoice.refId);
        if (invoiceMisa && invoiceMisa.PublishingTime) {
          return this.electronicInvoicesRepository.update(platformId, invoice.id, {
            publishDate: invoiceMisa?.PublishingTime,
            invNo: invoiceMisa?.InvNo,
            publishStatus: 3,
          });
        }
      }));
      throw new BaseException(Errors.INTEGRATION.ELECTRONIC_INVOICES.SOME_INVOICES_ALREADY_PUBLISHED);
    }

    // Separate invoices that have orgRefId but lack orgInvNo
    const failedInvoices = invoicesToSend.filter((invoice) => invoice.orgRefId && !invoice.orgInvNo);
    invoicesToSend = invoicesToSend.filter((invoice) => {
      if (invoice.orgRefId && !invoice.orgInvNo) {
        return false;
      }
      return true;
    });

    const formatVatRate = (vatRate: number, vatName: string) => {
      if (vatName?.toLowerCase().includes('kct')) {
        return -1;
      }
      if (vatName?.toLowerCase().includes('kkk')) {
        return -3;
      }
      if ([0, 0.05, 0.08, 0.1].includes(vatRate)) {
        return vatRate * 100;
      }
      return null;
    };

    // Handle failed invoices: update status and log error
    if (failedInvoices.length > 0) {
      const failedInvoiceData = failedInvoices.map((invoice) => {
        const invoiceDetails = invoice.details.filter((detail) => detail.shouldBeSentToMisa).map((detail, index) => ({
          InventoryItemType: detail.isPromotion ? 2 : detail.inventoryItemType,
          InventoryItemCode: detail.inventoryItemCode,
          Description: detail.description,
          SortOrderView: detail.sortOrderView ? index + 1 : null,
          SortOrder: index + 1,
          IsPromotion: detail.isPromotion,
          UnitName: detail.unitName,
          Quantity: detail.quantity ?? 0,
          UnitPrice: detail.unitPrice ?? 0,
          AmountOC: detail.amountOc ?? 0,
          Amount: detail.amount ?? 0,
          DiscountRate: detail.discountRate ?? 0,
          DiscountAmountOC: detail.discountAmountOc ?? 0,
          DiscountAmount: detail.discountAmount ?? 0,
          VATRate: formatVatRate(detail.vatRate, detail.vatName),
          VATAmountOC: detail.vatAmountOc ?? 0,
          VATAmount: detail.vatAmount ?? 0,
          InWards: detail.inWards ?? 0,
          ExpireDate: detail.expireDate ? moment(detail.expireDate).tz(TIMEZONE_VN).format('YYYY-MM-DD') : null,
          LotNo: detail.lotNo,
        }));

        return {
          RefID: invoice.refId,
          InvoiceTemplateID: invoice.invoiceTemplateId,
          InvSeries: invoice.invSeries,
          InvDate: moment(invoice.invDate).tz(TIMEZONE_VN).format('YYYY-MM-DD'),
          AccountObjectTaxCode: invoice.accountObjectTaxCode,
          AccountObjectName: invoice.contactName,
          AccountObjectCode: (invoice.customerId).toString(),
          AccountObjectAddress: invoice.accountObjectAddress,
          AccountObjectBankAccount: invoice.accountObjectBankAccount,
          AccountObjectBankName: invoice.accountObjectBankName,
          SellerShopCode: invoice.sellerShopCode,
          SellerShopName: invoice.sellerShopName,
          CitizenIDNumber: invoice.citizenIdNumber,
          PassportNumber: invoice.passportNumber,
          ContactName: invoice.contactName,
          ReceiverName: invoice.receiverName,
          ReceiverMobile: invoice.receiverMobile,
          ReceiverEmail: invoice.receiverEmail,
          PaymentMethod: invoice.paymentMethod,
          CurrencyCode: invoice.currencyCode,
          ExchangeRate: invoice.exchangeRate,
          TotalSaleAmountOC: invoice.totalSaleAmountOc,
          TotalSaleAmount: invoice.totalSaleAmount,
          TotalDiscountAmountOC: invoice.totalDiscountAmountOc,
          TotalDiscountAmount: invoice.totalDiscountAmount,
          TotalVATAmountOC: invoice.totalVatAmountOc,
          TotalVATAmount: invoice.totalVatAmount,
          TotalAmountOC: invoice.totalAmountOC,
          TotalAmount: invoice.totalAmount,
          CreatedDate: moment(invoice.createdAt).tz(TIMEZONE_VN).format('YYYY-MM-DD'),
          ModifiedDate: moment(invoice.updatedAt).tz(TIMEZONE_VN).format('YYYY-MM-DD'),
          InvoiceDetails: invoiceDetails,
        };
      });

      const errorMessage = ["Thiếu org inv no"];

      this.loggerTerminal.error('Some invoices lack org inv no', { invoiceIds: failedInvoices.map((inv) => inv.id) });
      this.logger.error('Some invoices lack org inv no', { invoiceIds: failedInvoices.map((inv) => inv.id) });

      await this.createErrorLog(platformId, failedInvoices, failedInvoiceData, { error: 'SOME_INVOICES_LACK_ORG_INV_NO' }, errorMessage);

      await this.electronicInvoicesRepository.sendInvoicesToMisa(
        {
          ids: failedInvoices.map((invoice) => invoice.id),
        },
        user,
        true,
      );
    }

    // if (invoicesToSend.length !== invoices.length) {
    //   throw new BaseException(Errors.INTEGRATION.ELECTRONIC_INVOICES.SOME_INVOICES_ALREADY_SENT);
    // }

    const cacheKey = `${CACHE_CONSTANT.MISA_ACCESS_TOKEN}_${taxCodeToUse}`;
    let accessToken = await this.cacheManager.get(cacheKey);

    if (!accessToken) {
      accessToken = await this.getMisaAccessToken(taxCodeToUse);
    }

    if (!accessToken) {
      throw new BaseException(Errors.INTEGRATION.ELECTRONIC_INVOICES.FAILED_TO_GET_MISA_ACCESS_TOKEN);
    }

    if (invoicesToSend.length === 0) {
      return {
        success: true,
        data: [],
      };
    }

    const invoiceData = invoicesToSend.map((invoice) => {
      const invoiceDetails = invoice.details.filter((detail) => detail.shouldBeSentToMisa).map((detail, index) => ({
        // ...detail,
        InventoryItemType: detail.isPromotion ? 2 : detail.inventoryItemType,
        InventoryItemCode: detail.inventoryItemCode,
        Description: detail.description,
        SortOrderView: detail.sortOrderView ? index + 1 : null,
        SortOrder: index + 1,
        IsPromotion: detail.isPromotion,
        UnitName: detail.unitName,
        Quantity: detail.quantity ?? 0,
        UnitPrice: detail.unitPrice ?? 0,
        AmountOC: detail.amountOc ?? 0,
        Amount: detail.amount ?? 0,
        DiscountRate: detail.discountRate ?? 0,
        DiscountAmountOC: detail.discountAmountOc ?? 0,
        DiscountAmount: detail.discountAmount ?? 0,
        VATRate: formatVatRate(detail.vatRate, detail.vatName),
        VATAmountOC: detail.vatAmountOc ?? 0,
        VATAmount: detail.vatAmount ?? 0,
        InWards: detail.inWards ?? 0,
        ExpireDate: detail.expireDate ? moment(detail.expireDate).tz(TIMEZONE_VN).format('YYYY-MM-DD') : null,
        // WageAmountOC: detail.wageAmountOc,
        // WageAmount: detail.wageAmount,
        // TaxReduction43AmountOC: detail.taxReduction43AmountOc,
        // TaxReduction43Amount: detail.taxReduction43Amount,
        // ExciseTaxRate: detail.exciseTaxRate,
        // ExciseTaxAmountOC: detail.exciseTaxAmountOc,
        // ExciseTaxAmount: detail.exciseTaxAmount,
        // ServiceFeeRate: detail.serviceFeeRate,
        // ServiceAmountOC: detail.serviceAmountOc,
        // ServiceAmount: detail.serviceAmount,
        LotNo: detail.lotNo,
        // LicensePlate: detail.licensePlate,
        // EngineNumber: detail.engineNumber,
        // ChassisNumber: detail.chassisNumber,
      }));

      return {
        // ...invoice,
        RefID: invoice.refId,

        InvoiceTemplateID: invoice.invoiceTemplateId,
        InvSeries: invoice.invSeries,
        InvDate: moment(invoice.invDate).tz(TIMEZONE_VN).format('YYYY-MM-DD'),

        AccountObjectTaxCode: invoice.accountObjectTaxCode,
        AccountObjectName: invoice.contactName,
        AccountObjectCode: (invoice.customerId).toString(),
        AccountObjectAddress: invoice.accountObjectAddress,
        AccountObjectBankAccount: invoice.accountObjectBankAccount,
        AccountObjectBankName: invoice.accountObjectBankName,

        SellerShopCode: invoice.sellerShopCode,
        SellerShopName: invoice.sellerShopName,

        CitizenIDNumber: invoice.citizenIdNumber,
        PassportNumber: invoice.passportNumber,
        ContactName: invoice.contactName,
        ReceiverName: invoice.receiverName,
        ReceiverMobile: invoice.receiverMobile,
        ReceiverEmail: invoice.receiverEmail,

        PaymentMethod: invoice.paymentMethod,
        CurrencyCode: invoice.currencyCode,
        ExchangeRate: invoice.exchangeRate,

        TotalSaleAmountOC: invoice.totalSaleAmountOc,
        TotalSaleAmount: invoice.totalSaleAmount,

        TotalDiscountAmountOC: invoice.totalDiscountAmountOc,
        TotalDiscountAmount: invoice.totalDiscountAmount,

        TotalVATAmountOC: invoice.totalVatAmountOc,
        TotalVATAmount: invoice.totalVatAmount,

        TotalAmountOC: invoice.totalAmountOC,
        TotalAmount: invoice.totalAmount,
        CreatedDate: moment(invoice.createdAt).tz(TIMEZONE_VN).format('YYYY-MM-DD'),
        ModifiedDate: moment(invoice.updatedAt).tz(TIMEZONE_VN).format('YYYY-MM-DD'),

        ...(invoice.eInvoiceStatus === 4 && {
          OrgRefID: invoice.orgRefId,
          OrgInvTemplateNo: invoice.orgInvTemplateNo,
          OrgInvSeries: invoice.orgInvSeries,
          OrgInvDate: moment(invoice.orgInvDate).tz(TIMEZONE_VN).format('YYYY-MM-DD'),
          OrgInvNo: invoice.orgInvNo,
          EInvoiceStatus: 4,
          ChangeReason: invoice.details.every((detail) => detail.productGroup === 'SERVICE') ? 'Điều chỉnh dịch vụ bị hoàn lại' : 'Điều chỉnh hàng bán bị trả lại',
        }),

        InvoiceDetails: invoiceDetails,
      };
    });

    try {
      const res = await firstValueFrom(
        this.httpService.post(
          `${this.misaUrl}/${API_ENDPOINT.SEND_INVOICE}`,
          invoiceData,
          { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json', taxcode: taxCodeToUse } },
        ),
      );

      const error = JSON.parse(res.data.error);
      const successData = res.data.data ? JSON.parse(res.data.data) : [];

      // Map errors to invoices by RefID
      const errorMap = new Map<string, any>();
      if (error && error.length > 0) {
        error.forEach((err: any) => {
          if (err.RefID) {
            errorMap.set(err.RefID.replaceAll('-', ''), err);
          }
        });
      }

      // Separate invoices into success and failed
      const failedInvoices: IntegrationServiceElectronicInvoice[] = [];
      const successInvoices: IntegrationServiceElectronicInvoice[] = [];

      invoicesToSend.forEach((invoice) => {
        const normalizedRefId = invoice.refId?.replaceAll('-', '') || '';
        if (errorMap.has(normalizedRefId)) {
          failedInvoices.push(invoice);
        } else {
          successInvoices.push(invoice);
        }
      });

      // Handle failed invoices
      if (failedInvoices.length > 0) {
        this.loggerTerminal.error('Failed to send some invoices to MISA', {
          failedCount: failedInvoices.length,
          totalCount: invoicesToSend.length,
        });
        this.logger.error('Failed to send some invoices to MISA', {
          failedCount: failedInvoices.length,
          totalCount: invoicesToSend.length,
        });

        // Log error for each failed invoice
        for (const failedInvoice of failedInvoices) {
          const normalizedRefId = failedInvoice.refId?.replaceAll('-', '') || '';
          const invoiceError = errorMap.get(normalizedRefId);
          const errorMessage = this.getErrorMessage(invoiceError?.ErrorMessage);
          const invoiceDataForError = invoiceData.find((data) => data.RefID === failedInvoice.refId);

          await this.createErrorLog(
            platformId,
            [failedInvoice],
            invoiceDataForError ? [invoiceDataForError] : [],
            invoiceError || res.data,
            errorMessage,
          );
        }

        // Update status for failed invoices
        await this.electronicInvoicesRepository.sendInvoicesToMisa(
          {
            ids: failedInvoices.map((invoice) => invoice.id),
          },
          user,
          true,
        );
      }

      // Handle success invoices
      if (successInvoices.length > 0) {
        await this.electronicInvoicesRepository.sendInvoicesToMisa(
          {
            ids: successInvoices.map((invoice) => invoice.id),
          },
          user,
          false,
        );
      }

      return {
        success: failedInvoices.length === 0,
        data: successData,
      };
    } catch (error) {
      this.loggerTerminal.error('Failed to send invoices to MISA', error.response?.data);
      this.logger.error('Failed to send invoices to MISA', error.response?.data);

      // console.log('error84382482', error.response?.data);

      const errorMessage = this.getErrorMessage(error.response?.data?.error);

      await this.createErrorLog(platformId, invoicesToSend, invoiceData, error.response?.data, errorMessage);

      await this.electronicInvoicesRepository.sendInvoicesToMisa(
        {
          ids: invoicesToSend.map((invoice) => invoice.id),
        },
        user,
        true,
      );

      throw error;
    }
  }

  private async createErrorLog(platformId: number, invoices: IntegrationServiceElectronicInvoice[], invoiceData: any, error: any, errorMessage: string[]) {
    // for (const invoice of invoices) {
    //   await this.electronicInvoicesRepository.createErrorLog(platformId, invoice, invoiceData, error);
    // }
    for (let i = 0; i < invoices.length; i += 1) {
      await this.electronicInvoicesRepository.createErrorLog(platformId, invoices[i], invoiceData, error, errorMessage);
    }
  }

  private getErrorMessage(error: any): string[] | null {
    const errorMap: Record<string, string> = {
      DuplicateRefID: 'RefID hóa đơn bị trùng',
      InvalidAppID: 'Sai thông tin AppID',
      InActiveAppID: 'Ứng dụng ngừng theo dõi',
      UnAuthorize: 'Sai mã token',
      TokenExpiredCode: 'Token đã hết hạn',
      InvalidTokenCode: 'Token không hợp lệ, cần đăng nhập lại',
      DuplicateTemplateName: 'Tên mẫu hóa đơn bị trùng',
      DuplicateTemplateNo: 'Ký hiệu mẫu hóa đơn bị trùng',
      InvoiceTemplateNotExist: 'Mẫu hóa đơn không tồn tại',
      CreateInvoiceDataError: 'Tạo XML hóa đơn lỗi không xác định',
      InvalidInvoiceData: 'Dữ liệu hóa đơn gửi lên không hợp lệ',
      TaxRateInfo_VATRateName: 'Tên loại thuế suất không hợp lệ',
      InvoiceQuantityTooLarge: 'Số lượng hóa đơn vượt quá giới hạn cho phép',
      XMLTooLong: 'File XML quá dài',
      LicenseInfo_NotBuy: 'Chưa mua tài nguyên hóa đơn',
      LicenseInfo_OutOfInvoice: 'Tài nguyên hóa đơn không đủ',
      LicenseInfo_Expired: 'Tài nguyên chưa thanh toán hoặc đã hết hạn',
      InvalidTransactionID: 'Mã tra cứu không hợp lệ',
      DuplicateTransactionID: 'Trùng mã tra cứu',
      SignatureEmpty: 'Chữ ký số bị bỏ trống',
      InvalidSignature: 'Chữ ký số không hợp lệ',
      CertRevocation: 'Chữ ký số đã bị thu hồi',
      InvalidCertByRegistration: 'Chữ ký số không tồn tại trong tờ khai',
      HasRegistrationStopUseCert: 'Đã khai báo ngừng sử dụng chứng thư số',
      SigningTimeNotInRegistration: 'Ngày ký không nằm trong khoảng hiệu lực chứng thư',
      InvalidXMLData: 'Dữ liệu XML không hợp lệ',
      InvalidInvNo: 'Số hóa đơn không hợp lệ',
      InvalidTaxCode: 'Mã số thuế không hợp lệ',
      DuplicateInvoiceRefID: 'RefID hóa đơn bị trùng',
      InvoiceNumberNotCotinuous: 'Số hóa đơn không liên tục',
      SignSoftDream78Exception: 'Lỗi ký số HSM',
      SignEsignHSMError: 'Lỗi ký số HSM',
      InvoiceDuplicated: 'Hóa đơn đã được phát hành (trùng số)',
      Exception: 'Lỗi không xác định (Exception)',
      DeclarationNotExist: 'Chưa tồn tại tờ khai/thay đổi thông tin',
      InvalidDeclaration: 'Tờ khai chưa được cơ quan thuế chấp nhận',
      ExistDeclarationNotReceive: 'Tờ khai đang chờ xử lý tại CQT',
      ExistsInvoiceNextYear: 'Tồn tại hóa đơn của năm tiếp theo',
      InvoiceTemplateNotValidInDeclaration: 'Tờ khai không chứa loại hóa đơn đang phát hành',
      InvalidInvoiceDate: 'Ngày hóa đơn không hợp lệ (sớm hơn hóa đơn trước)',
      InvoiceCannotReplace: 'Không thể thay thế hóa đơn đã hủy',
      InvoiceCannotAdjust: 'Không thể điều chỉnh hóa đơn đã hủy/thay thế',
      TaxReductionDateInValid: 'Ngày giảm thuế không hợp lệ',
      X509SubjectName: 'Không có SubjectName trong file XML đã ký',
      X509Certificate: 'Không tìm thấy chứng thư số',
      InvoiceCannotReplaceByStatusNew: 'Hóa đơn gốc chưa bị hủy, không thể thay thế',
      HasAdjustmentInvoice: 'Hóa đơn đã có hóa đơn điều chỉnh, không thể thay thế',
      AccountObjectTaxCodeInvalid: 'Mã số thuế không hợp lệ',
    };

    const errorKey = error?.toString() || '';

    if (errorKey.startsWith('InvoiceDetail_')) {
      return ['Thông tin chi tiết hóa đơn không hợp lệ (kiểm tra loại, giá trị bắt buộc, độ dài,...)'];
    }

    if (errorKey.startsWith('StockInTaxCode_NotInfo_')) {
      return ['Thiếu thông tin đơn vị nội bộ theo MST khai báo'];
    }

    if (errorKey.startsWith('RequireError_')) {
      return ['Thiếu hoặc sai thông tin bắt buộc'];
    }

    if (errorMap[errorKey]) {
      return [errorMap[errorKey]];
    }

    if (error?.response?.data?.error) {
      return Object.values(error.response.data.error).flat() as string[];
    }

    return ['Lỗi không xác định'];
  }

  private async getMisaAccessToken(taxCode?: string) {
    const useTaxCode = taxCode || this.misaTaxCode;
    const body = {
      taxcode: useTaxCode,
      username: this.misaUsername,
      password: this.misaPassword,
    };

    console.log('body: ', body);

    this.loggerTerminal.debug('Getting MISA access token');
    this.logger.info('Getting MISA access token');

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.misaUrl}/${API_ENDPOINT.GET_TOKEN}`,
          body,
          {
            headers: {
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      this.loggerTerminal.debug('Got MISA access token successfully');
      this.logger.info('Got MISA access token successfully');

      const { data } = response.data;
      const parsedData = JSON.parse(data);
      const token = parsedData.access_token;
      const expiresIn = parsedData.expires_in;
      const ttl = Math.max(expiresIn - 86400, 0);

      const cacheKey = `${CACHE_CONSTANT.MISA_ACCESS_TOKEN}_${useTaxCode}`;
      await this.cacheManager.set(cacheKey, token, { ttl });

      console.log('body: ', `${this.misaUrl}/${API_ENDPOINT.GET_TOKEN}`);
      return token;
    } catch (error) {
      this.loggerTerminal.error('Failed to get MISA access token', error.response?.data);
      this.logger.error('Failed to get MISA access token', error.response?.data);

      throw error;
    }
  }

  async export(platformId: number, filter: FilterElectronicInvoicesDto, limit: number, offset: number) {
    const invoices = await this.electronicInvoicesRepository.export(platformId, filter, limit, offset);

    const formatted = invoices.map((invoice, index) => mapKeys({
      index: (index + 1) + offset,
      // accountObjectName: invoice.accountObjectName,
      accountObjectTaxCode: invoice.accountObjectTaxCode,
      accountObjectAddress: invoice.accountObjectAddress,
      contactName: invoice.contactName,
      receiverEmail: invoice.receiverEmail,
      paymentMethod: invoice.paymentMethod,
      invSeries: invoice.invSeries,
      invNo: invoice.invNo,
      orderCode: invoice.orderCode,
      customerId: invoice.customerId,
      invDate: moment(invoice.invDate).tz(TIMEZONE_VN).format('YYYY-MM-DD'),
      totalAmount: invoice.totalAmount,
      vatRateInvoice: invoice.vatRate,
      companyName: invoice.companyName,
      companyTaxCode: invoice.companyTaxCode,
      currencyCode: invoice.currencyCode,
      publishStatus: INVOICE_PUBLISH_STATUS[invoice.publishStatus],
      createdAt: moment(invoice.createdAt).tz(TIMEZONE_VN).format('YYYY-MM-DD'),
      createdByName: invoice.createdByName,
      updatedAt: moment(invoice.updatedAt).tz(TIMEZONE_VN).format('YYYY-MM-DD'),
      updatedByName: invoice.updatedByName,
      eInvoiceStatus: INVOICE_STATUS[invoice.eInvoiceStatus],
      listFromStockName: invoice.listFromStockName,

      refId: invoice.items.map(() => invoice.refId),
      inventoryItemCode: invoice.items.map((item) => item.inventoryItemCode),
      inventoryItemName: invoice.items.map((item) => item.inventoryItemName),
      description: invoice.items.map((item) => item.description),
      unitName: invoice.items.map((item) => item.unitName),
      quantity: invoice.items.map((item) => item.quantity),
      unitPrice: invoice.items.map((item) => item.unitPrice),
      amount: invoice.items.map((item) => item.amount),
      vatRateItem: invoice.items.map((item) => item.vatRate),
      vatAmount: invoice.items.map((item) => item.vatAmount),
      inWards: invoice.items.map((item) => item.inWards),
      isPromotion: invoice.items.map((item) => item.isPromotion ? 'Có' : 'Không'),
      unitAfterTax: invoice.items.map((item) => item.unitAfterTax),
      amountAfterTax: invoice.items.map((item) => item.amountAfterTax),
      lot: invoice.items.map((item) => item.lotNo),
      expireDate: invoice.items.map((item) => item.expireDate ? moment(item.expireDate).tz(TIMEZONE_VN).format('YYYY-MM-DD') : ''),
    }, EXPORT_ELECTRONIC_INVOICES_MAPPING));

    return formatted;
  }

  async update(user: GetUserDto, id: number, data: UpdateElectronicInvoiceDto) {
    const { items, ...rest } = data;
    const { platformId, id: userId, name: userName } = user;
    const invoice = await this.electronicInvoicesRepository.findById(platformId, id);

    if (!invoice) {
      throw new BaseException(Errors.INTEGRATION.ELECTRONIC_INVOICES.SOME_INVOICES_NOT_FOUND);
    }

    return this.electronicInvoicesRepository.update(platformId, id, {
      ...rest,
      details: {
        update: items.map((item) => ({
          where: { id: item.id },
          data: {
            ...item,
            vatRate: this.formatVatRate(item.vatName),
          },
        })),
      },
      updatedById: userId,
      updatedByName: userName,
      modifiedAt: new Date(),
    });
  }

  async getInvoiceMisa(refIds: string[], misaTaxCode: string) {
    const cacheKey = `${CACHE_CONSTANT.MISA_ACCESS_TOKEN}_${misaTaxCode}`;
    let accessToken = await this.cacheManager.get(cacheKey);

    if (!accessToken) {
      accessToken = await this.getMisaAccessToken(misaTaxCode);
    }

    if (!accessToken) {
      throw new BaseException(Errors.INTEGRATION.ELECTRONIC_INVOICES.FAILED_TO_GET_MISA_ACCESS_TOKEN);
    }

    const result = await firstValueFrom(
      this.httpService.post(`${this.misaUrl}/${API_ENDPOINT.GET_LIST_INVOICE}`, JSON.stringify(refIds), {
        headers: {
          'Content-Type': 'application/json',
          taxcode: misaTaxCode,
          Authorization: `Bearer ${accessToken}`,
        },
        params: {
          invoiceWithCode: true,
        },
      }).pipe(
        catchError(() => {
          throw new BaseException(Errors.DEFAULT);
        }),
      ),
    );

    const payload = result.data.data;

    if (typeof payload === 'string' && payload !== '') {
      return JSON.parse(payload);
    }

    return [];
  }

  async getElectronicInvoiceByOrderCode(platformId: number, orderCode: string) {
    return this.electronicInvoicesRepository.findByOrderCode(platformId, orderCode);
  }

  private formatVatRate(vatName: string) {
    if (vatName?.toLowerCase().includes('kct') || vatName?.toLowerCase().includes('kkk')) {
      return 0;
    }

    if (vatName?.toLowerCase().includes('thuế')) {
      const match = vatName.match(/\d+/);
      if (match) {
        const rate = parseInt(match[0], 10);
        return rate / 100;
      }
    }

    return Number.isNaN(Number(vatName)) ? 0 : Number(vatName);
  }

  private isCanThoText(text: string) {
    const normalized = (text || '')
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '');
    return normalized.includes('can tho') || normalized.includes('cantho');
  }
}
