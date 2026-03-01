import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import {
  forwardRef, Inject, Injectable, OnModuleInit,
} from '@nestjs/common';
import { GetListOrdersByReferenceCodeResponse, GetListOrdersByReferenceCodeRequest, UpdateOrderItemsComponentsRequest } from '@n-protos/gen/src/protos/order-services_pb';
import { firstValueFrom } from 'rxjs';
import { ClientGrpc } from '@nestjs/microservices';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { CreateServiceWalletDto } from './dto/create-service-wallet.dto';
import { FilterServiceWalletDto } from './dto/filter-service-wallet.dto';
import { UpdateServiceWalletDoctorNotesDto, UpdateServiceWalletAdviceNurseDto, UpdateServiceWalletDto } from './dto/update-service-wallet.dto';
import { ServiceWalletRepository } from './service-wallet.repository';
// eslint-disable-next-line import/no-cycle
import { PrescriptionsService } from '../prescriptions/prescriptions.service';
import { CreatePrescriptionItemDto } from '../prescriptions/dto/create-prescriptions.dto';

@Injectable()
export class ServiceWalletService implements OnModuleInit {
  private orderClient;

  constructor(
    private readonly serviceWalletRepository: ServiceWalletRepository,
    @Inject(forwardRef(() => PrescriptionsService)) private readonly prescriptionService: PrescriptionsService,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderGrpc: ClientGrpc,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,

  ) { }

  onModuleInit() {
    this.orderClient = this.orderGrpc.getService('OrderServices');
  }

  async findSingle(platformId: number, filter: FilterServiceWalletDto) {
    return this.serviceWalletRepository.findSingle(
      platformId,
      filter,
    );
  }

  async findCombo(platformId: number, filter: FilterServiceWalletDto) {
    const services = await this.serviceWalletRepository.findCombo(
      platformId,
      filter,
    );

    const combos = services.reduce((acc, item) => {
      const existingComboIndex = acc.findIndex((entry) =>
        entry.comboId === item.comboId &&
        entry.createdAt.setMilliseconds(0) === item.createdAt.setMilliseconds(0));

      if (existingComboIndex > -1) {
        acc[existingComboIndex].items.push(item);
      } else {
        acc[acc.length] = {
          comboId: item.comboId,
          comboName: item.comboName,
          createdAt: item.createdAt,
          note: item.note,
          doctorId: item.doctorId,
          doctorName: item.doctorName,
          doctorNotes: item.doctorNotes,
          adviceNurse: item.adviceNurse,
          items: [item],
        };
      }

      return acc;
    }, []);

    return combos;
  }

  async createServiceWallets(platformId: number, data: CreateServiceWalletDto[], prescriptionCode?: string) {
    // check customer existed
    // check product or combo existed

    const prescription = prescriptionCode ? await this.prescriptionService.getPrescriptionByCode(platformId, prescriptionCode) : null;

    const doctorId = prescription?.createdById;
    const doctorName = prescription?.createdByName;

    const checkServiceAddOnByDoctor = data.map((item) => {
      const serviceInPrescription = prescription?.items.find((prescriptionItem) => prescriptionItem.productId === (item.comboId === 0 ? item.productId : item.comboId));
      if (serviceInPrescription) {
        const { isAdditionalItemFromOrder } = serviceInPrescription;
        return {
          platformId,
          ...item,
          comboId: item.comboId === 0 ? null : item.comboId,
          doctorId: !isAdditionalItemFromOrder ? doctorId : null,
          doctorName: !isAdditionalItemFromOrder ? doctorName : null,
        };
      }
      return {
        platformId,
        ...item,
        comboId: item.comboId === 0 ? null : item.comboId,
        doctorId: null,
        doctorName: null,
      };
    });

    return this.serviceWalletRepository.createMany(checkServiceAddOnByDoctor);
  }

  async deleteServiceWalletsByIds(platformId: number, serviceWalletIds: number[]) {
    return this.serviceWalletRepository.deleteMany(
      platformId,
      serviceWalletIds,
    );
  }

  async getListSingleServiceWallets(platformId: number, filter: FilterServiceWalletDto) {
    const result = await this.serviceWalletRepository.findSingle(platformId, filter);
    return result;
  }

  async getListComboServiceWallets(platformId: number, filter: FilterServiceWalletDto) {
    const result = await this.serviceWalletRepository.findCombo(platformId, filter);
    return result;
  }

  // Không cấn trừ
  async updateQuantitiesInServiceWallets(
    platformId: number,
    orderId: number,
    body: {
      isSingle: boolean, productId: number, comboId?: number, quantity: number
    }[],
  ) {
    const wallets = await this.serviceWalletRepository.findByOrderId(platformId, orderId);

    await Promise.all(
      body.map(async (item) => {
        const wallet = wallets.find((w) => (item.isSingle
          ? w.productId === item.productId && !w.comboId
          : w.productId === item.productId && w.comboId === item.comboId));
        const quantity = Math.min(wallet.availableQuantity, item.quantity);

        await this.serviceWalletRepository.update(
          platformId,
          wallet.id,
          {
            availableQuantity: {
              decrement: quantity,
            },
          },
        );
      }),
    );
  }

