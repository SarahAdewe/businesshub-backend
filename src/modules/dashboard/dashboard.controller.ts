import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { DashboardService } from './dashboard.service';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  // Bandeau "grand livre" : ventes du jour, alertes stock, clients actifs
  @Get('summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  summary(@Req() req) {
    return this.dashboardService.summary(req.user.userId);
  }

  // Ventes récentes
  @Get('recent-sales')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  recentSales(@Req() req, @Query('limit') limit?: number) {
    return this.dashboardService.recentSales(req.user.userId, limit ? +limit : 5);
  }

  // Alertes stock (bas / rupture)
  @Get('stock-alerts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  stockAlerts(@Req() req) {
    return this.dashboardService.stockAlerts(req.user.userId);
  }
}
