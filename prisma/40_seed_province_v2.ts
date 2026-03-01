import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();
const SERVICE_ENDPOINT = 'https://provinces.open-api.vn/api/v2';

const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

async function fetchWithRetry(url: string, retries = MAX_RETRIES): Promise<any> {
  try {
    return await axios.get(url);
  } catch (error) {
    if (retries > 0) {
      console.log(`Retry còn lại ${retries} cho URL: ${url}`);
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      return fetchWithRetry(url, retries - 1);
    }
    throw error;
  }
}

async function main() {
  const errors = {
    provinces: [] as string[],
    wards: [] as string[]
  };

  try {
    console.log('Bắt đầu xóa dữ liệu cũ...');
    
    // Xóa dữ liệu theo thứ tự: ward -> province
    await prisma.provinceServiceWardV2.deleteMany();
    await prisma.provinceServiceProvinceV2.deleteMany();
    
    console.log('Đã xóa toàn bộ dữ liệu cũ');

    console.log('Bắt đầu seed dữ liệu...');
    
    // Lấy tất cả dữ liệu với depth=3 để có provinces, districts và wards
    const response = await fetchWithRetry(`${SERVICE_ENDPOINT}/?depth=2`);
    if (!response?.data) {
      throw new Error('Không thể lấy dữ liệu tỉnh/thành phố');
    }

    const provinces = response.data;
    console.log(`Đã tìm thấy ${provinces.length} tỉnh/thành phố`);

    for (const province of provinces) {
      try {
        console.log(`Đang xử lý tỉnh/thành phố: ${province.name}`);
        
        const existingProvince = await prisma.provinceServiceProvinceV2.findUnique({
          where: { id: province.code }
        });

        let savedProvince;
        if (!existingProvince) {
          savedProvince = await prisma.provinceServiceProvinceV2.create({
            data: {
              id: province.code,
              name: province.name,
            }
          });
        } else {
          savedProvince = existingProvince;
        }

        if (province.wards) {
          const existingWard = await prisma.provinceServiceWardV2.findMany({
            where: { id: { in: province.wards.map(d => d.code) } }
          });
          const existingWardIds = new Set(existingWard.map(d => d.id));
          
          const newWards = province.wards.filter(d => !existingWardIds.has(d.code));
          if (newWards.length > 0) {
            await prisma.provinceServiceWardV2.createMany({
              data: newWards.map(ward => ({
                id: ward.code,
                name: ward.name,
                provinceId: savedProvince.id
              }))
            });
          }
        }
      } catch (error) {
        errors.wards.push(`Lỗi khi xử lý phường/xã của tỉnh ${province.name}: ${error.message}`);
      }
    }

    // Báo cáo lỗi sau khi hoàn thành
    if (errors.provinces.length > 0) {
      console.error('Lỗi tỉnh/thành phố:', errors.provinces);
    }
    if (errors.wards.length > 0) {
      console.error('Lỗi phường/xã:', errors.wards);
    }

    console.log('Seeding hoàn tất thành công');
  } catch (error) {
    console.error('Lỗi khi seed dữ liệu:', error);
    if (axios.isAxiosError(error)) {
      console.error('Chi tiết lỗi API:', {
        status: error.response?.status,
        data: error.response?.data
      });
    }
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  }); 