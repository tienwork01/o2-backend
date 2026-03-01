import {
  Controller,
} from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { FormType } from '@prisma/client';
import { QueueStaffRepository } from './queue-staffs/queue-staff.repository';
import { PrescriptionsService } from './prescriptions/prescriptions.service';
import { CreateServiceWalletDto } from './service-wallets/dto/create-service-wallet.dto';
import { ServiceWalletService } from './service-wallets/service-wallet.service';
import { FilterServiceWalletDto } from './service-wallets/dto/filter-service-wallet.dto';
import { VisitService } from './visits/visit.service';
import { CreatePrescriptionItemDto } from './prescriptions/dto/create-prescriptions.dto';
import { VisitCashierOrderService } from './visits-list/order-cashier/visit-cashier-order.service';
import { CustomerStaffAssignmentService } from './visits-list/customer-staff-assignments/customer-staff-assignment.service';
import { ClinicalInfoService } from './visits-list/clinical-info/clinical-info.service';

@Controller()
export class ClinicServiceGrpcController {
  constructor(
    private readonly prescriptionsService: PrescriptionsService,
    private readonly serviceWalletService: ServiceWalletService,
    private readonly visitService: VisitService,
    private readonly visitCashierOrderService: VisitCashierOrderService,
    private readonly customerStaffAssignmentService: CustomerStaffAssignmentService,
    private readonly clinicalInfoService: ClinicalInfoService,
    private readonly queueStaffRepository: QueueStaffRepository,
  ) { }

  @GrpcMethod('ClinicServices', 'getPrescriptionByCode')
  async getPrescriptionByCode(data: {
    platformId: number;
    prescriptionCode: string;
  }) {
    const result = await this.prescriptionsService.getPrescriptionByCode(data.platformId, data.prescriptionCode);
    return {
      prescription: result,
    };
  }

  @GrpcMethod('ClinicServices', 'getPrescriptionByVisitId')
  async getPrescriptionByVisitId(data: {
    platformId: number;
    visitId: number;
  }) {
    const result = await this.prescriptionsService.getPrescriptionByVisitId(data.platformId, data.visitId);
    return {
      prescription: result,
    };
  }

  @GrpcMethod('ClinicServices', 'updateActualPurchaseQuantityInPrescription')
  async updateActualPurchaseQuantityInPrescriptionGrpc(data: {
    platformId: number;
    prescriptionCode: string;
    body: {
      productId: number;
      actualPurchaseQuantity: number;
    }[];
    operation: 'increment' | 'decrement';
  }) {
    await this.prescriptionsService.updateActualPurchaseQuantityInPrescription(data.platformId, data.prescriptionCode, data.body, data.operation);
    return {
      updatedPrescriptionCode: data.prescriptionCode,
    };
  }

  @GrpcMethod('ClinicServices', 'createPrescriptionItems')
  async createPrescriptionItemsGrpc(data: {
    platformId: number;
    prescriptionId: number;
    body: CreatePrescriptionItemDto[];
  }) {
    await this.prescriptionsService.createPrescriptionItems(data.platformId, data.prescriptionId, data.body);
    return {
      updatedPrescriptionId: data.prescriptionId,
    };
  }

  @GrpcMethod('ClinicServices', 'deletePrescriptionAdditionalItems')
  async deletePrescriptionAdditionalItemsGrpc(data: {
    prescriptionId: number;
  }) {
    await this.prescriptionsService.deletePrescriptionAdditionalItems(data.prescriptionId);
    return {
      updatedPrescriptionId: data.prescriptionId,
    };
  }

  @GrpcMethod('ClinicServices', 'createServiceWallets')
  async createServiceWalletsGrpc(data: {
    platformId: number,
    prescriptionCode: string,
    body: CreateServiceWalletDto[]
  }) {
    const prescriptionCode = data.prescriptionCode !== '' ? data.prescriptionCode : undefined;
    const result = await this.serviceWalletService.createServiceWallets(data.platformId, data.body, prescriptionCode);
    return {
      createdServiceWalletIds: result.map((item) => item.id),
    };
  }

