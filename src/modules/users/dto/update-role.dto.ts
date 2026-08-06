import { IsEnum } from 'class-validator';

export class UpdateRoleDto {

  @IsEnum(['OWNER', 'EMPLOYEE', 'ADMIN'])
  role: 'OWNER' | 'EMPLOYEE' | 'ADMIN';

}