import { registerAs } from '@nestjs/config';

export default registerAs('lark', () => ({
  appId: process.env.LARK_APP_ID,
  appSecret: process.env.LARK_APP_SECRET,
  defaultAssignees: process.env.LARK_DEFAULT_ASSIGNEES?.split(','),
}));
