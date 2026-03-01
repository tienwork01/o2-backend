import { registerAs } from '@nestjs/config';

export default registerAs('misa', () => ({
  misaUrl: process.env.MISA_URL,
  misaTaxCode: process.env.MISA_TAX_CODE,
  misaUsername: process.env.MISA_USERNAME,
  misaPassword: process.env.MISA_PASSWORD,
}));