  async getProductsByOrderIdAndProductIds(platformId: number, orderId: number, singleIds: number[], comboIds: number[]) {
    const [singleProducts, comboProducts] = await Promise.all([
      this.serviceWalletRepository.getProductsByOrderIdAndProductIds(platformId, [orderId], singleIds),
      this.serviceWalletRepository.getProductsByOrderIdAndProductIds(platformId, [orderId], comboIds, true),
    ]);

    return { singleProducts, comboProducts };
  }

  // Cấn trừ
  async deductQuantityByOrderId(
    platformId: number,
    orderId: number,
    data: {
      isSingle: boolean,
      productId: number,
      quantity: number,
      comboId?: number,
    }[],
  ): Promise<void> {
    const wallets = await this.serviceWalletRepository.findByOrderId(platformId, orderId);
    const { customerId } = wallets[0];

    data.forEach(async (item) => {
      const {
        productId, quantity, comboId, isSingle,
      } = item;

      const wallet = wallets.sort((a, b) => {
        if (a.isDeleted !== b.isDeleted) {
          return a.isDeleted ? -1 : 1;
        }
        return a.id - b.id;
      }).find((p) => (isSingle
        ? p.productId === productId && !p.comboId
        : p.productId === productId && p.comboId === comboId));

      if (!wallet) return;

      if (wallet.availableQuantity - quantity >= 0) {
        await this.serviceWalletRepository.update(
          platformId,
          wallet.id,
          {
            availableQuantity: {
              decrement: quantity,
            },
          },
        );
      } else {
        await this.serviceWalletRepository.update(
          platformId,
          wallet.id,
          {
            availableQuantity: {
              decrement: wallet.availableQuantity,
            },
          },
        );

        // Deduct remaining quantity from the closest wallets
        let remainingQuantity = quantity - wallet.availableQuantity;

        while (remainingQuantity > 0) {
          // Find the closest wallet record created before the order date
          const closestWallet = await this.serviceWalletRepository.findClosest(
            platformId,
            customerId,
            productId,
          );

          if (!closestWallet) break;

          // Calculate the quantity to deduct from the current wallet
          const quantityToDeduct = Math.min(remainingQuantity, closestWallet.availableQuantity);

          // Update the wallet with the new available quantity
          await this.serviceWalletRepository.update(
            platformId,
            closestWallet.id,
            {
              availableQuantity: {
                decrement: quantityToDeduct,
              },
            },
          );

          // Reduce the remaining quantity
          remainingQuantity -= quantityToDeduct;
        }
      }
    });
  }

  async getListServiceWalletForRollback(filter: {
    platformId: number,
    customerId: number,
    productIds: number[],
    comboIds: number[],
  }) {
    const result = await this.serviceWalletRepository.getListServiceWalletForRollback(filter);
    return result;
  }

  async updateListServiceWalletForRollback(platformId: number, data: { id: number, availableQuantity: number }[]) {
    if (data.length === 0) return [];

    await Promise.all(
      data.map(async (item) => {
        await this.serviceWalletRepository.update(platformId, item.id, { availableQuantity: item.availableQuantity });
      }),
    );

    return data;
  }

  async updateIsUsable(platformId: number, data: UpdateServiceWalletDto) {
    const { ids } = data;

    const existedServices = await this.serviceWalletRepository.getByIds(platformId, ids);

    if (existedServices.length !== ids.length) {
      throw new BaseException(Errors.CLINIC.SERVICE_WALLET_NOT_FOUND);
    }

    return this.serviceWalletRepository.updateIsUsable(platformId, data);
  }

  async updateAdviceNurse(platformId: number, visitId: number, data: UpdateServiceWalletAdviceNurseDto) {
    const prescription = await this.prescriptionService.getPrescriptionByVisitId(platformId, visitId);

    if (!prescription) return [];

    const body = new GetListOrdersByReferenceCodeRequest(
      {
        platformId,
        referenceCode: prescription.code,
      },
    );

    const request = this.orderClient.getListOrdersByReferenceCode(body);

    const response = new GetListOrdersByReferenceCodeResponse(await firstValueFrom(request));

    const orderIds = response?.orders?.map((order) => order.id) ?? [];

    return this.serviceWalletRepository.updateAdviceNurse(platformId, orderIds, data.adviceNurse);
  }

  async updateDoctorNotes(platformId: number, data: UpdateServiceWalletDoctorNotesDto) {
    const body = new GetListOrdersByReferenceCodeRequest(
      {
        platformId,
        referenceCode: data.prescriptionCode,
      },
    );

    const request = this.orderClient.getListOrdersByReferenceCode(body);

    const response = new GetListOrdersByReferenceCodeResponse(await firstValueFrom(request));

    const orderIds = response?.orders?.map((order) => order.id) ?? [];

    const promises = data.items.map((item) => this.serviceWalletRepository.updateDoctorNotes(platformId, orderIds, item));

    return this.txHost.withTransaction(async () => {
      await Promise.all(promises);
    });
  }

