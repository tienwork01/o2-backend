/* eslint-disable no-restricted-syntax */
import {
  CACHE_CONSTANT,
  COMMON_CONSTANT,
  Errors,
  FieldLabels,
  INTEGRATED_PRESCRIPTION_ENDPOINTS,
  INTEGRATED_PRESCRIPTION_SEND_STATUS,
} from '@n-constants';
import { logger, makePaginationResponse } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';

import {
  FindCustomerByIdRequest, FindCustomerByIdResponse, FindCustomersByIdsRequest, FindCustomersByIdsResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { firstValueFrom } from 'rxjs';
import {
  FormType, IntegrationServiceCategory, MedicineType, PrescriptionSendStatus, Prisma,
} from '@prisma/client';
import { GetPrescriptionByVisitIdRequest, GetPrescriptionByVisitIdResponse, GetPrescriptionByVisitIdResponse_Prescription_PrescriptionItem } from '@n-protos/gen/src/protos/clinic-services_pb';
import {
  GetListFormResponsesByReferenceCodesRequest, GetListFormResponsesByReferenceCodesResponse, GetLatestFormResponseRequest, GetLatestFormResponseResponse,
} from '@n-protos/gen/src/protos/form-services_pb';
import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { BaseException } from '@n-exceptions/exception.filter';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import {
  FindStaffByIdRequest, FindStaffByIdResponse, GetSignDataRequest, GetSignDataResponse,
} from '@n-protos/gen/src/protos/auth-services_pb';
import moment from 'moment-timezone';
import { mapKeys } from '@n-utils/map-key.util';
import { EXPORT_INTEGRATED_PRESCRIPTION_MAPPING } from '@n-constants/mapping.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { GetUserDto } from '@n-dtos';
import { CategoryRepository } from '../categories/categories.repository';
import { PrescriptionsRepository } from './prescriptions.repository';
import { FilterPrescriptionDto } from './dtos/filter-prescription.dto';
import { DiseasesRepository } from '../diseases/diseases.repository';
import { SendPrescriptionDto } from './dtos/send-prescription.dto';

@Injectable()
export class PrescriptionsService {
  private clinicGrpcClient;

  private customerGrpcClient;

  private formGrpcClient;

  private authGrpcClient;

  private algorithm = 'aes-256-cbc';

  private prescriptionPasswordEncryptionKey: Buffer;

  private integratedPrescriptionUrl: string;

  private readonly logger = logger({
    infoFile: 'integrated-prescription-info.log',
    errorFile: 'integrated-prescription-error.log',
  });

  private readonly loggerTerminal = new Logger('IntegratedPrescriptionService');

  constructor(
    private readonly prescriptionsRepository: PrescriptionsRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly diseaseRepository: DiseasesRepository,
    protected readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('FORM_GRPC_SERVICE') private readonly formGrpc: ClientGrpc,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,

    private readonly configService: ConfigService,
    private readonly httpService: HttpService,

  ) {
    this.clinicGrpcClient = this.clinicGrpc.getService('ClinicServices');
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
    this.formGrpcClient = this.formGrpc.getService('FormServices');
    this.authGrpcClient = this.authGrpc.getService('AuthServices');
    const encryptionKey = this.configService.get('app.prescriptionPasswordEncryptionKey');
    this.prescriptionPasswordEncryptionKey = Buffer.from(encryptionKey, 'utf8');
    this.integratedPrescriptionUrl = this.configService.get('app.integratedPrescriptionUrl');
  }

  private parseProductName(productName: string) {
    const match = productName.match(/^(.+?) \((.+?)\)$/);

    if (match) {
      return {
        medicine: match[2] || '',
        brandNameDrug: match[1] || '',
      };
    }

    return {
      medicine: productName,
      brandNameDrug: productName,
    };
  }

  async findAll(platformId: number, filter: FilterPrescriptionDto) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.prescriptionsRepository.findAll(platformId, filter);
    const { count } = await this.prescriptionsRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async export(platformId: number, filter: FilterPrescriptionDto, limit: number, offset: number) {
    const prescriptions = await this.prescriptionsRepository.export(platformId, filter, offset, limit);

    const formattedPrescriptions = prescriptions.map((prescription) => {
      const { medicine, brandNameDrug } = this.parseProductName(prescription.productName);

      return {
        ...prescription,
        prescriptionTime: moment(prescription.prescriptionDate).tz(TIMEZONE_VN).format('HH:mm:ss, DD/MM/YYYY'),
        // eslint-disable-next-line max-len
        medicationCourse: `Đợt 1, (${moment(prescription.prescriptionDate).tz(TIMEZONE_VN).format('DD/MM/YYYY')} - ${prescription.appointmentDate ? moment(prescription.appointmentDate).tz(TIMEZONE_VN).format('DD/MM/YYYY') : moment(prescription.prescriptionDate).tz(TIMEZONE_VN).format('DD/MM/YYYY')})`,
        prescriptionDate: moment(prescription.prescriptionDate).tz(TIMEZONE_VN).format('DD/MM/YYYY'),
        sendDate: prescription.sendDate ? moment(prescription.sendDate).tz(TIMEZONE_VN).format('DD/MM/YYYY HH:mm:ss') : null,
        sendStatus: INTEGRATED_PRESCRIPTION_SEND_STATUS[prescription.sendStatus],
        birth: prescription.birth ? moment(prescription.birth).tz(TIMEZONE_VN).format('DD/MM/YYYY') : null,
        appointmentDate: prescription.appointmentDate ? moment(prescription.appointmentDate).tz(TIMEZONE_VN).format('DD/MM/YYYY') : null,
        medicine,
        brandNameDrug,
        signature: prescription.digitalSignature ? 'Có' : 'Không',
      };
    });

    return formattedPrescriptions.map((prescription) => mapKeys(prescription, EXPORT_INTEGRATED_PRESCRIPTION_MAPPING));
  }

  async findById(platformId: number, id: number) {
    const prescription = await this.prescriptionsRepository.findById(platformId, id);

    if (!prescription) {
      return null;
    }

    const findCustomerByIdRequest = new FindCustomerByIdRequest({
      platformId,
      customerId: prescription.customerId,
    });

    const findCustomerById = this.customerGrpcClient.findCustomerById(findCustomerByIdRequest);

    const customer = new FindCustomerByIdResponse(await firstValueFrom(findCustomerById));

    return {
      ...prescription,
      customerAvatarUrl: customer.avatarUrl,
      customerEmail: customer.email,
      medicationCourse: {
        index: 1,
        from: prescription.prescriptionDate,
        to: prescription.appointmentDate ?? prescription.prescriptionDate,
      },
      customerLatestAddress: [customer?.address, customer?.ward, customer?.district, customer?.province]
        .filter(Boolean)
        .join(', '),
      items: prescription.items.map((item) => {
        const { medicine, brandNameDrug } = this.parseProductName(item.productName);

        return {
          medicine,
          brandNameDrug,
          ...item,
        };
      }),
    };
  }

  async create(platformId: number, visitId: number, customerId: number) {
    const existPrescription = await this.prescriptionsRepository.findByVisitId(platformId, visitId);

    if (existPrescription) {
      return existPrescription;
    }

    const getPrescriptionByVisitIdRequest = new GetPrescriptionByVisitIdRequest({
      platformId,
      visitId,
    });

    const getPrescriptionByVisitId = this.clinicGrpcClient.getPrescriptionByVisitId(getPrescriptionByVisitIdRequest);

    const getPrescriptionByVisitIdResponse = new GetPrescriptionByVisitIdResponse(await firstValueFrom(getPrescriptionByVisitId));

    const { prescription } = getPrescriptionByVisitIdResponse;

    if (!prescription || !prescription?.createdById) {
      return null;
    }

    const medicineGroupedByType = prescription?.items
      .filter((item) => !item.isAdditionalItemFromOrder && item.medicineType)
      .reduce((acc: Record<string, Prisma.IntegrationServicePrescriptionItemUncheckedCreateWithoutPrescriptionInput[]>, item) => {
        acc[item.medicineType] = acc[item.medicineType] || [];
        acc[item.medicineType].push({
          platformId,
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          quantity: item.quantity,
          uomId: item.uomId,
          usageInstructions: [this.getDosage(item), item.usageInstructions].filter(Boolean).join(', '),
        });
        return acc;
      }, {});

    if (Object.keys(medicineGroupedByType).length === 0) {
      return null;
    }

    const { diagnosis, advice, appointmentDate } = await this.getFieldValues(platformId, visitId);

    const diseases = (await Promise.all(this.getDiagnosisNames(diagnosis).map((diagnosisName) => this.diseaseRepository.findByDiagnosis(platformId, diagnosisName)))).filter(Boolean);

    const weight = await this.getWeight(platformId, customerId, visitId);

    const branch = await this.categoryRepository.getCategoryById(prescription.branchId);

    const { nationalPrescriptionCode } = (branch.metadata as unknown as { nationalPrescriptionCode: string });

    const { customer, guardian } = await this.getCustomerInfo(platformId, customerId);

    const createData: Prisma.IntegrationServicePrescriptionUncheckedCreateInput[] = Object.entries(medicineGroupedByType).map(([medicineType, items]) => ({
      platformId,
      code: this.generateCode(nationalPrescriptionCode, prescription.integrationBaseCode, medicineType as MedicineType),
      referenceCode: prescription.code,
      visitId,
      type: medicineType as MedicineType,
      branchId: prescription.branchId,
      customerId,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerAddress: [customer.address, customer.ward, customer.district, customer.province]
        .filter(Boolean)
        .join(', '),
      identificationNumber: customer.identificationNumber,
      healthId: customer.healthId,
      healthInsuranceNumber: customer.healthId,

      sex: customer.sex,
      birth: customer.birth ? new Date(customer.birth) : null,
      weight,

      diagnosisCode: diseases.map((disease) => disease?.diseaseCode).join(', '),
      diagnosisName: diseases.map((disease) => disease?.diseaseNameVi).join(', '),
      conclusion: diseases.map((disease) => disease?.diseaseNameVi).join(', '),

      // medicationCourse
      advice: Array.isArray(advice) ? advice.join('; ') : advice,
      appointmentDate: appointmentDate ? new Date(appointmentDate) : null,
      prescriptionDate: new Date(prescription.createdAt),

      guardianName: guardian?.name,
      guardianPhone: guardian?.phone,
      guardianAddress: guardian?.address,

      doctorId: prescription.createdById,
      doctorName: prescription.createdByName,

      items: {
        createMany: {
          data: items,
        },
      },
    }));

    for (const data of createData) {
      await this.prescriptionsRepository.create(data);
    }

    return createData;
  }

  private getDosage(item: GetPrescriptionByVisitIdResponse_Prescription_PrescriptionItem) {
    return [{
      label: 'Ngày',
      value: Number(item.morningDosage ?? 0) + Number(item.noonDosage ?? 0) + Number(item.afternoonDosage ?? 0) + Number(item.eveningDosage ?? 0),
    },
    {
      label: 'sáng',
      value: Number(item.morningDosage ?? 0),
    },
    {
      label: 'trưa',
      value: Number(item.noonDosage ?? 0),
    },
    {
      label: 'chiều',
      value: Number(item.afternoonDosage ?? 0),
    },
    {
      label: 'tối',
      value: Number(item.eveningDosage ?? 0),
    },
    ].filter((instruction) => instruction.value > 0)
      .map((instruction, index) => `${instruction.label} ${instruction.value}${index === 0 ? ` ${item.dosageUnit?.name?.toLowerCase()}` : ''}`).join(', ');
  }

  private async getFieldValues(platformId: number, visitId: number) {
    const getListFormResponsesByReferenceCodesRequest = new GetListFormResponsesByReferenceCodesRequest({
      platformId,
      referenceCodes: [visitId.toString()],
      formType: FormType.MEDICAL_RECORD,
    });

    const getListFormResponsesByReferenceCodes = this.formGrpcClient.getListFormResponsesByReferenceCodes(getListFormResponsesByReferenceCodesRequest);

    const getListFormResponsesByReferenceCodesResponse = new GetListFormResponsesByReferenceCodesResponse(await firstValueFrom(getListFormResponsesByReferenceCodes));

    const { formResponses } = getListFormResponsesByReferenceCodesResponse;

    const fieldResponses = formResponses.flatMap((formResponse) => formResponse.fieldResponses);

    const diagnosisField = fieldResponses.find((fieldResponse) => fieldResponse.field.label === FieldLabels.DIAGNOSIS);

    const diagnosis = diagnosisField?.metadata ? (JSON.parse(diagnosisField.metadata) as { value: any })?.value : null;

    const adviceField = fieldResponses.find((fieldResponse) => fieldResponse.field.label === FieldLabels.ADVICE);

    const advice = adviceField?.metadata ? (JSON.parse(adviceField.metadata) as { value: any })?.value : null;

    const appointmentDateField = fieldResponses.find((fieldResponse) => fieldResponse.field.label === FieldLabels.APPOINTMENT_DATE);

    const appointmentDate = appointmentDateField?.metadata ? (JSON.parse(appointmentDateField.metadata) as { value: any })?.value : null;

    return {
      diagnosis,
      advice,
      appointmentDate,
    };
  }

  private async getWeight(platformId: number, customerId: number, currentVisitId: number) {
    const getLatestFormResponseRequest = new GetLatestFormResponseRequest({
      platformId,
      customerId,
      formType: FormType.INFORMATION_COLLECTION,
      currentVisitId,
    });

    const getLatestFormResponse = this.formGrpcClient.getLatestFormResponse(getLatestFormResponseRequest);

    const getLatestFormResponseResponse = new GetLatestFormResponseResponse(await firstValueFrom(getLatestFormResponse));

    const { formResponses } = getLatestFormResponseResponse;

    const fieldResponses = formResponses?.flatMap((formResponse) => formResponse.fieldResponses);

    const weightField = fieldResponses?.find((fieldResponse) => fieldResponse.field.label === FieldLabels.WEIGHT);

    const weight = weightField?.metadata ? (JSON.parse(weightField.metadata) as { value: any })?.value : null;

    return weight;
  }

  private generateCode(prefix: string, integrationBaseCode: string, type: MedicineType) {
    return `${prefix}${integrationBaseCode}-${type.toLowerCase()}`;
  }

  async updateCustomerInfo(platformId: number, customerId: number) {
    const prescriptions = await this.prescriptionsRepository.findNotSentByCustomerId(platformId, customerId);

    if (!prescriptions?.length) {
      return null;
    }

    const { customer, guardian } = await this.getCustomerInfo(platformId, customerId);

    return this.prescriptionsRepository.updateMany({
      platformId,
      customerId,
      sendStatus: {
        not: PrescriptionSendStatus.SENT,
      },
    }, {
      customerName: customer.name,
      customerPhone: customer.phone,
      customerAddress: [customer.address, customer.ward, customer.district, customer.province]
        .filter(Boolean)
        .join(', '),
      identificationNumber: customer.identificationNumber,
      healthId: customer.healthId,
      healthInsuranceNumber: customer.healthId,

      sex: customer.sex,
      birth: customer.birth ? new Date(customer.birth) : null,

      guardianName: guardian?.name,
      guardianPhone: guardian?.phone,
      guardianAddress: guardian?.address,
    });
  }

  async updateMedicalInfo(platformId: number, visitId: number, diagnosis: string) {
    const prescriptions = await this.prescriptionsRepository.findNotSentByVisitId(platformId, visitId);

    if (!prescriptions?.length) {
      return null;
    }

    const diseases = (await Promise.all(this.getDiagnosisNames(diagnosis).map((diagnosisName) => this.diseaseRepository.findByDiagnosis(platformId, diagnosisName)))).filter(Boolean);

    return this.prescriptionsRepository.updateMany({
      platformId,
      visitId,
      sendStatus: {
        not: PrescriptionSendStatus.SENT,
      },
    }, {
      diagnosisCode: diseases.map((disease) => disease?.diseaseCode).join(', '),
      diagnosisName: diseases.map((disease) => disease?.diseaseNameVi).join(', '),
      conclusion: diseases.map((disease) => disease?.diseaseNameVi).join(', '),
    });
  }

  async updateAppointmentInfo(platformId: number, visitId: number, appointmentDate: string, advice: string) {
    const prescriptions = await this.prescriptionsRepository.findNotSentByVisitId(platformId, visitId);

    if (!prescriptions?.length) {
      return null;
    }

    return this.prescriptionsRepository.updateMany({
      platformId,
      visitId,
      sendStatus: {
        not: PrescriptionSendStatus.SENT,
      },
    }, {
      advice,
      appointmentDate: appointmentDate ? new Date(appointmentDate) : null,
    });
  }

  async updatePrescriptionItems(platformId: number, visitId: number) {
    const prescriptions = await this.prescriptionsRepository.findNotSentByVisitId(platformId, visitId);

    if (!prescriptions?.length) {
      return null;
    }

    const getPrescriptionByVisitIdRequest = new GetPrescriptionByVisitIdRequest({
      platformId,
      visitId,
    });

    const getPrescriptionByVisitId = this.clinicGrpcClient.getPrescriptionByVisitId(getPrescriptionByVisitIdRequest);

    const getPrescriptionByVisitIdResponse = new GetPrescriptionByVisitIdResponse(await firstValueFrom(getPrescriptionByVisitId));

    const { prescription } = getPrescriptionByVisitIdResponse;

    if (!prescription || !prescription?.createdById) {
      return null;
    }

    const medicineGroupedByType = prescription?.items
      .filter((item) => !item.isAdditionalItemFromOrder && item.medicineType)
      .reduce((acc: Record<string, Prisma.IntegrationServicePrescriptionItemUncheckedCreateWithoutPrescriptionInput[]>, item) => {
        acc[item.medicineType] = acc[item.medicineType] || [];
        acc[item.medicineType].push({
          platformId,
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          quantity: item.quantity,
          uomId: item.uomId,
          usageInstructions: [this.getDosage(item), item.usageInstructions].filter(Boolean).join(', '),
        });
        return acc;
      }, {});

    if (Object.keys(medicineGroupedByType).length === 0) {
      return null;
    }

    const results = [];

    for (const prescriptionRecord of prescriptions) {
      const itemsForType = medicineGroupedByType[prescriptionRecord.type];

      if (itemsForType && itemsForType.length > 0) {
        const result = await this.prescriptionsRepository.updatePrescriptionItems(
          platformId,
          prescriptionRecord.id,
          itemsForType,
        );
        results.push(result);
      }
    }

    return results;
  }

  async signInForBranch(branch: IntegrationServiceCategory) {
    const { prescriptionInterconnectCode } = (branch.metadata as unknown as { prescriptionInterconnectCode: string });
    const { prescriptionInterconnectPassword } = (branch.metadata as unknown as { prescriptionInterconnectPassword: string });

    if (!prescriptionInterconnectCode || !prescriptionInterconnectPassword) {
      throw new BaseException(Errors.INTEGRATION.MISSING_BRANCH_INTERCONNECT_CODE_OR_PASSWORD);
    }

    const decryptedPassword = this.decrypt(prescriptionInterconnectPassword);

    const body = {
      ma_lien_thong_co_so_kham_chua_benh: prescriptionInterconnectCode,
      password: decryptedPassword,
    };

    this.loggerTerminal.debug('Signing in for branch', branch.id);
    this.logger.info('Signing in for branch', branch.id);

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          this.integratedPrescriptionUrl + INTEGRATED_PRESCRIPTION_ENDPOINTS.SIGN_IN_FOR_BRANCH,
          body,
        ),
      );

      this.loggerTerminal.debug('Signed in for branch successfully');
      this.logger.info('Signed in for branch successfully');

      const { token } = response.data;

      await this.cacheManager.set(
        CACHE_CONSTANT.INTEGRATED_PRESCRIPTION_BRANCH_TOKEN(branch.id),
        token,
        { ttl: 60 * 60 * 24 * 7 },
      );

      return token;
    } catch (error) {
      this.loggerTerminal.error('Failed to sign in for branch', error.response?.data);
      this.logger.error('Failed to sign in for branch', error.response?.data);

      if (error.response?.data?.[0] === 'Mã liên thông cơ sở khám chữa bệnh hoặc mật khẩu không đúng') {
        throw new BaseException(Errors.INTEGRATION.WRONG_BRANCH_INTERCONNECT_CODE_OR_PASSWORD);
      }

      throw new BaseException(Errors.INTEGRATION.FAILED_TO_SIGN_IN_FOR_BRANCH);
    }
  }

  async addDoctor(interconnectCode: string, branch: IntegrationServiceCategory) {
    const accessToken =
      await this.cacheManager.get(CACHE_CONSTANT.INTEGRATED_PRESCRIPTION_BRANCH_TOKEN(branch.id)) ??
      await this.signInForBranch(branch);

    const body = {
      ma_lien_thong_bac_si: interconnectCode,
    };

    this.loggerTerminal.debug(`Adding doctor with code ${interconnectCode} to branch ${branch.id}`);
    this.logger.info(`Adding doctor with code ${interconnectCode} to branch ${branch.id}`);
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          this.integratedPrescriptionUrl + INTEGRATED_PRESCRIPTION_ENDPOINTS.ADD_DOCTOR,
          body,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        ),
      );

      this.loggerTerminal.debug(`Added doctor with code ${interconnectCode} to branch ${branch.id} successfully`, response.data);
      this.logger.info(`Added doctor with code ${interconnectCode} to branch ${branch.id} successfully`, response.data);
    } catch (error) {
      this.loggerTerminal.error('Error adding doctor', error.response?.data);
      this.logger.error('Error adding doctor', error.response?.data);

      if (error.response?.data?.message === 'Bác sĩ không tồn tại trong hệ thống hoặc chưa được duyệt mã định danh') {
        throw new BaseException(Errors.INTEGRATION.DOCTOR_NOT_FOUND_OR_NOT_VERIFIED);
      }

      throw new BaseException(Errors.INTEGRATION.ERROR_ADDING_DOCTOR);
    }
  }

  async signInForDoctor(platformId: number, doctorId: number, branchId: number) {
    const findStaffByIdRequest = new FindStaffByIdRequest({
      platformId,
      staffIds: [doctorId],
    });

    const findStaffById = this.authGrpcClient.findStaffById(findStaffByIdRequest);

    const findStaffByIdResponse = new FindStaffByIdResponse(await firstValueFrom(findStaffById));

    const staff = findStaffByIdResponse.staffs?.[0];

    if (!staff?.prescriptionInterconnectCode || !staff?.prescriptionInterconnectPassword) {
      throw new BaseException(Errors.INTEGRATION.MISSING_DOCTOR_INTERCONNECT_CODE_OR_PASSWORD);
    }

    const branch = await this.categoryRepository.getCategoryById(branchId);

    const prescriptionInterconnectCode = (branch?.metadata as unknown as { prescriptionInterconnectCode: string })?.prescriptionInterconnectCode;

    if (!prescriptionInterconnectCode) {
      throw new BaseException(Errors.INTEGRATION.MISSING_BRANCH_INTERCONNECT_CODE_OR_PASSWORD);
    }

    // Check if doctor is already logged into a different branch
    const activeBranchKey = CACHE_CONSTANT.INTEGRATED_PRESCRIPTION_DOCTOR_ACTIVE_BRANCH(staff.prescriptionInterconnectCode);
    const activeBranch = await this.cacheManager.get(activeBranchKey);

    if (activeBranch && activeBranch !== branchId.toString()) {
      this.loggerTerminal.warn(
        `Doctor ${doctorId} switching from branch ${activeBranch} to ${branchId}. Re-authenticating...`
      );
      this.logger.warn(
        `Doctor ${doctorId} switching from branch ${activeBranch} to ${branchId}`
      );

      // Delete old branch token
      const oldCacheKey = CACHE_CONSTANT.INTEGRATED_PRESCRIPTION_DOCTOR_TOKEN(
        Number(activeBranch),
        staff.prescriptionInterconnectCode
      );
      await this.cacheManager.del(oldCacheKey);
    }

    const cacheKey = CACHE_CONSTANT.INTEGRATED_PRESCRIPTION_DOCTOR_TOKEN(
      branchId,
      staff.prescriptionInterconnectCode
    );
    const cachedToken = await this.cacheManager.get(cacheKey);

    // If cached token exists AND this is the active branch, use it
    if (cachedToken && activeBranch === branchId.toString()) {
      return cachedToken as string;
    }

    await this.addDoctor(staff.prescriptionInterconnectCode, branch);

    try {
      const decryptedPassword = this.decrypt(staff.prescriptionInterconnectPassword);

      const body = {
        ma_lien_thong_co_so_kham_chua_benh: prescriptionInterconnectCode,
        ma_lien_thong_bac_si: staff.prescriptionInterconnectCode,
        password: decryptedPassword,
      };

      this.loggerTerminal.debug(`Signing in for doctor ${doctorId} in branch ${branchId}`);
      this.logger.info(`Signing in for doctor ${doctorId} in branch ${branchId}`);

      const response = await firstValueFrom(
        this.httpService.post(
          this.integratedPrescriptionUrl + INTEGRATED_PRESCRIPTION_ENDPOINTS.SIGN_IN_FOR_DOCTOR,
          body,
        ),
      );

      this.loggerTerminal.debug(`Signed in for doctor ${doctorId} in branch ${branchId} successfully`);
      this.logger.info(`Signed in for doctor ${doctorId} in branch ${branchId} successfully`);

      const { token } = response.data;

      // Cache token by branch + prescriptionInterconnectCode to avoid cross-branch reuse
      await this.cacheManager.set(
        CACHE_CONSTANT.INTEGRATED_PRESCRIPTION_DOCTOR_TOKEN(branchId, staff.prescriptionInterconnectCode,),
        token,
        { ttl: 60 * 60 * 24 * 7 },
      );

      // Store current active branch info
      await this.cacheManager.set(
        CACHE_CONSTANT.INTEGRATED_PRESCRIPTION_DOCTOR_ACTIVE_BRANCH(staff.prescriptionInterconnectCode),
        branchId.toString(),
        { ttl: 60 * 60 * 24 * 7 }
      );

      return token;
    } catch (error) {
      this.loggerTerminal.error('Failed to sign in for doctor', error.response?.data);
      this.logger.error('Failed to sign in for doctor', error.response?.data);

      switch (error.response?.data?.[0]) {
        case 'Mã liên thông hoặc mật khẩu không đúng':
          throw new BaseException(Errors.INTEGRATION.WRONG_DOCTOR_INTERCONNECT_CODE_OR_PASSWORD);
        case 'Bác sĩ chưa được thêm vào cơ sở khám chữa bệnh':
          throw new BaseException(Errors.INTEGRATION.DOCTOR_NOT_ADDED_TO_BRANCH);
        default:
          throw new BaseException(Errors.INTEGRATION.ERROR_SIGNING_IN_FOR_DOCTOR);
      }
    }
  }

  async findMany(platformId: number, filter: Prisma.IntegrationServicePrescriptionWhereInput) {
    return this.prescriptionsRepository.findMany(platformId, filter);
  }

  async send(sender: GetUserDto, body: SendPrescriptionDto) {
    const { platformId } = sender;
    const { ids: prescriptionIds, shouldUpdateAddress } = body;

    const prescriptions = await this.prescriptionsRepository.findMany(platformId, {
      id: {
        in: prescriptionIds,
      },
    });

    if (prescriptions.length !== prescriptionIds.length) {
      throw new BaseException(Errors.INTEGRATION.SOME_PRESCRIPTIONS_NOT_FOUND);
    }

    const latestPrescriptions = shouldUpdateAddress ? await this.updateCustomerAddress(platformId, prescriptions) : prescriptions;

    const filteredPrescriptions = latestPrescriptions
      .filter((prescription) => prescription.sendStatus !== PrescriptionSendStatus.SENT)
      .sort((a, b) => a.branchId - b.branchId);

    return this.prepareAndSendPrescriptions(filteredPrescriptions, platformId, sender);
  }

  async updateCustomerAddress(platformId: number, prescriptions: Awaited<ReturnType<typeof this.findMany>>) {
    const findCustomersByIdsRequest = new FindCustomersByIdsRequest({
      platformId,
      customerIds: prescriptions.map((prescription) => prescription.customerId),
    });
    const findCustomersByIds = this.customerGrpcClient.findCustomersByIds(findCustomersByIdsRequest);
    const findCustomersByIdsResponse = new FindCustomersByIdsResponse(await firstValueFrom(findCustomersByIds));
    const { customers } = findCustomersByIdsResponse;

    const prescriptionsWithLatestAddress = prescriptions.map((prescription) => {
      const customer = customers.find((one) => one.id === prescription.customerId);
      return {
        ...prescription,
        customerAddress: [customer?.address, customer?.ward, customer?.district, customer?.province]
          .filter(Boolean)
          .join(', '),
      };
    });

    await Promise.all(prescriptionsWithLatestAddress.map(async (prescription) => this.prescriptionsRepository.update(platformId, prescription.id, {
      customerAddress: prescription.customerAddress,
    })));

    return prescriptionsWithLatestAddress;
  }

  async prepareAndSendPrescriptions(prescriptions: Awaited<ReturnType<typeof this.findMany>>, platformId: number, sender?: { id: number, name: string }) {
    const successIds: number[] = [];
    const failedIds: number[] = [];

    for (const prescription of prescriptions) {
      try {
        // signInForDoctor handles cache lookup to avoid duplicated staff fetches
        const accessToken = await this.signInForDoctor(platformId, prescription.doctorId, prescription.branchId);

        const body = {
          loai_don_thuoc: prescription.type?.toLowerCase(),
          ma_don_thuoc: prescription.code,
          ho_ten_benh_nhan: prescription.customerName,
          ngay_sinh_benh_nhan: prescription.birth ? moment(prescription.birth).tz(TIMEZONE_VN).format('DD/MM/YYYY') : null,
          ma_dinh_danh_y_te: prescription.healthId,
          ma_dinh_danh_cong_dan: prescription.identificationNumber,
          can_nang: prescription.weight,
          // eslint-disable-next-line no-nested-ternary
          gioi_tinh: prescription.sex === 'Nam' ? 2 : prescription.sex === 'Nữ' ? 3 : 1,
          ma_so_bao_hiem_y_te: prescription.healthInsuranceNumber,
          thong_tin_nguoi_giam_ho: [prescription.guardianName, prescription.guardianPhone, prescription.guardianAddress]
            .filter(Boolean)
            .join(';'),
          dia_chi: prescription.customerAddress,
          chan_doan: [{
            ma_chan_doan: prescription.diagnosisCode,
            ten_chan_doan: prescription.diagnosisName,
            ket_luan: prescription.conclusion,
          }],
          dot_dung_thuoc: {
            dot: 1,
            tu_ngay: moment(prescription.prescriptionDate).tz(TIMEZONE_VN).format('DD/MM/YYYY'),
            den_ngay: prescription.appointmentDate ? moment(prescription.appointmentDate).tz(TIMEZONE_VN).format('DD/MM/YYYY')
              : moment(prescription.prescriptionDate).tz(TIMEZONE_VN).format('DD/MM/YYYY'),
          },
          luu_y: prescription.note,
          hinh_thuc_dieu_tri: 2,
          thong_tin_don_thuoc: prescription.items.map((item) => {
            const { medicine, brandNameDrug } = this.parseProductName(item.productName);

            return {
              ma_thuoc: item.sku,
              ten_thuoc: medicine,
              biet_duoc: brandNameDrug,
              so_luong: item.quantity,
              don_vi_tinh: item.uom.name,
              cach_dung: item.usageInstructions,
            };
          }),
          loi_dan: (prescription.advice || '').replace(/[<>]/g, ''),
          so_dien_thoai_nguoi_kham_benh: prescription.customerPhone,
          ngay_tai_kham: prescription.appointmentDate
            ? moment(prescription.appointmentDate).diff(moment(prescription.prescriptionDate), 'days')
            : null,
          ngay_gio_ke_don: moment(prescription.prescriptionDate).tz(TIMEZONE_VN).format('YYYY-MM-DD HH:mm:ss'),
        };

        const signature = await this.getSignature(platformId, prescription.doctorId, JSON.stringify(body));

        const finalBody = {
          ...body,
          signature,
        };

        this.loggerTerminal.debug(`Sending prescription ${prescription.id}`);
        this.logger.info(`Sending prescription ${prescription.id}`);

        const response = await firstValueFrom(
          this.httpService.post(
            this.integratedPrescriptionUrl + INTEGRATED_PRESCRIPTION_ENDPOINTS.SEND_PRESCRIPTION,
            finalBody,
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
              },
            },
          ),
        );
        this.loggerTerminal.debug(`Sent prescription ${prescription.id} successfully`, response.data);
        this.logger.info(`Sent prescription ${prescription.id} successfully`, response.data);
        successIds.push(prescription.id);

        await this.prescriptionsRepository.update(platformId, prescription.id, {
          sendStatus: PrescriptionSendStatus.SENT,
          sendDate: new Date(),
          senderId: sender?.id ?? 0,
          senderName: sender?.name ?? 'Hệ thống',
          digitalSignature: signature,
        });
      } catch (error) {
        console.log('error: ', error);
        this.loggerTerminal.error(`Error sending prescription ${prescription.id}`, error.response?.data ?? error);
        this.logger.error(`Error sending prescription ${prescription.id}`, error.response?.data ?? error);
        failedIds.push(prescription.id);
        await this.createErrorLog(platformId, prescription.id, error);
        await this.prescriptionsRepository.update(platformId, prescription.id, {
          sendStatus: PrescriptionSendStatus.FAILED,
          sendDate: new Date(),
          senderId: sender?.id ?? 0,
          senderName: sender?.name ?? 'Hệ thống',
        });
      }
    }

    return { successIds, failedIds };
  }

  async createErrorLog(platformId: number, prescriptionId: number, error: any) {
    const errorLog = {
      platformId,
      prescriptionId,
      errorMessage: this.getErrorMessage(error) ?? ['Lỗi không xác định'],
    };

    return this.prescriptionsRepository.createErrorLog(errorLog);
  }

  private getErrorMessage(error: any): string[] | null {
    if (error.response?.errorCode) {
      switch (error.response.errorCode) {
        case 'IN01':
          return ['Đăng nhập tài khoản cơ sở khám chữa bệnh thất bại'];
        case 'IN02':
          return ['Thêm bác sĩ vào cơ sở khám chữa bệnh thất bại'];
        case 'IN03':
          return ['Thiếu mã liên thông hoặc mật khẩu bác sĩ'];
        case 'IN04':
          return ['Thiếu mã liên thông cơ sở khám chữa bệnh'];
        case 'IN05':
          return ['Đăng nhập tài khoản bác sĩ thất bại'];
        case 'IN07':
          return ['Mã liên thông cơ sở khám chữa bệnh hoặc mật khẩu không đúng'];
        case 'IN08':
          return ['Bác sĩ không tồn tại trong hệ thống hoặc chưa được duyệt mã định danh'];
        case 'IN09':
          return ['Mã liên thông hoặc mật khẩu không đúng'];
        case 'IN10':
          return ['Bác sĩ chưa được thêm vào cơ sở khám chữa bệnh'];
        case 'AU29':
          return ['Ký dữ liệu thất bại'];
        default:
          return null;
      }
    } else if (error.response?.data?.error) {
      return Object.values(error.response.data.error).flat() as string[];
    } else return null;
  }

  private async getSignature(platformId: number, userId: number, data: string) {
    try {
      const signatureResponse = new GetSignDataResponse(await firstValueFrom(
        this.authGrpcClient.signData(new GetSignDataRequest({
          platformId,
          userId,
          data,
        })),
      ));
      return signatureResponse.signature;
    } catch (error) {
      throw new BaseException(Errors.SIGNATURE.FAILED_TO_SIGN_DATA);
    }
  }

  encrypt(plainText: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(this.algorithm, this.prescriptionPasswordEncryptionKey, iv);
    let encrypted = cipher.update(plainText, 'utf8');
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
  }

  decrypt(cipherText: string): string {
    const [ivHex, encryptedHex] = cipherText.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const encrypted = Buffer.from(encryptedHex, 'hex');
    const decipher = crypto.createDecipheriv(this.algorithm, this.prescriptionPasswordEncryptionKey, iv);
    let decrypted = decipher.update(encrypted);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString('utf8');
  }

  async getCustomerInfo(platformId: number, customerId: number) {
    const findCustomerByIdRequest = new FindCustomerByIdRequest({
      platformId,
      customerId,
    });

    const findCustomerById = this.customerGrpcClient.findCustomerById(findCustomerByIdRequest);

    const findCustomerByIdResponse = new FindCustomerByIdResponse(await firstValueFrom(findCustomerById));

    const guardian = findCustomerByIdResponse.guardians?.[0];

    return {
      customer: findCustomerByIdResponse,
      guardian,
    };
  }

  private getDiagnosisNames(diagnosis: string | string[]) {
    const input = Array.isArray(diagnosis) ? diagnosis.join('. ') : diagnosis;

    // Tìm các cụm kết thúc bằng mã ICD (có hoặc không có dấu chấm sau đó)
    // const regex = /([\wÀ-ỹ\d\s,–\-()]+?\([A-Z]\d{2}(?:\.\d+)?\))/gmu;  // Lấy tên bệnh, mã bệnh
    // const regex = /([\wÀ-ỹ\d\s,–\-()]+?)\s*\([A-Z]\d{2}(?:\.\d+)?\)/gmu; // Chỉ lấy tên bệnh
    // const regex = /([^.]+?\([A-Z]\d{2}(?:\.\d+)?\))/gmu;
    const regex = /([\wÀ-ỹ\d\s,–\-()]+?\([A-Z]\d{2}(?:\.\d+)?\))/gu; // Lấy tên bệnh, mã bệnh

    const results = [];
    let match;
    // eslint-disable-next-line no-cond-assign
    while ((match = regex.exec(input)) !== null) {
      results.push(match[1].trim());
    }

    return results;
  }

  async getByReferenceCode(platformId: number, referenceCode: string) {
    return this.prescriptionsRepository.getByReferenceCode(platformId, referenceCode);
  }
}
