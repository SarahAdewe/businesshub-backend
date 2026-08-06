import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto) {

    const hashedPassword = await bcrypt.hash(
      registerDto.password,
      10,
    );

    const user = this.userRepository.create({
      nom: registerDto.nom,
      prenom: registerDto.prenom,
      email: registerDto.email,
      password: hashedPassword,
      role: 'OWNER',
    });

    return this.userRepository.save(user);
  }

  async login(loginDto: LoginDto) {

  const user = await this.userRepository.findOne({
    where: {
      email: loginDto.email,
    },
  });

  if (!user) {
    throw new UnauthorizedException('Email ou mot de passe incorrect');
  }

  const passwordValid = await bcrypt.compare(
    loginDto.password,
    user.password,
  );

  if (!passwordValid) {
    throw new UnauthorizedException('Email ou mot de passe incorrect');
  }

  const payload = {
  sub: user.id,
  email: user.email,
  role: user.role,
};

  return {
    access_token: this.jwtService.sign(payload),
  };
}

}