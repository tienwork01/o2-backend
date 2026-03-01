import { Errors, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetQRCodeCustomerDto, GetUserDto } from '@n-dtos';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BaseException } from '@n-exceptions';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { FilterAutocompleteOptionDto } from './dto/filter-autocomplete-option.dto';
import { AutocompleteOptionService } from './autocomplete-option.service';

@Controller('autocomplete-options')
@ApiTags('AutocompleteOption')
export class AutocompleteOptionController {
  constructor(
    private readonly autocompleteOptionService: AutocompleteOptionService,
    private jwtService: JwtService,
    private readonly configService: ConfigService,

  ) { }

  @Get()
  @Permissions([Permission.GET_BARCODE_STOCKS]) // TODO:
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterAutocompleteOptionDto,
  ) {
    return this.autocompleteOptionService.findAll(user.platformId, filter);
  }

  @Get('by-token')
  @Permissions([Permission.GET_BARCODE_STOCKS]) // TODO:
  async findAllByToken(
  @Query('token') token: string,
    @Query() filter?: FilterAutocompleteOptionDto,
  ) {
    let data: GetQRCodeCustomerDto;

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('app.qrCodeTokenSecret'),
      });
      data = payload;
    } catch (err) {
      throw new BaseException(Errors.AUTH.INVALID_TOKEN);
    }

    return this.autocompleteOptionService.findAll(data.platformId, filter);
  }
}