  @GrpcMethod('ClinicServices', 'deleteServiceWalletsByIds')
  async deleteServiceWalletGrpc(data: {
    platformId: number;
    serviceWalletIds: number[];
  }) {
    await this.serviceWalletService.deleteServiceWalletsByIds(data.platformId, data.serviceWalletIds);
    return {
      deletedServiceWalletIds: data.serviceWalletIds,
    };
  }

  @GrpcMethod('ClinicServices', 'getListSingleServiceWallets')
  async getListSingleServiceWalletsGrpc(data: { platformId: number, filter: FilterServiceWalletDto }) {
    const filter = {
      customerId: data.filter?.customerId !== 0 ? data.filter.customerId : undefined,
      productIds: data.filter?.productIds?.length !== 0 ? data.filter.productIds : undefined,
      orderId: data.filter?.orderId ? data.filter.orderId : undefined,
      comboIds: undefined,
    };
    const result = await this.serviceWalletService.getListSingleServiceWallets(data.platformId, filter);
    return {
      singleServiceWallets: result,
    };
  }

  @GrpcMethod('ClinicServices', 'getListComboServiceWalletsGrpc')
  async getListComboServiceWalletsGrpc(data: { platformId: number, filter: FilterServiceWalletDto }) {
    const filter = {
      customerId: data.filter?.customerId !== 0 ? data.filter.customerId : undefined,
      productIds: undefined,
      orderId: data.filter?.orderId ? data.filter.orderId : undefined,
      comboIds: data.filter?.comboIds?.length !== 0 ? data.filter.comboIds : undefined,
    };
    const result = await this.serviceWalletService.getListComboServiceWallets(data.platformId, filter);
    return {
      comboServiceWallets: result,
    };
  }

  @GrpcMethod('ClinicServices', 'updateQuantitiesInServiceWalletsGrpc')
  async updateQuantitiesInServiceWalletsGrpc(data: {
    platformId: number;
    orderId: number;
    body: {
      isSingle: boolean;
      productId: number;
      comboId?: number;
      quantity: number;
    }[],
    isDeduct: boolean;
  }) {
    if (!data.isDeduct) {
      await this.serviceWalletService.updateQuantitiesInServiceWallets(data.platformId, data.orderId, data.body);
    } else {
      await this.serviceWalletService.deductQuantityByOrderId(
        data.platformId,
        data.orderId,
        data.body,
      );
    }

    return {
      updatedServiceWallets: data.body,
    };
  }

  @GrpcMethod('ClinicServices', 'getAllVisitImagesByCustomerId')
  async getAllVisitImagesByCustomerIdGrpc(data: {
    platformId: number;
    customerId: number;
  }) {
    const result = await this.visitService.getAllVisitImagesByCustomerId(data.platformId, data.customerId);
    return { images: result };
  }

  @GrpcMethod('ClinicServices', 'findMostRecentCheckupByCustomerId')
  async findMostRecentCheckupByCustomerId(data: {
    platformId: number;
    customerId: number;
  }) {
    const result = await this.visitService.findMostRecentCheckupByCustomerId(data.platformId, data.customerId);
    return { result };
  }

  @GrpcMethod('ClinicServices', 'findVisitCountByCustomerIds')
  async findVisitCountByCustomerIdsGrpc(data: {
    platformId: number;
    customerIds: number[];
  }) {
    const result = await this.visitService.findVisitCountByCustomerIds(data.platformId, data.customerIds);
    return { result };
  }

  @GrpcMethod('ClinicServices', 'findCheckupCountByCustomerIds')
  async findCheckupCountByCustomerIdsGrpc(data: {
    platformId: number;
    customerIds: number[];
  }) {
    const result = await this.visitService.findCheckupCountByCustomerIds(data.platformId, data.customerIds);
    return { result };
  }

