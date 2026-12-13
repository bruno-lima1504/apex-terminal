import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  Encrypter,
  type TokenPayload,
} from '@src/modules/auth/domain/cryptography/encrypter.js';

@Injectable()
export class JwtEncrypter extends Encrypter {
  constructor(private readonly jwtService: JwtService) {
    super();
  }

  encrypt(payload: TokenPayload): Promise<string> {
    return this.jwtService.signAsync({ ...payload });
  }
}
