import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { toHttpException } from '@src/infra/http/domain-error.presenter.js';
import { AuthenticateUser } from '@src/modules/auth/domain/auth/application/use-cases/authenticate-user.js';
import { Public } from '@src/modules/auth/interfaces/http/decorators/public.decorator.js';
import {
  type AuthenticateBody,
  authenticateBodySchema,
} from '@src/modules/auth/interfaces/http/schemas/authenticate.schema.js';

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
      throw toHttpException(result.value);
    }
    return result.value;
  }
}
