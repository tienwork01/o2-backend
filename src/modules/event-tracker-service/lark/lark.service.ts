import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import * as lark from '@larksuiteoapi/node-sdk';

@Injectable()
export class LarkService {
  private readonly larkClient: lark.Client;

  constructor(
    private readonly configService: ConfigService,
  ) {
    this.larkClient = new lark.Client({
      appId: process.env.LARK_APP_ID,
      appSecret: process.env.LARK_APP_SECRET,
      appType: lark.AppType.SelfBuild,
      domain: lark.Domain.Lark,
    });
  }

  // getChannels is a method that returns a list of channels that the bot is in
  getChannels(params: Parameters<lark.Client['im']['chat']['list']>[0]) {
    return this.larkClient.im.chat.list(params);
  }

  sendMessage(params: Parameters<lark.Client['im']['message']['create']>[0]) {
    return this.larkClient.im.message.create(params);
  }
}