  async deleteSingleService(platformId: number, serviceId: number) {
    return this.serviceWalletRepository.delete(platformId, serviceId);
  }

  async updateAdviceNurseGrpc(platformId: number, visitId: number, adviceNurse: string) {
    const prescription = await this.prescriptionService.getPrescriptionByVisitId(platformId, visitId);

    if (!prescription) return [];

    const body = new GetListOrdersByReferenceCodeRequest(
      {
        platformId,
        referenceCode: prescription.code,
      },
    );

    const request = this.orderClient.getListOrdersByReferenceCode(body);

    const response = new GetListOrdersByReferenceCodeResponse(await firstValueFrom(request));

    const orderIds = response?.orders?.map((order) => order.id) ?? [];

    return this.serviceWalletRepository.updateAdviceNurse(platformId, orderIds, adviceNurse);
  }

  async updateServiceWalletAccordingToPrescription(
    platformId: number,
    prescriptionCode: string,
    updatedItems: CreatePrescriptionItemDto[],
  ) {
    if (!updatedItems.length) return;

    const orders = new GetListOrdersByReferenceCodeRequest({
      platformId,
      referenceCode: prescriptionCode,
    });

    const response = await firstValueFrom(
      this.orderClient.getListOrdersByReferenceCode(orders),
    );

    const getListOrdersByReferenceCodeResponse =
      new GetListOrdersByReferenceCodeResponse(response);

    const orderIds =
      getListOrdersByReferenceCodeResponse?.orders?.map((o) => o.id) ?? [];

    const orderItems =
      getListOrdersByReferenceCodeResponse?.orders?.flatMap(
        (order) => order.orderServiceItems,
      ) ?? [];

    const updatedProductIds = updatedItems.map((i) => i.productId);

    const serviceWallets = await this.serviceWalletRepository.getProductsByOrderIdAndProductIds(
      platformId,
      orderIds,
      updatedProductIds,
      true,
    );

    const serviceWalletsToUpdate: {
      id: number,
      productId: number,
      productName: string,
      availableQuantity: number,
    }[] = [];

    const orderItemsToUpdate = orderItems
      .filter((item) =>
        updatedItems.some((u) => u.productId === item.productId),
      )
      .map((item) => {
        const updated = updatedItems.find(
          (u) => u.productId === item.productId,
        );

        const newComponents = item.components.map((oldComp) => {
          // tìm component tương ứng trong updated (dựa vào productId trong options)
          const oldSelectedIndex =
            oldComp?.selectedIndex >= 0 ? oldComp.selectedIndex : 0;
          const oldSelectedOption = oldComp.options[oldSelectedIndex];

          // tìm component mới có option trùng productId cũ
          const matchedNewComp = updated?.components?.find((c) =>
            c.options.some((opt) => opt.productId === oldSelectedOption.productId),
          );

          // Nếu không tìm thấy → giữ nguyên
          if (!matchedNewComp) return oldComp;

          // lấy option mới theo selectedIndex
          const newSelectedIndex =
            matchedNewComp?.selectedIndex >= 0 ? matchedNewComp.selectedIndex : 0;
          const newSelectedOption = matchedNewComp.options[newSelectedIndex];

          // tìm serviceWallet tương ứng
          const sw = serviceWallets.find(
            (w) =>
              w.productId === oldSelectedOption.productId &&
              w.orderId === item.orderId &&
              w.comboId === item.productId,
          );

          // không có serviceWallet → giữ nguyên
          if (!sw) return oldComp;

          // kiểm tra tồn kho
          const requiredQty = newSelectedOption.quantity * item.quantity;

          if (sw.availableQuantity < requiredQty) {
            // không đủ → giữ nguyên
            return oldComp;
          }

          // đủ số lượng → update serviceWallet
          serviceWalletsToUpdate.push({
            id: sw.id,
            productId: newSelectedOption.productId,
            productName: newSelectedOption.productName,
            availableQuantity: requiredQty,
          });

          // return component mới
          return {
            ...oldComp,
            selectedIndex: newSelectedIndex,
            options: matchedNewComp.options,
          };
        });

        return {
          id: item.id,
          orderId: item.orderId,
          productId: item.productId,
          quantity: item.quantity,
          components: newComponents,
        };
      });

    if (!orderItemsToUpdate.length) return;

    // Update order items components
    await firstValueFrom(
      this.orderClient.updateOrderItemsComponents(
        new UpdateOrderItemsComponentsRequest({
          data: orderItemsToUpdate.map((item) => ({
            platformId,
            id: item.id,
            components: item.components,
          })),
        }),
      ),
    );

    if (!serviceWalletsToUpdate.length) return;

    // Update service wallets
    await Promise.all(
      serviceWalletsToUpdate.map(async ({ id, ...rest }) => {
        await this.serviceWalletRepository.updateServiceWallet(
          platformId,
          id,
          rest,
        );
      }),
    );
  }
}
