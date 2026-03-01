import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { Socket } from 'socket.io';

@Injectable()
export class JwtSocketStrategy extends PassportStrategy(
  Strategy,
  'jwt-socket',
) {
  constructor() {
    super({
      jwtFromRequest: JwtSocketStrategy.extractJWT,
      ignoreExpiration: false,
      secretOrKey: process.env.ACCESS_TOKEN_SECRET,
    });
  }

  private static extractJWT(socket: Socket): string | null {
    const token = socket.handshake.auth?.token || socket.handshake.headers.Authorization;

    if (typeof token === 'string') {
      const [type, jwt] = token.split(' ');
      if (type === 'Bearer') {
        return jwt;
      }
      return token;
    }
    return null;
  }

  async validate(payload: any) {
    // Here, you can perform additional validation or processing of the payload
    // If everything is valid, return the payload or a custom user object
    return payload;
  }
}