  @GrpcMethod('ClinicServices', 'findCurrentVisitMovement')
  async findCurrentVisitMovementGrpc(data: {
    platformId: number;
    customerId: number;
  }) {
    const result = await this.visitService.getCurrentVisitMovement(data.platformId, data.customerId);
    return { visitId: result?.visitId };
  }

  @GrpcMethod('ClinicServices', 'findVisitMovement')
  async findVisitMovementGrpc(data: {
    platformId: number;
    visitId: number;
  }) {
    const visitMovements = await this.visitService.getListVisitMovementsByVisitId(data.platformId, data.visitId);
    return { visitMovements };
  }

  @GrpcMethod('ClinicServices', 'getProductsByOrderIdAndProductIds')
  async getProductsByOrderIdAndProductIds(data: {
    orderId: number;
    platformId: number;
    singleIds: number[];
    comboIds: number[];
  }) {
    const result = await this.serviceWalletService.getProductsByOrderIdAndProductIds(data.platformId, data.orderId, data.singleIds, data.comboIds);
    return result;
  }

  @GrpcMethod('ClinicServices', 'updateIsFormFilled')
  async updateIsFormFilled(data: {
    platformId: number;
    id: number;
    isFormFilled: boolean;
    type: FormType;
  }) {
    const id = await this.visitService.updateIsFormFilled(data.platformId, data.id, data.isFormFilled, data.type);
    return {
      id,
    };
  }

  @GrpcMethod('ClinicServices', 'updateStaff')
  async updateStaff(data: {
    platformId: number;
    id: number;
    staffId: number;
    staffName: string;
    staffLegalName: string;
  }) {
    const id = await this.visitService.updateStaff(data.platformId, data.id, data.staffId, data.staffName, data.staffLegalName);
    return {
      id,
    };
  }

  @GrpcMethod('ClinicServices', 'getListServiceWalletForRollbackGrpc')
  async getListServiceWalletForRollbackGrpc(data: {
    platformId: number,
    customerId: number;
    productIds: number[];
    comboIds: number[];
  }) {
    const result = await this.serviceWalletService.getListServiceWalletForRollback(data);
    return {
      serviceWallets: result,
    };
  }

  @GrpcMethod('ClinicServices', 'rollbackQuantitiesInServiceWalletsGrpc')
  async rollbackQuantitiesInServiceWalletsGrpc(data: {
    platformId: number,
    body: {
      id: number;
      availableQuantity: number;
    }[],
  }) {
    const result = await this.serviceWalletService.updateListServiceWalletForRollback(data.platformId, data.body);

    return {
      updatedServiceWallets: result,
    };
  }

  @GrpcMethod('ClinicServices', 'getPrescriptionsByCodes')
  async getPrescriptionsByCodes(data: {
    platformId: number;
    codes: string[];
  }) {
    const prescriptions = await this.prescriptionsService.findPrescriptionsByCodes(data.platformId, data.codes);
    return {
      prescriptions,
    };
  }

  @GrpcMethod('ClinicServices', 'getVisitById')
  async getVisitById(data: {
    platformId: number;
    id: number;
  }) {
    const { visit } = await this.visitService.findOne(data.platformId, data.id);
    return visit;
  }

  @GrpcMethod('ClinicServices', 'getListVisitsByCustomerId')
  async getListVisitsByCustomerIdGrpc(data: {
    platformId: number;
    customerId: number;
  }) {
    const visits = await this.visitService.getListVisitsByCustomerId(data.platformId, data.customerId);

    return {
      visits,
    };
  }

