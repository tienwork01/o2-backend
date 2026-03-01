import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();
const SERVICE_ENDPOINT = 'https://provinces.open-api.vn/api';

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
    districts: [] as string[],
    wards: [] as string[]
  };

  try {
    console.log('Bắt đầu xóa dữ liệu cũ...');
    
    // Xóa dữ liệu theo thứ tự: ward -> district -> province
    await prisma.provinceServiceWard.deleteMany();
    await prisma.provinceServiceDistrict.deleteMany();
    await prisma.provinceServiceProvince.deleteMany();
    
    console.log('Đã xóa toàn bộ dữ liệu cũ');

    console.log('Bắt đầu seed dữ liệu...');
    
    // Lấy tất cả dữ liệu với depth=3 để có provinces, districts và wards
    const response = await fetchWithRetry(`${SERVICE_ENDPOINT}/?depth=3`);
    if (!response?.data) {
      throw new Error('Không thể lấy dữ liệu tỉnh/thành phố');
    }

    const provinces = response.data;
    console.log(`Đã tìm thấy ${provinces.length} tỉnh/thành phố`);

    for (const province of provinces) {
      try {
        console.log(`Đang xử lý tỉnh/thành phố: ${province.name}`);
        
        const existingProvince = await prisma.provinceServiceProvince.findUnique({
          where: { id: province.code }
        });

        let savedProvince;
        if (!existingProvince) {
          savedProvince = await prisma.provinceServiceProvince.create({
            data: {
              id: province.code,
              name: province.name,
            }
          });
        } else {
          savedProvince = existingProvince;
        }

        if (province.districts) {
          const existingDistricts = await prisma.provinceServiceDistrict.findMany({
            where: { id: { in: province.districts.map(d => d.code) } }
          });
          const existingDistrictIds = new Set(existingDistricts.map(d => d.id));
          
          const newDistricts = province.districts.filter(d => !existingDistrictIds.has(d.code));
          if (newDistricts.length > 0) {
            await prisma.provinceServiceDistrict.createMany({
              data: newDistricts.map(district => ({
                id: district.code,
                name: district.name,
                provinceId: savedProvince.id
              }))
            });
          }

          for (const district of province.districts) {
            if (district.wards) {
              const existingWards = await prisma.provinceServiceWard.findMany({
                where: { id: { in: district.wards.map(w => w.code) } }
              });
              const existingWardIds = new Set(existingWards.map(w => w.id));

              const newWards = district.wards.filter(w => !existingWardIds.has(w.code));
              if (newWards.length > 0) {
                await prisma.provinceServiceWard.createMany({
                  data: newWards.map(ward => ({
                    id: ward.code,
                    name: ward.name,
                    districtId: district.code
                  }))
                });
              }
            }
          }
        }
      } catch (error) {
        errors.districts.push(`Lỗi khi xử lý quận/huyện của tỉnh ${province.name}: ${error.message}`);
      }
    }

    // Báo cáo lỗi sau khi hoàn thành
    if (errors.provinces.length > 0) {
      console.error('Lỗi tỉnh/thành phố:', errors.provinces);
    }
    if (errors.districts.length > 0) {
      console.error('Lỗi quận/huyện:', errors.districts);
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