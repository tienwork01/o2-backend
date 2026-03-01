
import { faker } from '@faker-js/faker';
import { PrismaClient, Prisma, NotificationChannel } from '@prisma/client';

const prisma = new PrismaClient();

async function createNotificationTemplate() {
    const admin = await prisma.authServiceUser.findFirst({where: {platformId: 1}, orderBy: {id: 'asc'}})

    const templates = [
        {
            platformId: 1,
            id: 1,
            message: 'Ban Da Tham Gia C.Trinh Check-In. Ban Duoc {{deal}} PK Se Kiem Tra Lai Post Check-In Khi Nhan Qua',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 2,
            message: 'Chao ban, minh goi tu PK O2SKIN de hoi tham tinh trang da cua ban sau khi thuc hien dich vu tai PK. Neu co van de gi thac mac xin vui long lien he tong dai {{hotline}} de duoc ho tro nhe. Chuc ban 1 ngay vui ve',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 3,
            message: 'Cam on ban da su dung dich vu. Moi ban danh gia chat luong dich vu de giup O2 SKIN cai tien ngay cang tot hon. {{link}}',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 4,
            message: 'O2SKIN gui ban link Zalo {{link}}. Minh nhan nut {{button}} de PK ho tro ONLINE nhe!',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 5,
            message: 'O2SKIN lien he ban nhung khong duoc, PK se nghi le {{date}} de doi hen lai vui long lien he {{hotline}} hoac Fanpage de duoc ho tro. Mong ban thong cam, PK xin cam on.',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 6,
            message: 'LICH HEN: Vao Luc {{date}} Thoi gian giu hen {{time}} Khi PK Dong Ban Vui Long Cho {{wait}} Nhe. O2 SKIN Cam On!',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 7,
            message: 'Ban co lich tai kham vao ngay {{date}} Tin nhan nay chua phai xac nhan lich hen, de dat lich hen vui long tai app O2Skin ve tra cuu lich va dat hen nhanh chong..{{contact}} de duoc ho tro. O2SKIN cam on ban.',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 8,
            message: '(O2SKIN) Ma OTP xac thuc tai khoan cua ban la: {{otp}}',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 9,
            message: 'PK O2SKIN cam on ban da tham gia binh chon danh gia cho PK. PK xin tiep thu nhung dong gop quy bau cua ban, cam ket se no luc het minh de hoan thien va mang den dich vu tot nhat. Rat mong se duoc phuc vu ban nhieu lan nua. Chuc ban mot ngay vui ve. Thac mac can ho tro vui long lien he {{hotline}}',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 10,
            message: 'PK O2SKIN cam on ban da phan hoi trai nghiem lay mun tai PK. PK rat tran trong nhung dong gop cua ban danh cho PK. Ve tinh trang da, mong ban co the ghe PK de BS tham kham, tu van tinh trang da hien tai mot cach cu the va day du nhat. Xin cam on.',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 11,
            message: 'PK O2SKIN lien he ban nhung khong duoc, BS {{doctor}} co viec ban dot xuat nen khong kham buoi chieu ngay {{date}} va sap xep BS khac kham thay, de doi hen lai vui long lien he {{hotline}}hoac Fanpage de duoc ho tro. Mong ban thong cam, PK xin cam on.',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 12,
            message: 'Chao ban, minh da den hen tai kham voi Bac Si tai O2SKIN. Viec dieu tri theo lieu trinh voi BS rat quan trong, nen tai kham dung hen de dat hieu qua cao nhat va tranh mat nhieu thoi gian, chi phi dieu tri sau nay. Vui long lien he tong dai {{hotline}} hoac inbox Fanpage de dat lich tai kham ban nhe!',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 13,
            message: 'PK O2SKIN lien he ban nhung khong duoc.{{doctor}} PK van giu lich hen ngay {{date}}va sap xep BS khac kham thay, de doi hen lai vui long lien he {{contact}} Mong ban thong cam, PK xin cam on.',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 14,
            message: 'PK O2SKIN lien he ban nhung khong duoc.{{nurse}} PK van giu lich hen ngay {{date}} va sap xep dieu duong khac kham thay, de doi hen lai vui long lien he {{contact}} Mong ban thong cam, PK xin cam on.',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },
        {
            platformId: 1,
            id: 15,
            message: 'PK O2SKIN lien he ban nhung khong duoc.{{reason}} de doi hen lai vui long lien he {{contact}} Mong ban thong cam, PK xin cam on.',
            channel: NotificationChannel.SMS,
            creatorId: admin!.id,
            creatorName: admin!.name
        },  
        {
            platformId: 1,
            id: 16,
            message: 'LICH HEN: Vao Luc {{date}} Thoi gian giu hen {{time}} Khi PK Dong Ban Vui Long Cho {{wait}} Nhe. O2 SKIN Cam On!',
            channel: NotificationChannel.ZALO,
            creatorId: admin!.id,
            creatorName: admin!.name
        },      
    ]

    for (const template of templates) {
        await prisma.notificationServiceNotificationTemplate.upsert({
            where: {id: template.id},
            create: template,
            update: template,
        })
    }
    console.log('Finish seeding notification template')
}

async function main() {
   await createNotificationTemplate()
  }
  
  main()
    .catch((e) => {
      throw e;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });