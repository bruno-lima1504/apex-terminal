import {
  Body,
  Controller,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthenticateUser } from '@src/modules/auth/domain/use-cases/authenticate-user.js';
import { Public } from '../decorators/public.decorator.js';
import {
  type AuthenticateBody,
  authenticateBodySchema,
} from '../schemas/authenticate.schema.js';

@ApiTags('auth')
@Controller('auth')
export class AuthenticateController {
  constructor(private readonly authenticateUser: AuthenticateUser) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({
    description: 'Returns a JWT access token carrying userId and role.',
  })
  @ApiUnauthorizedResponse({ description: 'Invalid e-mail or password.' })
  async handle(
    @Body({ schema: authenticateBodySchema }) body: AuthenticateBody,
  ): Promise<{ accessToken: string }> {
    const result = await this.authenticateUser.execute(body);
    if (result.isLeft()) {
      throw new UnauthorizedException({
        code: result.value.code,
        message: result.value.message,
      });
    }
    return result.value;
  }
}
