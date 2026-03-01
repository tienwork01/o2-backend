import { CategoryType, PrismaClient } from '@prisma/client';
import { getCategoryIds } from './helpers';

const prisma = new PrismaClient();

async function createQueueTypes() {
	await prisma.clinicServiceQueueType.createMany({
		data: [
			{
				platformId: 1,
				name: 'Chờ phục vụ',
				index: 1,
				showProductService: true,
			},
			{
				platformId: 1,
				name: 'DSTV trước khám',
				index: 2,
				showProductService: true,
			},
			{
				platformId: 1,
				name: 'DSTV sau khám',
				index: 2,
				showProductService: true,
			},
			{
				platformId: 1,
				name: 'Khám bác sĩ',
				index: 3,
				showProductService: true,
			},
			{
				platformId: 1,
				name: 'TN & Phát thuốc',
				index: 4,
				showProductService: true,
			},
			{
				platformId: 1,
				name: 'Chăm sóc da',
				index: 5,
				showProductService: true,
			},
		],
	});
	console.log('Seeding queue types completed.');
}

async function createQueues() {
	const branchIds = await getCategoryIds(
		prisma.cateServiceCategory,
		CategoryType.branch
	);
	const queueTypes = await prisma.clinicServiceQueueType.findMany();

	const queueTypeMap = new Map<string, any>();
	queueTypes.forEach((queueType) => {
		queueTypeMap.set(queueType.name, queueType);
	});

	branchIds.forEach(async (branchId) => {
		// Create queue for waiting
		await prisma.clinicServiceQueue.create({
			data: {
				platformId: 1,
				name: 'Chờ phục vụ',
				index: 1,
				branchId,
				isDefault: true,
				typeId: queueTypeMap.get('Chờ phục vụ').id,
			}
		});

		await prisma.clinicServiceQueue.create({
			data: {
				platformId: 1,
				name: 'Dược sĩ tư vấn',
				index: 1,
				branchId,
				typeId: queueTypeMap.get('DSTV trước khám').id,
			}
		});

		await prisma.clinicServiceQueue.createMany({
			data: [
				{
					platformId: 1,
					name: 'Khám bác sĩ T1',
					index: 1,
					branchId,
					typeId: queueTypeMap.get('Khám bác sĩ').id,
				},
				{
					platformId: 1,
					name: 'Khám bác sĩ T2',
					index: 2,
					branchId,
					typeId: queueTypeMap.get('Khám bác sĩ').id,
				},
				{
					platformId: 1,
					name: 'Khám bác sĩ T3',
					index: 2,
					branchId,
					typeId: queueTypeMap.get('Khám bác sĩ').id,
				}
			]
		});

		await prisma.clinicServiceQueue.create({
			data: {
				platformId: 1,
				name: 'TN & Phát thuốc',
				index: 1,
				branchId,
				typeId: queueTypeMap.get('TN & Phát thuốc').id,
			}
		});

		await prisma.clinicServiceQueue.createMany({
			data: [
				{
					platformId: 1,
					name: 'Điện di',
					index: 1,
					branchId,
					typeId: queueTypeMap.get('Chăm sóc da').id,
				},
				{
					platformId: 1,
					name: 'Lấy nhân mụn',
					index: 2,
					branchId,
					typeId: queueTypeMap.get('Chăm sóc da').id,
				}
			]
		});
	});

	console.log('Seeding queues completed.');
}

async function createQueueStaffs() {
	const branchIds = await getCategoryIds(
		prisma.cateServiceCategory,
		CategoryType.branch
	);
}

async function main() {
	await createQueueTypes();
	await createQueues();
	// await createQueueStaffs();
	// await createVisits();
}

main()
	.catch((e) => {
		throw e;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});