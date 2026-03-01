import { HttpService } from '@nestjs/axios';
import { Inject, Injectable } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import bwipjs from 'bwip-js';
import { firstValueFrom } from 'rxjs';
import sharp from 'sharp';

import { AMBASSADOR, COMMON_CONSTANT, VOUCHER_BG_URL } from '@n-constants';
import { Errors } from '@n-constants/error.constant';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions/exception.filter';
import {
  FindCustomerByPhoneRequest,
  FindCustomerByPhoneResponse,
  FindCustomersByIdsRequest,
  FindCustomersByIdsResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import {
  CheckCustomerHasOrdersByStatusRequest, CheckCustomerHasOrdersByStatusResponse
  ,
} from '@n-protos/gen/src/protos/order-services_pb';
import { generateCode, maskString } from '@n-utils';
import {
  OrderStatus, PromotionType,
} from '@prisma/client';

import { UploadFileRequest, UploadFileResponse } from '@n-protos/gen/src/protos/upload-services_pb';
import moment from 'moment';
import { PromotionRepository } from '../promotions/promotion.repository';
import { PromotionsForOrderService } from '../promotions/promotions-for-order.service';
import { AmbassadorRepository } from './ambassador.repository';
import { FindAmbassadorVoucherDto } from './dto/find-ambassador-voucher.dto';
import { CreateAmbassadorDto } from './dtos/create-ambassador.dto';

const PLATFORM_ID = 1;

@Injectable()
export class AmbassadorService {
  private customerClient;

  private orderClient;

  private productClient;

  private uploadClient;

  constructor(
    private readonly ambassadorRepository: AmbassadorRepository,
    private readonly promotionRepository: PromotionRepository,
    private readonly promotionsForOrderService: PromotionsForOrderService,
    private readonly httpService: HttpService,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderGrpc: ClientGrpc,
    @Inject('UPLOAD_GRPC_SERVICE') private readonly uploadGrpc: ClientGrpc,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.customerClient = this.customerGrpc.getService('CustomerServices');
    this.orderClient = this.orderGrpc.getService('OrderServices');
    this.uploadClient = this.uploadGrpc.getService('UploadServices');
    this.productClient = this.productGrpc.getService('ProductServices');
  }

  async create(createAmbassadorDto: CreateAmbassadorDto) {
    const findCustomerByPhoneBody = new FindCustomerByPhoneRequest({
      platformId: PLATFORM_ID,
      customerPhone: createAmbassadorDto.phone,
    });

    const findCustomerById = this.customerClient.findCustomerByPhone(findCustomerByPhoneBody);

    const customer = new FindCustomerByPhoneResponse(
      await firstValueFrom(findCustomerById),
    );

    if (!customer?.id) {
      throw new BaseException(Errors.PROMOTION.CUSTOMER_NOT_FOUND);
    }

    const voucher = await this.promotionRepository.getActiveVoucherByPromotionTypeAndCustomer(PLATFORM_ID, PromotionType.AMBASSADOR, customer.id);

    if (voucher) {
      // const image = await this.generateVoucherImage(voucher.code, moment(voucher.expiredAt).format('DD/MM/YYYY'));

      // // Save the generated voucher image to the temp folder for debugging/inspection
      // const tempDir = path.join(process.cwd(), 'temp');
      // if (!fs.existsSync(tempDir)) {
      //   fs.mkdirSync(tempDir);
      // }
      // const filePath = path.join(tempDir, `${voucher.code}.png`);
      // fs.writeFileSync(filePath, image as Uint8Array);

      return voucher;
    }

    const checkCustomerHasOrdersByStatusBody = new CheckCustomerHasOrdersByStatusRequest({
      customerId: customer.id,
      statuses: [OrderStatus.EXPORTED, OrderStatus.PAID],
    });

    const checkCustomerHasOrdersByStatus = this.orderClient.checkCustomerHasOrdersByStatus(checkCustomerHasOrdersByStatusBody);

    const { isHasOrders } = new CheckCustomerHasOrdersByStatusResponse(await firstValueFrom(checkCustomerHasOrdersByStatus));

    if (!isHasOrders) {
      throw new BaseException(Errors.PROMOTION.CUSTOMER_HAS_NO_PAID_OR_EXPORTED_ORDER);
    }

    const promotion = await this.promotionRepository.getPromotionByType(PLATFORM_ID, PromotionType.AMBASSADOR);

    if (!promotion) {
      throw new BaseException(Errors.PROMOTION.PROMOTION_NOT_FOUND);
    }

    const code = generateCode(COMMON_CONSTANT.PROMOTION_CODE_PREFIX);
    const expiryAt = new Date(Date.now() + COMMON_CONSTANT.VOUCHER_AMBASSADOR_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    const imageUrl = await this.getVoucherImageUrl(code, moment(expiryAt).format('DD/MM/YYYY'));

    const voucherCreated = await this.promotionRepository.createVoucher({
      platformId: PLATFORM_ID,
      promotion: {
        connect: {
          id: promotion.id,
        },
      },
      code,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      expiredAt: expiryAt,
      imageUrl,
    });

    return voucherCreated;
  }

  async getSuccessfulInvitations(customerId: number) {
    const customerSuccessfulInvitations = await this.ambassadorRepository.getSuccessfulInvitations(customerId);

    if (customerSuccessfulInvitations.length === 0) return [];

    const customerIds = [...new Set(customerSuccessfulInvitations.map((c) => c.customerId))];

    const FindCustomersByIdsBody = new FindCustomersByIdsRequest({
      platformId: PLATFORM_ID,
      customerIds,
    });

    const findCustomersByIds = this.customerClient.findCustomersByIds(FindCustomersByIdsBody);

    const { customers: customersByIds } = new FindCustomersByIdsResponse(await firstValueFrom(findCustomersByIds));

    return customerSuccessfulInvitations.map((c) => ({
      ...c,
      customerPhone: maskString('*', 3, c.customerPhone, 3),
      customerAvatarUrl: customersByIds.find((cu) => cu.id === c.customerId)?.avatarUrl,
    }));
  }

  async findAmbassadorVoucherForOrder(creatorUser: GetUserDto, filter: FindAmbassadorVoucherDto) {
    const { platformId } = creatorUser;

    const {
      code, orderItems,
    } = filter;
    const voucher = await this.ambassadorRepository.findAmbassadorVoucherByCode(platformId, code);
    if (!voucher) {
      throw new BaseException(Errors.PROMOTION.AMBASSADOR_VOUCHER_NOT_FOUND);
    }

    // await this.validateAmbassadorPromotionEligibility(platformId, customerId, orderItems, voucher, orderId);

    if (voucher.expiredAt < new Date()) {
      throw new BaseException(Errors.PROMOTION.VOUCHER_EXPIRED);
    }

    // check eligibility
    await this.promotionsForOrderService.applyPromotionsForOrder(creatorUser, {
      ...filter,
      orderItems,
      voucherIds: [voucher.id],
    });

    const { promotion, ...voucherData } = voucher;

    return {
      ...promotion,
      type: promotion.promotionType,
      totalPromotionDiscount: AMBASSADOR.DISCOUNT_AMOUNT,
      benefits: {
        ambassador: [{
          ...voucherData,
          voucherId: voucherData.id,
          maxDiscountAmount: AMBASSADOR.DISCOUNT_AMOUNT,
        }],
      },
    };
  }

  async createAmbassadorVoucherUsage(platformId: number, voucherId: number, customerId: number, customerName: string, customerPhone: string) {
    return this.ambassadorRepository.createAmbassadorVoucherUsage(platformId, voucherId, customerId, customerName, customerPhone);
  }

  async deleteAmbassadorVoucherUsage(platformId: number, voucherId: number, customerId: number) {
    return this.ambassadorRepository.deleteAmbassadorVoucherUsage(platformId, voucherId, customerId);
  }

  async getVoucherByCustomerId(customerId: number) {
    const voucher = await this.promotionRepository.getVoucherByCustomerId(customerId);

    const successfulInvitations = await this.ambassadorRepository.getSuccessfulInvitations(customerId);

    const customerIds = [...new Set(successfulInvitations.map((c) => c.customerId))];

    const customers = customerIds.length ? await this.getCustomers(customerIds) : [];

    const successfulInvitationsWithCustomer = successfulInvitations.map((c) => ({
      ...c,
      customerPhone: maskString('*', 3, c.customerPhone, 3),
      customerAvatarUrl: customers.find((cu) => cu.id === c.customerId)?.avatarUrl,
    }));

    return {
      ...voucher,
      successfulInvitations: successfulInvitationsWithCustomer,
    };
  }

  async generateBarcodePNG(code: string): Promise<Buffer> {
    return bwipjs.toBuffer({
      bcid: 'code128',
      text: code,
      scale: 3,
      height: 20,
      includetext: false,
      backgroundcolor: 'FFFFFF',
      paddingwidth: 0,
      paddingheight: 0,
    });
  }

  async generateBarcodeSVG(code: string): Promise<string> {
    // Generate SVG barcode using bwip-js (synchronously)
    return bwipjs.toSVG({
      bcid: 'code128',
      text: code,
      scale: 3,
      height: 20,
      includetext: false,
      backgroundcolor: 'FFFFFF',
      paddingwidth: 0,
      paddingheight: 0,
    });
  }

  async getCustomers(customerIds: number[]) {
    const FindCustomersByIdsBody = new FindCustomersByIdsRequest({
      platformId: PLATFORM_ID,
      customerIds,
    });

    const findCustomersByIds = this.customerClient.findCustomersByIds(FindCustomersByIdsBody);

    const { customers: customersByIds } = new FindCustomersByIdsResponse(await firstValueFrom(findCustomersByIds));

    return customersByIds;
  }

  async getVoucherImageUrl(code: string, expiryDate: string) {
    const voucherImage = await this.generateVoucherImage(code, expiryDate);

    // upload voucher image
    const uploadFileRequest = new UploadFileRequest({
      filename: `${code}.png`,
      file: new Uint8Array(voucherImage),
      mimetype: 'image/png',
      path: 'ambassadors',
    });
    const result = new UploadFileResponse(await firstValueFrom(this.uploadClient.uploadFile(uploadFileRequest)));

    return result.result;
  }

  async fetchBackgroundImage(): Promise<Buffer> {
    const response = await firstValueFrom(
      this.httpService.get(VOUCHER_BG_URL, {
        responseType: 'arraybuffer', // Important for binary data
      }),
    );

    return Buffer.from(response.data, 'binary');
  }

  async generateVoucherImage(code: string, expiryDate: string) {
    // 1. Load background
    const backgroundBuffer = await this.fetchBackgroundImage();

    // Resize background to 1024x1024
    const base = sharp(backgroundBuffer).resize(1024, 1024);

    // Generate barcode with bwip-js
    const rawBarcode = await bwipjs.toBuffer({
      bcid: 'code128',
      text: code,
      scale: 3,
      height: 30,
      includetext: false,
      backgroundcolor: 'FFFFFF',
    });

    // Resize barcode to exactly 500x240
    const resizedBarcode = await sharp(rawBarcode)
      .resize(512, 220, {
        fit: 'contain',
        background: {
          r: 255, g: 255, b: 255, alpha: 1,
        },
      })
      .toBuffer();

    // Create text overlay for expiry date using SVG
    const textSvg = `
      <svg width="512" height="100">
        <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" 
              font-family="Arial, sans-serif" font-size="24" fill="black">
          ${expiryDate}
        </text>
      </svg>
    `;
    const textBuffer = await sharp(Buffer.from(textSvg)).png().toBuffer();

    const overlays: sharp.OverlayOptions[] = [
      {
        input: resizedBarcode,
        top: 690,
        left: 472,
      },
      {
        input: textBuffer,
        top: 918,
        left: 560,
      },
    ];

    return base
      .composite(overlays)
      .png()
      .toBuffer();
  }

  // async validateAmbassadorPromotionEligibility(platformId: number, customerId: number, orderItems: FindAmbassadorVoucherDto['orderItems'], voucher: PromotionServiceVoucher, orderId?: number) {
  //   if (voucher.expiredAt && voucher.expiredAt < new Date()) {
  //     throw new BaseException(Errors.PROMOTION.VOUCHER_EXPIRED);
  //   }

  //   if (voucher.customerId === customerId) {
  //     const checkIfCustomerHasOrderWithVoucherIdRequest = new CheckIfCustomerHasOrderWithVoucherIdRequest({
  //       platformId,
  //       customerId,
  //       voucherId: voucher.id,
  //     });

  //     const checkIfCustomerHasOrderWithVoucherIdResponse = new CheckIfCustomerHasOrderWithVoucherIdResponse(
  //       await firstValueFrom(this.orderClient.checkIfCustomerHasOrderWithVoucherId(checkIfCustomerHasOrderWithVoucherIdRequest)),
  //     );

  //     if (checkIfCustomerHasOrderWithVoucherIdResponse.order) {
  //       throw new BaseException(Errors.PROMOTION.CUSTOMER_ALREADY_USED_THIS_AMBASSADOR_VOUCHER);
  //     }
  //   } else {
  //     const findFirstOrderWithAtLeastOneServiceRequest = new FindFirstOrderWithAtLeastOneServiceRequest({
  //       platformId,
  //       customerId,
  //     });

  //     const findFirstOrderWithAtLeastOneServiceResponse = new FindFirstOrderWithAtLeastOneServiceResponse(
  //       await firstValueFrom(this.orderClient.findFirstOrderWithAtLeastOneService(findFirstOrderWithAtLeastOneServiceRequest)),
  //     );

  //     if (findFirstOrderWithAtLeastOneServiceResponse.order) {
  //       if (!orderId || findFirstOrderWithAtLeastOneServiceResponse.order.id !== orderId) {
  //         throw new BaseException(Errors.PROMOTION.CUSTOMER_ALREADY_HAS_ORDER_WITH_SERVICE);
  //       }
  //     }
  //   }

  //   const findProductsRequest = new GetListProductByIdsRequest({
  //     platformId,
  //     ids: orderItems.map((item) => item.productId),
  //   });

  //   const findProducts = this.productClient.getListProductByIds(findProductsRequest);

  //   const findProductsResponse = new GetListProductByIdsResponse(await firstValueFrom(findProducts));

  //   const serviceProducts = orderItems.map((item) => ({
  //     ...item,
  //     group: findProductsResponse.products.find((p) => p.id === item.productId)?.group,
  //   })).filter((item) => item.group === ProductGroup.SERVICE);

  //   if (!serviceProducts.length) {
  //     throw new BaseException(Errors.PROMOTION.ORDER_ITEMS_DO_NOT_CONTAIN_SERVICE);
  //   }

  //   const totalAmountOfServiceProducts = serviceProducts.reduce((acc, item) => acc +
  //     (item.sellingPrice - item.discountAmount - (item.discountRate * item.sellingPrice) / 100) * item.quantity, 0);

  //   if (totalAmountOfServiceProducts < AMBASSADOR.TOTAL_SERVICE_MINIMUM_AMOUNT_IN_ORDER) {
  //     throw new BaseException(Errors.PROMOTION.TOTAL_SERVICE_MINIMUM_AMOUNT_NOT_REACHED);
  //   }

  //   return true;
  // }
}