  @GrpcMethod('ClinicServices', 'getListVisitsByCustomerIdSearchStaffName')
  async getListVisitsByCustomerIdSearchStaffNameGrpc(data: {
    platformId: number;
    customerId: number;
    searchStaffName?: string;
    titleName: string;
    branchId?: number;
    titleIds: number[];
  }) {
    const staffs = await this.visitService.getListVisitsByCustomerIdSearchStaffName(data.platformId, data.customerId, {
      titleName: data.titleName,
      titleIds: data.titleIds,
      branchId: data.branchId,
      searchStaffName: data.searchStaffName,
    });
    return {
      staffs,
    };
  }

  @GrpcMethod('ClinicServices', 'getListVisitIdHistoryByCustomerId')
  async getListVisitIdHistoryByCustomerId(data: {
    platformId: number;
    customerId: number;
  }) {
    const result = await this.visitService.getListVisitIdHistoryByCustomerId(data.platformId, data.customerId);
    return {
      visitIds: result,
    };
  }

  @GrpcMethod('ClinicServices', 'findLatestVisitByCustomerId')
  async findLatestVisitByCustomerId(data: {
    platformId: number;
    customerId: number;
  }) {
    const result = await this.visitService.findLatestVisitByCustomerId(data.platformId, data.customerId);
    return {
      visitId: result?.id,
    };
  }

  @GrpcMethod('ClinicServices', 'updateVisitCashier')
  async updateVisitCashier(data: {
    platformId: number;
    visitId: number;
    cashierStaffId: number;
    cashierStaffName: string;
  }) {
    await this.visitCashierOrderService.updateVisitCashier(data.platformId, data.visitId, {
      cashierStaffId: data.cashierStaffId,
      cashierStaffName: data.cashierStaffName,
    });
    return {
      visitId: data.visitId,
    };
  }

  @GrpcMethod('ClinicServices', 'updateCustomerStaffAssignment')
  async updateCustomerStaffAssignment(data: {
    platformId: number;
    customerId: number;
    staffs: {
      staffId: number;
      staffName: string;
      staffPhone: string;
      staffTitleId: number;
    }[]
  }) {
    await this.customerStaffAssignmentService.updateCustomerStaffAssignment(data.platformId, data.customerId, data.staffs);
    return {
      customerId: data.customerId,
    };
  }

  @GrpcMethod('ClinicServices', 'updateVisitClinicalInfo')
  async updateVisitClinicalInfo(data: {
    platformId: number;
    visitId: number;
    progresses: string[];
    stages: string[];
  }) {
    await this.clinicalInfoService.updateVisitClinicalInfo(data.platformId, data.visitId, data);
    return {
      visitId: data.visitId,
    };
  }

  @GrpcMethod('ClinicServices', 'setStaffActiveStatus')
  async setStaffActiveStatus(data: {
    platformId: number;
    staffId: number;
    isActive: boolean
  }) {
    await this.queueStaffRepository.setStaffActiveStatus(data.platformId, data.staffId, data.isActive);
  }

  @GrpcMethod('ClinicServices', 'updateAdviceNurseInServiceWallet')
  async updateAdviceNurseInServiceWallet(data: {
    platformId: number,
    visitId: number,
    adviceNurse: string,
  }) {
    return this.serviceWalletService.updateAdviceNurseGrpc(data.platformId, data.visitId, data.adviceNurse);
  }

  @GrpcMethod('ClinicServices', 'updateCheckupFormFileUrl')
  async updateCheckupFormFileUrl(data: {
    platformId: number;
    id: number;
    url: string;
  }) {
    await this.visitService.updateCheckupFormFileUrl(data.platformId, data.id, data.url);
  }

  @GrpcMethod('ClinicServices', 'updateIsInformationFormFilledByPharmacist')
  async updateIsInformationFormFilledByPharmacist(data: {
    platformId: number;
    visitId: number;
    isInformationFormFilledByPharmacist: boolean;
  }) {
    await this.visitService.updateIsInformationFormFilledByPharmacist(data.platformId, data.visitId, data.isInformationFormFilledByPharmacist);
    return {
      visitId: data.visitId,
    };
  }
}
